use std::collections::VecDeque;
use std::rc::Rc;

use binary_protocol::{decode_turns, encode_hello, encode_join_room, MSG_KEYFRAME, MSG_TURNS};
use state_graph::{flag, record, set, tuple, StateGraph};

use crate::host::Pace;
use crate::{GameMap, Host, PlayerId, Replica, SimConfig};

const MAP: &str = "00000000\n0  RR  0\n0      0\n00000000\n";
const ME: PlayerId = PlayerId(1);
const NEVER: u32 = 99;
const PACE: Pace = Pace {
    checksum_every: 2,
    turns_kept: 5,
    keyframe_retry: 5,
    packets: 1,
    packet_turns: 5,
};
const DELAY: u32 = 1;
const SLOW_FRAME: u32 = 2;
const FAR: u32 = PACE.turns_kept as u32 + DELAY + SLOW_FRAME + 2;

#[derive(Clone)]
struct World {
    host: Host,
    replica: Replica,
    turns: Vec<Packet>,
    acks: Vec<Packet>,
    frames: VecDeque<Packet>,
    history: Vec<Rc<Vec<u8>>>,
    calm: bool,
}

#[derive(Clone)]
struct Packet {
    sent: u32,
    first: u32,
    last: u32,
    bytes: Vec<u8>,
}

#[test]
fn turns_and_keyframes_move_exactly_like_the_tla_model() {
    let graph = StateGraph::explore(vec![World::new()], World::next_states, World::show);
    if let Ok(path) = std::env::var("TURNS_GRAPH") {
        graph.assert_same_as_tlc(&std::fs::read_to_string(path).unwrap());
    }
    assert_eq!(
        graph.size(),
        (82_054, 301_989),
        "update formal/Turns.tla, then run formal/check.sh"
    );
}

impl World {
    fn new() -> Self {
        let map = GameMap::parse(MAP, "test");
        let config = SimConfig {
            room_id: "model".to_string(),
            max_players: 1,
            tick_rate: 50,
        };
        let mut host = Host::new(map.clone(), config).with_pace(PACE);
        host.connect(ME);
        host.receive(ME, &encode_hello("me", None, None));
        host.receive(ME, &encode_join_room("model", "test"));
        host.drain();
        Self {
            history: vec![Rc::new(host.sim().state().to_bytes())],
            host,
            replica: Replica::new(map, 50, ME),
            turns: Vec::new(),
            acks: Vec::new(),
            frames: VecDeque::new(),
            calm: false,
        }
    }

    fn next_states(&self) -> Vec<Self> {
        let mut next = Vec::new();
        let mut act = |action: &dyn Fn(&mut Self)| {
            let mut copy = self.clone();
            action(&mut copy);
            next.push(copy);
        };
        if self.in_time() {
            act(&Self::pass_a_tick);
        }
        for index in 0..self.acks.len() {
            act(&|world| {
                let packet = world.acks.remove(index);
                world.host.receive(ME, &packet.bytes);
            });
        }
        for index in 0..self.turns.len() {
            act(&|world| {
                let packet = world.turns.remove(index);
                world.replica.receive(&packet.bytes);
            });
        }
        if !self.frames.is_empty() {
            act(&|world| {
                let packet = world.frames.pop_front().unwrap();
                world.replica.receive(&packet.bytes);
            });
        }
        if !self.calm {
            act(&|world| world.calm = true);
            act(&|world| {
                world.frames.pop_back();
            });
            if self.replica.is_synced() && self.is_right() {
                act(&Self::drift);
            }
        }
        next
    }

    fn in_time(&self) -> bool {
        let limit = if self.calm { 1 } else { SLOW_FRAME };
        let fresh = |packet: &Packet| !self.calm || self.age(packet.sent) < 1;
        self.frames.iter().all(|frame| self.age(frame.sent) < limit)
            && self.turns.iter().chain(&self.acks).all(fresh)
    }

    fn pass_a_tick(&mut self) {
        let bytes = self.replica.packet();
        let at = self.confirmed();
        self.host.step();
        let tick = self.tick();
        self.history
            .push(Rc::new(self.host.sim().state().to_bytes()));
        self.acks.push(Packet {
            sent: tick,
            first: if self.replica.is_synced() { at } else { 0 },
            last: 0,
            bytes,
        });
        for out in self.host.drain() {
            let bytes = out.bytes.to_vec();
            match bytes[0] {
                MSG_KEYFRAME => self.frames.push_back(Packet {
                    sent: tick,
                    first: tick,
                    last: tick,
                    bytes,
                }),
                MSG_TURNS => {
                    let packet = decode_turns(&bytes).unwrap();
                    self.turns.push(Packet {
                        sent: tick,
                        first: packet.first_tick,
                        last: packet.first_tick + packet.turns.len() as u32 - 1,
                        bytes,
                    });
                }
                _ => {}
            }
        }
        self.acks.retain(|packet| tick - packet.sent <= DELAY);
        self.turns.retain(|packet| tick - packet.sent <= DELAY);
    }

    fn drift(&mut self) {
        self.replica.disturb(|sim| {
            let (x, y) = sim.player_state(ME).map(|me| (me.x, me.y)).unwrap();
            sim.place(ME, x + 1.0, y);
        });
    }

    fn is_right(&self) -> bool {
        let at = self.confirmed();
        at == 0 || *self.history[at as usize] == self.replica.confirmed().state().to_bytes()
    }

    fn confirmed(&self) -> u32 {
        self.replica.confirmed().current_tick() as u32
    }

    fn tick(&self) -> u32 {
        self.host.sim().current_tick() as u32
    }

    fn age(&self, tick: u32) -> u32 {
        match tick {
            0 => NEVER,
            _ => (self.tick() - tick).min(FAR),
        }
    }

    fn show(&self) -> String {
        let (kept, ack, sent) = self.host.progress(ME);
        let turns = self.turns.iter().map(|packet| {
            record([
                ("first", self.age(packet.first).to_string()),
                ("last", self.age(packet.last).to_string()),
                ("age", self.age(packet.sent).to_string()),
            ])
        });
        let acks = self.acks.iter().map(|packet| {
            record([
                ("at", self.age(packet.first).to_string()),
                ("age", self.age(packet.sent).to_string()),
            ])
        });
        record([
            ("beat", (self.tick() % PACE.checksum_every).to_string()),
            ("kept", kept.to_string()),
            ("ack", self.age(ack).to_string()),
            ("sent", self.age(sent.unwrap_or(0)).to_string()),
            ("turns", set(turns)),
            ("acks", set(acks)),
            (
                "frames",
                tuple(self.frames.iter().map(|frame| self.age(frame.sent))),
            ),
            ("at", self.age(self.confirmed()).to_string()),
            ("synced", flag(self.replica.is_synced())),
            ("good", flag(self.is_right())),
            ("calm", flag(self.calm)),
        ])
    }
}
