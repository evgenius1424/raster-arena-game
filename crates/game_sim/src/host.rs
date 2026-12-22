use std::collections::HashMap;

use bytes::Bytes;
use match_rules::Outfit;

use crate::game::WeaponId;
use crate::map::GameMap;
use crate::sim::{PlayerId, PlayerInput, Sim, SimConfig};
use crate::snapshot::{
    decode_client_message, encode_join_rejected, encode_pong, encode_welcome, ClientMsg,
};

pub struct Outgoing {
    pub peer: PlayerId,
    pub reliable: bool,
    pub bytes: Bytes,
}

struct Peer {
    username: String,
    outfit: Outfit,
}

pub struct Host {
    sim: Sim,
    peers: HashMap<PlayerId, Peer>,
    outbox: Vec<Outgoing>,
}

impl Host {
    pub fn new(map: GameMap, config: SimConfig) -> Self {
        Self {
            sim: Sim::new(map, config),
            peers: HashMap::new(),
            outbox: Vec::new(),
        }
    }

    pub fn sim(&self) -> &Sim {
        &self.sim
    }

    pub fn set_recipe(&mut self, recipe: match_rules::Recipe) {
        self.sim.set_recipe(recipe);
    }

    pub fn connect(&mut self, peer: PlayerId) {
        self.peers.entry(peer).or_insert_with(|| Peer {
            username: format!("player{}", peer.0),
            outfit: Outfit::default(),
        });
        self.push(peer, true, Bytes::from(encode_welcome(peer.0)));
    }

    pub fn disconnect(&mut self, peer: PlayerId) {
        self.peers.remove(&peer);
        if let Some(left) = self.sim.leave(peer) {
            self.push_all(true, left);
        }
    }

    pub fn receive(&mut self, peer: PlayerId, bytes: &[u8], now_ms: u64) {
        if !self.peers.contains_key(&peer) {
            return;
        }
        let Ok(msg) = decode_client_message(bytes) else {
            return;
        };
        match msg {
            ClientMsg::Hello {
                username,
                look,
                color,
            } => {
                if !username.is_empty() {
                    let outfit = Outfit::new(look, color);
                    self.sim.rename(peer, username.clone());
                    self.sim.set_outfit(peer, outfit);
                    self.peers.insert(peer, Peer { username, outfit });
                }
            }
            ClientMsg::JoinRoom { .. } => self.join(peer),
            ClientMsg::Input {
                seq,
                key_up,
                key_down,
                key_left,
                key_right,
                mouse_down,
                weapon_switch,
                weapon_scroll,
                aim_angle,
                facing_left,
            } => {
                let input = PlayerInput {
                    key_up,
                    key_down,
                    key_left,
                    key_right,
                    mouse_down,
                    weapon_switch: WeaponId::try_from(weapon_switch).ok(),
                    weapon_scroll: weapon_scroll.clamp(-1, 1) as i8,
                    aim_angle,
                    facing_left,
                };
                self.sim.set_input(peer, seq, input);
            }
            ClientMsg::MatchCmd(cmd) => self.sim.match_command(peer, cmd),
            ClientMsg::Ping { client_time_ms } => {
                self.push(
                    peer,
                    false,
                    Bytes::from(encode_pong(client_time_ms, now_ms)),
                );
            }
        }
    }

    pub fn step(&mut self, now_ms: u64) {
        if let Some(snapshot) = self.sim.step(now_ms) {
            self.push_all(false, snapshot);
        }
        if let Some(update) = self.sim.take_match_update() {
            self.push_all(true, update);
        }
    }

    pub fn drain(&mut self) -> std::vec::Drain<'_, Outgoing> {
        self.outbox.drain(..)
    }

    fn join(&mut self, peer: PlayerId) {
        let Some(Peer { username, outfit }) = self.peers.get(&peer) else {
            return;
        };
        match self.sim.join(peer, username.clone()) {
            Ok(outcome) => {
                self.sim.set_outfit(peer, *outfit);
                self.push(peer, true, outcome.room_state);
                if let Some(joined) = outcome.joined_broadcast {
                    self.push_all_except(peer, true, joined);
                }
            }
            Err(err) => self.push(peer, true, Bytes::from(encode_join_rejected(err.reason()))),
        }
    }

    fn push(&mut self, peer: PlayerId, reliable: bool, bytes: Bytes) {
        self.outbox.push(Outgoing {
            peer,
            reliable,
            bytes,
        });
    }

    fn push_all(&mut self, reliable: bool, bytes: Bytes) {
        let peers: Vec<PlayerId> = self.sim.player_ids().collect();
        for peer in peers {
            self.push(peer, reliable, bytes.clone());
        }
    }

    fn push_all_except(&mut self, skip: PlayerId, reliable: bool, bytes: Bytes) {
        let peers: Vec<PlayerId> = self.sim.player_ids().filter(|id| *id != skip).collect();
        for peer in peers {
            self.push(peer, reliable, bytes.clone());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use binary_protocol::{
        encode_hello, encode_input, encode_join_room, encode_match_cmd, encode_ping, MatchCmd,
        MSG_MATCH, MSG_SNAPSHOT,
    };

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
        host.receive(PlayerId(peer), &encode_hello(name, None, None), 0);
        host.receive(PlayerId(peer), &encode_join_room("p2p", ""), 0);
    }

    #[test]
    fn join_sends_welcome_room_state_and_announces_to_others() {
        let mut host = host();
        join(&mut host, 1, "alice");
        let first = drained(&mut host);
        assert_eq!(first.len(), 2);
        assert!(first
            .iter()
            .all(|(peer, reliable, _)| *peer == 1 && *reliable));

        join(&mut host, 2, "bob");
        let second = drained(&mut host);
        assert_eq!(second.iter().filter(|(peer, ..)| *peer == 1).count(), 1);
        assert_eq!(second.iter().filter(|(peer, ..)| *peer == 2).count(), 2);
    }

    #[test]
    fn full_room_rejects_and_unknown_peers_are_ignored() {
        let mut host = host();
        join(&mut host, 1, "a");
        join(&mut host, 2, "b");
        drained(&mut host);
        join(&mut host, 3, "c");
        let rejected = drained(&mut host);
        assert_eq!(rejected.len(), 2);
        assert_eq!(host.sim().player_count(), 2);

        host.receive(PlayerId(9), &encode_ping(5), 0);
        assert!(drained(&mut host).is_empty());
    }

    #[test]
    fn snapshots_go_to_every_player_unreliably() {
        let mut host = host();
        join(&mut host, 1, "a");
        join(&mut host, 2, "b");
        drained(&mut host);
        host.receive(
            PlayerId(1),
            &encode_input(1, 0.0, false, false, false, true, false, false, -1, 0),
            0,
        );
        host.step(20);
        host.step(40);
        let out = drained(&mut host);
        let snapshots: Vec<_> = out
            .iter()
            .filter(|(_, _, kind)| *kind == MSG_SNAPSHOT)
            .collect();
        assert_eq!(snapshots.len(), 2);
        assert!(snapshots.iter().all(|(_, reliable, _)| !reliable));
    }

    #[test]
    fn match_state_goes_to_every_player_reliably() {
        let mut host = host();
        join(&mut host, 1, "a");
        join(&mut host, 2, "b");
        drained(&mut host);
        host.step(20);
        let updates: Vec<_> = drained(&mut host)
            .into_iter()
            .filter(|(_, _, kind)| *kind == MSG_MATCH)
            .collect();
        assert_eq!(updates.len(), 2);
        assert!(updates.iter().all(|(_, reliable, _)| *reliable));
        host.step(40);
        assert!(drained(&mut host)
            .iter()
            .all(|(_, _, kind)| *kind != MSG_MATCH));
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
        host.receive(PlayerId(2), &encode_match_cmd(&rail), 0);
        assert_eq!(host.sim().game().recipe().mode, match_rules::Mode::Ffa);
        host.receive(PlayerId(1), &encode_match_cmd(&rail), 0);
        assert_eq!(host.sim().game().recipe().mode, match_rules::Mode::Rail);
        for peer in [1, 2] {
            host.receive(PlayerId(peer), &encode_match_cmd(&MatchCmd::Ready(true)), 0);
        }
        host.step(20);
        assert_eq!(host.sim().game().phase(), match_rules::Phase::Countdown);
    }

    #[test]
    fn hello_after_joining_renames_the_player_for_everyone() {
        let mut host = host();
        join(&mut host, 1, "player-ab3d");
        join(&mut host, 2, "b");
        host.step(20);
        drained(&mut host);
        host.receive(PlayerId(1), &encode_hello("Evgenii", Some(2), Some(4)), 0);
        host.receive(PlayerId(1), &encode_hello("", None, None), 0);
        host.step(40);
        let updates: Vec<_> = host
            .drain()
            .filter(|out| out.bytes[0] == MSG_MATCH)
            .map(|out| String::from_utf8_lossy(&out.bytes).into_owned())
            .collect();
        assert_eq!(updates.len(), 2);
        assert!(updates
            .iter()
            .all(|json| json.contains("Evgenii") && !json.contains("player-ab3d")));
        assert!(updates
            .iter()
            .all(|json| json.contains("\"look\":2,\"color\":4")));
    }

    #[test]
    fn an_outfit_sent_before_joining_reaches_everyone() {
        let mut host = host();
        join(&mut host, 1, "a");
        host.connect(PlayerId(2));
        host.receive(PlayerId(2), &encode_hello("b", Some(3), Some(1)), 0);
        host.receive(PlayerId(2), &encode_join_room("p2p", ""), 0);
        let entry = &host.sim().game().entries()[1];
        assert_eq!(entry.outfit, Outfit::new(Some(3), Some(1)));
    }

    #[test]
    fn disconnect_announces_leave() {
        let mut host = host();
        join(&mut host, 1, "a");
        join(&mut host, 2, "b");
        drained(&mut host);
        host.disconnect(PlayerId(2));
        let out = drained(&mut host);
        assert_eq!(out.len(), 1);
        assert_eq!(out[0].0, 1);
        assert_eq!(host.sim().player_count(), 1);
    }
}
