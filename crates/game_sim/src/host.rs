use std::collections::{BTreeMap, VecDeque};
use std::mem::discriminant;

use binary_protocol::{
    decode_client_message, encode_join_rejected, encode_keyframe, encode_pong, encode_room_state,
    encode_turns, encode_welcome, version_mismatch, ClientMsg, Command, InputPacket, MatchCmd,
    Turn,
};
use bytes::Bytes;

use crate::input_stream::InputStream;
use crate::map::GameMap;
use crate::sim::{JoinError, PlayerId, Sim, SimConfig};

const PACE: Pace = Pace {
    checksum_every: 25,
    turns_kept: 250,
    keyframe_retry: 100,
    packets: 2,
    packet_turns: usize::MAX,
};
const MAX_PACKET_BYTES: usize = 1000;

#[derive(Clone, Copy)]
pub(crate) struct Pace {
    pub checksum_every: u32,
    pub turns_kept: usize,
    pub keyframe_retry: u32,
    pub packets: usize,
    pub packet_turns: usize,
}

#[derive(Clone)]
pub struct Outgoing {
    pub peer: PlayerId,
    pub reliable: bool,
    pub bytes: Bytes,
}

#[derive(Clone)]
struct Peer {
    username: String,
    look: Option<u8>,
    color: Option<u8>,
    joined: bool,
    stream: InputStream,
    ack: u32,
    keyframe: Option<u32>,
}

#[derive(Clone)]
struct PastTurn {
    turn: Turn,
    consumed: Vec<(PlayerId, u32)>,
}

#[derive(Clone)]
pub struct Host {
    pace: Pace,
    sim: Sim,
    peers: BTreeMap<PlayerId, Peer>,
    commands: Vec<Command>,
    past: VecDeque<PastTurn>,
    outbox: Vec<Outgoing>,
}

impl Host {
    pub fn new(map: GameMap, config: SimConfig) -> Self {
        Self {
            pace: PACE,
            sim: Sim::new(map, config),
            peers: BTreeMap::new(),
            commands: Vec::new(),
            past: VecDeque::new(),
            outbox: Vec::new(),
        }
    }

    pub fn sim(&self) -> &Sim {
        &self.sim
    }

    pub fn is_empty(&self) -> bool {
        self.joined_count() == 0
    }

    pub fn set_recipe(&mut self, recipe: match_rules::Recipe) {
        self.sim.set_recipe(recipe);
    }

    pub fn connect(&mut self, peer: PlayerId) {
        self.add_peer(peer);
        self.push(peer, true, encode_welcome(peer.0));
    }

    pub fn disconnect(&mut self, peer: PlayerId) {
        if self.peers.remove(&peer).is_some_and(|gone| gone.joined) {
            self.commands.push(Command::Leave { id: peer.0 });
        }
    }

    pub fn receive(&mut self, peer: PlayerId, bytes: &[u8]) {
        if let Ok(msg) = decode_client_message(bytes) {
            self.handle(peer, msg);
        }
    }

    pub fn handle(&mut self, id: PlayerId, msg: ClientMsg) {
        let Some(peer) = self.peers.get_mut(&id) else {
            return;
        };
        match msg {
            ClientMsg::Hello {
                username,
                look,
                color,
            } => {
                if !username.is_empty() {
                    peer.username = username;
                    peer.look = look;
                    peer.color = color;
                    self.dress(id);
                }
            }
            ClientMsg::JoinRoom { version, .. } => {
                let joined = match version_mismatch(version) {
                    Some(reason) => Err(reason),
                    None => self.join(id).map_err(JoinError::reason),
                };
                if let Err(reason) = joined {
                    self.push(id, true, encode_join_rejected(reason));
                }
            }
            ClientMsg::Inputs(packet) => self.take_inputs(id, &packet),
            ClientMsg::MatchCmd(cmd) => self.match_command(id, cmd),
            ClientMsg::Ping { client_time_ms } => {
                self.push(id, false, encode_pong(client_time_ms));
            }
        }
    }

    pub fn admit(
        &mut self,
        id: PlayerId,
        username: String,
        look: Option<u8>,
        color: Option<u8>,
    ) -> Result<(), JoinError> {
        let peer = self.add_peer(id);
        peer.username = username;
        peer.look = look;
        peer.color = color;
        let result = self.join(id);
        if result.is_err() {
            self.peers.remove(&id);
        }
        result
    }

    pub fn step(&mut self) {
        let commands = std::mem::take(&mut self.commands);
        for command in &commands {
            self.sim.command(command);
        }
        if self.sim.is_empty() {
            self.past.clear();
            return;
        }
        let ids: Vec<PlayerId> = self.sim.player_ids().collect();
        let mut turn = Turn {
            commands,
            ..Turn::default()
        };
        let mut consumed = Vec::with_capacity(ids.len());
        for id in ids {
            let stream = self.peers.get_mut(&id).map(|peer| &mut peer.stream);
            let (input, seq) = stream.map_or_else(Default::default, |stream| {
                (stream.next_input(), stream.consumed())
            });
            turn.inputs.push(input);
            consumed.push((id, seq));
        }
        self.sim.drive_all(&turn.inputs);
        self.sim.advance();
        turn.checksum = (self.tick() % self.pace.checksum_every == 0).then(|| self.sim.checksum());
        self.past.push_back(PastTurn { turn, consumed });
        if self.past.len() > self.pace.turns_kept {
            self.past.pop_front();
        }
        self.send_turns();
    }

    pub fn drain(&mut self) -> std::vec::Drain<'_, Outgoing> {
        self.outbox.drain(..)
    }

    #[cfg(test)]
    pub fn last_turn(&self) -> &Turn {
        &self.past.back().unwrap().turn
    }

    #[cfg(test)]
    pub(crate) fn with_pace(self, pace: Pace) -> Self {
        Self { pace, ..self }
    }

    #[cfg(test)]
    pub(crate) fn progress(&self, id: PlayerId) -> (usize, u32, Option<u32>) {
        let peer = &self.peers[&id];
        (self.past.len(), peer.ack, peer.keyframe)
    }

    fn add_peer(&mut self, id: PlayerId) -> &mut Peer {
        self.peers.entry(id).or_insert_with(|| Peer {
            username: format!("player{}", id.0),
            look: None,
            color: None,
            joined: false,
            stream: InputStream::default(),
            ack: 0,
            keyframe: None,
        })
    }

    fn join(&mut self, id: PlayerId) -> Result<(), JoinError> {
        let has_space = self.joined_count() < self.sim.max_players();
        let Some(peer) = self.peers.get_mut(&id) else {
            return Err(JoinError::RoomClosing);
        };
        if !peer.joined {
            if !has_space {
                return Err(JoinError::RoomFull);
            }
            peer.joined = true;
            self.commands.push(Command::Join {
                id: id.0,
                username: peer.username.clone(),
            });
        }
        self.dress(id);
        let tick_rate = self.sim.tick_rate().min(u16::MAX as u64) as u16;
        self.push(
            id,
            true,
            encode_room_state(self.sim.map_name(), tick_rate, self.sim.map().fingerprint),
        );
        Ok(())
    }

    fn dress(&mut self, id: PlayerId) {
        if let Some(peer) = self.peers.get(&id).filter(|peer| peer.joined) {
            let command = Command::Dress {
                id: id.0,
                username: peer.username.clone(),
                look: peer.look,
                color: peer.color,
            };
            self.replace_command(command);
        }
    }

    fn match_command(&mut self, id: PlayerId, cmd: MatchCmd) {
        if self.peers.get(&id).is_some_and(|peer| peer.joined) {
            self.replace_command(Command::Match { id: id.0, cmd });
        }
    }

    fn replace_command(&mut self, command: Command) {
        self.commands.retain(|waiting| !replaces(&command, waiting));
        self.commands.push(command);
    }

    fn take_inputs(&mut self, id: PlayerId, packet: &InputPacket) {
        let tick = self.tick();
        if let Some(peer) = self.peers.get_mut(&id).filter(|peer| peer.joined) {
            peer.stream.receive(packet.first_seq, &packet.inputs);
            peer.ack = match packet.ack {
                0 => 0,
                ack => peer.ack.max(ack.min(tick)),
            };
        }
    }

    fn send_turns(&mut self) {
        let tick = self.tick();
        let oldest = tick + 1 - self.past.len() as u32;
        let mut keyframe = None;
        for (id, peer) in self.peers.iter_mut().filter(|(_, peer)| peer.joined) {
            let lost = peer.ack == 0 || peer.ack + 1 < oldest;
            let waited = |sent| tick - sent >= self.pace.keyframe_retry;
            if lost && peer.keyframe.is_none_or(waited) {
                let bytes = keyframe.get_or_insert_with(|| {
                    Bytes::from(encode_keyframe(&self.sim.state().to_bytes()))
                });
                peer.keyframe = Some(tick);
                self.outbox.push(Outgoing {
                    peer: *id,
                    reliable: true,
                    bytes: bytes.clone(),
                });
                continue;
            }
            let mut first = peer.ack.max(peer.keyframe.unwrap_or(0)) + 1;
            if first < oldest {
                continue;
            }
            for _ in 0..self.pace.packets {
                if first > tick {
                    break;
                }
                let turns = self
                    .past
                    .iter()
                    .skip((first - oldest) as usize)
                    .take(self.pace.packet_turns)
                    .map(|past| (&past.turn, past.consumed_by(*id)));
                let (bytes, count) = encode_turns(first, turns, MAX_PACKET_BYTES);
                first += count;
                self.outbox.push(Outgoing {
                    peer: *id,
                    reliable: false,
                    bytes: Bytes::from(bytes),
                });
            }
        }
    }

    fn push(&mut self, peer: PlayerId, reliable: bool, bytes: Vec<u8>) {
        self.outbox.push(Outgoing {
            peer,
            reliable,
            bytes: Bytes::from(bytes),
        });
    }

    fn joined_count(&self) -> usize {
        self.peers.values().filter(|peer| peer.joined).count()
    }

    fn tick(&self) -> u32 {
        self.sim.current_tick() as u32
    }
}

fn replaces(new: &Command, old: &Command) -> bool {
    match (new, old) {
        (Command::Dress { id, .. }, Command::Dress { id: other, .. }) => id == other,
        (
            Command::Match { id, cmd },
            Command::Match {
                id: other,
                cmd: was,
            },
        ) => id == other && discriminant(cmd) == discriminant(was),
        _ => false,
    }
}

impl PastTurn {
    fn consumed_by(&self, id: PlayerId) -> u32 {
        self.consumed
            .iter()
            .find(|(player, _)| *player == id)
            .map_or(0, |(_, seq)| *seq)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use binary_protocol::{
        encode_hello, encode_inputs, encode_join_room, encode_match_cmd, encode_ping,
        MSG_JOIN_REJECTED, MSG_KEYFRAME, MSG_ROOM_STATE, MSG_TURNS, MSG_WELCOME,
    };
    use match_rules::Outfit;

    fn host() -> Host {
        Host::new(
            GameMap::parse("00000000\n0  R  R0\n0      0\n00000000\n", "test"),
            SimConfig {
                room_id: "p2p".to_string(),
                max_players: 2,
                tick_rate: crate::constants::TICK_RATE_HZ,
            },
        )
    }

    fn drained(host: &mut Host) -> Vec<(u64, bool, u8)> {
        host.drain()
            .map(|out| (out.peer.0, out.reliable, out.bytes[0]))
            .collect()
    }

    fn join(host: &mut Host, peer: u64, name: &str) {
        host.connect(PlayerId(peer));
        host.receive(PlayerId(peer), &encode_hello(name, None, None));
        host.receive(PlayerId(peer), &encode_join_room("p2p", ""));
    }

    #[test]
    fn joining_is_answered_reliably_and_then_turns_flow() {
        let mut host = host();
        join(&mut host, 1, "alice");
        host.step();
        assert_eq!(
            drained(&mut host),
            [
                (1, true, MSG_WELCOME),
                (1, true, MSG_ROOM_STATE),
                (1, true, MSG_KEYFRAME)
            ]
        );
        host.step();
        assert_eq!(drained(&mut host), [(1, false, MSG_TURNS)]);
    }

    #[test]
    fn a_full_room_an_old_page_and_strangers_are_turned_away() {
        let mut host = host();
        join(&mut host, 1, "a");
        host.connect(PlayerId(2));
        let mut old_page = encode_join_room("p2p", "");
        old_page.pop();
        host.receive(PlayerId(2), &old_page);
        assert_eq!(
            drained(&mut host).last(),
            Some(&(2, true, MSG_JOIN_REJECTED))
        );
        join(&mut host, 2, "b");
        join(&mut host, 3, "c");
        assert_eq!(
            drained(&mut host).last(),
            Some(&(3, true, MSG_JOIN_REJECTED))
        );
        host.step();
        assert_eq!(host.sim().player_count(), 2);
        drained(&mut host);
        host.receive(PlayerId(9), &encode_ping(5));
        assert!(drained(&mut host).is_empty());
    }

    #[test]
    fn a_flood_of_commands_leaves_only_the_last_of_each_kind() {
        let mut host = host();
        join(&mut host, 1, "alice");
        join(&mut host, 2, "bob");
        host.step();
        let recipe = |frag_limit| MatchCmd::Recipe {
            mode: "duel".to_string(),
            time_limit_s: 60,
            frag_limit,
        };
        for round in 1..=500 {
            let name = format!("alice{round}");
            host.receive(PlayerId(1), &encode_hello(&name, None, None));
            host.receive(PlayerId(1), &encode_match_cmd(&recipe(round)));
            let ready = MatchCmd::Ready(round % 2 == 0);
            host.receive(PlayerId(1), &encode_match_cmd(&ready));
        }
        host.receive(PlayerId(2), &encode_match_cmd(&MatchCmd::Ready(true)));
        host.step();
        let id = 1;
        assert_eq!(
            host.last_turn().commands,
            [
                Command::Dress {
                    id,
                    username: "alice500".to_string(),
                    look: None,
                    color: None
                },
                Command::Match {
                    id,
                    cmd: recipe(500)
                },
                Command::Match {
                    id,
                    cmd: MatchCmd::Ready(true)
                },
                Command::Match {
                    id: 2,
                    cmd: MatchCmd::Ready(true)
                },
            ]
        );
    }

    #[test]
    fn a_keyframe_is_repeated_only_when_it_seems_lost() {
        let mut host = host();
        join(&mut host, 1, "a");
        let mut keyframes = 0;
        for _ in 0..=PACE.keyframe_retry {
            host.receive(PlayerId(1), &encode_inputs(0, 1, []));
            host.step();
            keyframes += drained(&mut host)
                .iter()
                .filter(|(_, _, kind)| *kind == MSG_KEYFRAME)
                .count();
        }
        assert_eq!(keyframes, 2);
    }

    #[test]
    fn ready_votes_start_the_countdown_and_only_the_owner_sets_the_mode() {
        let mut host = host();
        join(&mut host, 1, "a");
        join(&mut host, 2, "b");
        let rail = MatchCmd::Recipe {
            mode: "rail".into(),
            time_limit_s: 60,
            frag_limit: 5,
        };
        host.receive(PlayerId(2), &encode_match_cmd(&rail));
        host.step();
        assert_eq!(host.sim().game().recipe().mode, match_rules::Mode::Ffa);
        host.receive(PlayerId(1), &encode_match_cmd(&rail));
        for peer in [1, 2] {
            host.receive(PlayerId(peer), &encode_match_cmd(&MatchCmd::Ready(true)));
        }
        host.step();
        assert_eq!(host.sim().game().recipe().mode, match_rules::Mode::Rail);
        assert_eq!(host.sim().game().phase(), match_rules::Phase::Countdown);
    }

    #[test]
    fn hello_dresses_and_renames_a_player_before_and_after_joining() {
        let mut host = host();
        host.connect(PlayerId(1));
        host.receive(PlayerId(1), &encode_hello("player-ab3d", Some(3), Some(1)));
        host.receive(PlayerId(1), &encode_join_room("p2p", ""));
        host.step();
        let worn = |host: &Host| {
            let entry = &host.sim().game().entries()[0];
            (entry.name.clone(), entry.outfit)
        };
        assert_eq!(
            worn(&host),
            ("player-ab3d".to_string(), Outfit::new(Some(3), Some(1)))
        );
        host.receive(PlayerId(1), &encode_hello("Evgenii", Some(2), Some(4)));
        host.receive(PlayerId(1), &encode_hello("", None, None));
        host.step();
        assert_eq!(
            worn(&host),
            ("Evgenii".to_string(), Outfit::new(Some(2), Some(4)))
        );
    }

    #[test]
    fn a_disconnected_player_leaves_and_frees_the_place() {
        let mut host = host();
        join(&mut host, 1, "a");
        join(&mut host, 2, "b");
        host.step();
        host.disconnect(PlayerId(2));
        join(&mut host, 3, "c");
        host.step();
        let ids: Vec<u64> = host.sim().player_ids().map(|id| id.0).collect();
        assert_eq!(ids, [1, 3]);
    }
}

#[cfg(test)]
mod authority_parity {
    use super::*;
    use binary_protocol::{
        encode_hello, encode_inputs, encode_join_room, encode_match_cmd, PlayerInput,
    };
    use match_rules::{Mode, Recipe};
    use std::collections::VecDeque;

    #[test]
    fn offline_and_online_are_byte_identical_at_every_authoritative_tick() {
        let map = GameMap::parse(
            include_str!("../../../apps/client/public/maps/caldera.txt"),
            "caldera",
        );
        let config = SimConfig {
            room_id: "parity".into(),
            max_players: 8,
            tick_rate: 50,
        };
        for mode in Mode::ALL {
            let mut offline = Sim::new(map.clone(), config.clone());
            let mut host = Host::new(map.clone(), config.clone());
            let recipe = Recipe::parse(mode.id(), 15, 5);
            offline.set_recipe(recipe);
            host.set_recipe(recipe);
            for id in [PlayerId(1), PlayerId(2)] {
                host.connect(id);
                host.receive(id, &encode_hello("player", None, None));
                host.receive(id, &encode_join_room("parity", "caldera"));
                host.receive(id, &encode_match_cmd(&MatchCmd::Ready(true)));
            }
            for tick in 1..=2000u32 {
                if tick == 1200 {
                    host.disconnect(PlayerId(2));
                }
                if tick == 1300 {
                    host.connect(PlayerId(2));
                    host.receive(PlayerId(2), &encode_hello("player", None, None));
                    host.receive(PlayerId(2), &encode_join_room("parity", "caldera"));
                }
                for id in [PlayerId(1), PlayerId(2)] {
                    let input = PlayerInput {
                        key_left: (tick / 40 + id.0 as u32) % 2 == 0,
                        key_right: (tick / 40 + id.0 as u32) % 2 != 0,
                        key_up: tick % 23 < 12,
                        key_down: tick % 43 < 7,
                        mouse_down: tick % 10 < 8,
                        aim_angle: tick as f32 * 0.013,
                        weapon_switch: (tick % 37 == 0).then_some((tick / 37 % 9) as u8),
                        ..PlayerInput::default()
                    }
                    .as_sent();
                    host.receive(id, &encode_inputs(tick - 1, tick, &VecDeque::from([input])));
                }
                host.step();
                let turn = host.last_turn();
                for command in &turn.commands {
                    offline.command(command);
                }
                offline.drive_all(&turn.inputs);
                offline.advance();
                assert_eq!(
                    offline.state().to_bytes(),
                    host.sim().state().to_bytes(),
                    "{} tick {tick}",
                    mode.id()
                );
                host.drain().for_each(drop);
            }
        }
    }
}
