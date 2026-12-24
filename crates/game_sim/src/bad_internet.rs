use std::collections::BTreeMap;

use binary_protocol::{encode_hello, encode_join_room, PlayerInput};
use rand::{RngExt, SeedableRng};
use rand_chacha::ChaCha8Rng;

use crate::map::GameMap;
use crate::sim::{PlayerId, Sim, SimConfig};
use crate::{Host, Replica};

const MAP: &str = include_str!("../../../apps/client/public/maps/crucible.txt");

struct Link {
    delay: u32,
    jitter: u32,
    loss: f64,
    burst: u32,
    dead_until: u32,
    in_flight: BTreeMap<(u32, u64), Vec<u8>>,
    sent: u64,
}

struct Client {
    id: PlayerId,
    replica: Replica,
    up: Link,
    down: Link,
    safe: Link,
    input: PlayerInput,
    pressed: Vec<u8>,
    played: Vec<u8>,
}

struct Party {
    host: Host,
    clients: Vec<Client>,
    rng: ChaCha8Rng,
    now: u32,
    states: BTreeMap<u64, Vec<u8>>,
}

impl Link {
    fn new(delay: u32, jitter: u32, loss: f64, burst: u32) -> Self {
        Self {
            delay,
            jitter,
            loss,
            burst,
            dead_until: 0,
            in_flight: BTreeMap::new(),
            sent: 0,
        }
    }

    fn send(&mut self, now: u32, bytes: Vec<u8>, rng: &mut ChaCha8Rng) {
        if now >= self.dead_until && rng.random_bool(self.loss / self.burst as f64) {
            self.dead_until = now + self.burst;
        }
        if now < self.dead_until {
            return;
        }
        self.sent += 1;
        let arrival = now + self.delay + rng.random_range(0..=self.jitter);
        self.in_flight.insert((arrival, self.sent), bytes);
    }

    fn arrived(&mut self, now: u32) -> Vec<Vec<u8>> {
        let later = self.in_flight.split_off(&(now + 1, 0));
        std::mem::replace(&mut self.in_flight, later)
            .into_values()
            .collect()
    }
}

impl Party {
    fn new(players: u64, delay: u32, jitter: u32, loss: f64, burst: u32) -> Self {
        let mut host = Host::new(
            GameMap::parse(MAP, "crucible"),
            SimConfig {
                room_id: "party".to_string(),
                max_players: 8,
                tick_rate: 50,
            },
        );
        let clients = (1..=players)
            .map(PlayerId)
            .map(|id| {
                host.connect(id);
                host.receive(id, &encode_hello("x", None, None));
                host.receive(id, &encode_join_room("party", "crucible"));
                Client {
                    id,
                    replica: Replica::new(GameMap::parse(MAP, "crucible"), 50, id),
                    up: Link::new(delay, jitter, loss, burst),
                    down: Link::new(delay, jitter, loss, burst),
                    safe: Link::new(delay * 3, 0, 0.0, 1),
                    input: PlayerInput::default(),
                    pressed: Vec::new(),
                    played: Vec::new(),
                }
            })
            .collect();
        Self {
            host,
            clients,
            rng: ChaCha8Rng::seed_from_u64(7),
            now: 0,
            states: BTreeMap::new(),
        }
    }

    fn run(&mut self, ticks: u32, pressing: bool) {
        for _ in 0..ticks {
            self.now += 1;
            for client in &mut self.clients {
                for bytes in client.up.arrived(self.now) {
                    self.host.receive(client.id, &bytes);
                }
            }
            self.host.step();
            self.states.insert(
                self.host.sim().current_tick(),
                self.host.sim().state().to_bytes(),
            );
            for (client, input) in self.clients.iter_mut().zip(&self.host.last_turn().inputs) {
                client.played.extend(input.weapon_switch);
            }
            for out in self.host.drain() {
                let client = &mut self.clients[out.peer.0 as usize - 1];
                let link = if out.reliable {
                    &mut client.safe
                } else {
                    &mut client.down
                };
                link.send(self.now, out.bytes.to_vec(), &mut self.rng);
            }
            for client in &mut self.clients {
                client.play(self.now, pressing, &mut self.rng);
            }
        }
    }

    fn assert_every_match_is_the_same(&self) {
        for client in &self.clients {
            let state = client.replica.confirmed().state();
            assert_eq!(
                Some(&state.to_bytes()),
                self.states.get(&state.tick()),
                "player {} differs at tick {}",
                client.id.0,
                state.tick()
            );
            assert!(self.now - state.tick() as u32 <= 40);
        }
    }
}

impl Client {
    fn play(&mut self, now: u32, pressing: bool, rng: &mut ChaCha8Rng) {
        for bytes in self
            .safe
            .arrived(now)
            .into_iter()
            .chain(self.down.arrived(now))
        {
            self.replica.receive(&bytes);
        }
        self.input = self.input.held();
        if !pressing {
            self.input = self.input.released();
        } else if rng.random_bool(0.1) {
            self.input = PlayerInput {
                key_up: rng.random(),
                key_down: rng.random_bool(0.1),
                key_left: rng.random(),
                key_right: rng.random(),
                mouse_down: rng.random(),
                facing_left: rng.random(),
                weapon_switch: rng.random_bool(0.3).then(|| rng.random_range(0..5)),
                weapon_scroll: 0,
                aim_angle: rng.random_range(-3.0..3.0),
            };
        }
        if self.replica.step(self.input) {
            self.pressed.extend(self.input.weapon_switch);
        }
        self.replica.take_events();
        self.replica.take_corrections();
        self.up.send(now, self.replica.packet(), rng);
    }
}

#[test]
fn every_player_sees_the_same_match_on_bad_internet() {
    for (delay, jitter, loss, burst) in [
        (0, 0, 0.0, 1),
        (2, 1, 0.05, 1),
        (4, 3, 0.2, 3),
        (8, 4, 0.3, 5),
    ] {
        let mut party = Party::new(8, delay, jitter, loss, burst);
        party.run(1500, true);
        party.assert_every_match_is_the_same();
        for client in &party.clients {
            assert_eq!(client.replica.recoveries(), 0);
        }
    }
}

#[test]
fn a_player_whose_internet_drops_out_catches_up() {
    for ticks in [30, 200, 600] {
        let mut party = Party::new(3, 3, 1, 0.05, 1);
        party.run(500, true);
        let back_at = party.now + ticks;
        party.clients[0].up.dead_until = back_at;
        party.clients[0].down.dead_until = back_at;
        party.run(ticks, true);
        party.run(150, true);
        party.assert_every_match_is_the_same();
        assert!(party.clients[0].replica.ticks_ahead() < 15);
    }
}

#[test]
fn a_replica_that_drifted_gets_the_whole_match_again() {
    let mut party = Party::new(2, 2, 0, 0.0, 1);
    party.run(300, true);
    let drift = |sim: &mut Sim| sim.place(PlayerId(2), 100.0, 100.0);
    party.clients[0].replica.disturb(drift);
    party.run(200, true);
    assert_eq!(party.clients[0].replica.recoveries(), 1);
    party.assert_every_match_is_the_same();
}

#[test]
fn lost_packets_do_not_lose_key_presses() {
    let mut party = Party::new(2, 3, 2, 0.25, 2);
    party.run(1500, true);
    party.run(100, false);
    for client in &party.clients {
        assert_eq!(client.played, client.pressed);
    }
}

#[test]
fn a_keyframe_from_another_map_is_ignored() {
    let mut party = Party::new(1, 0, 0, 0.0, 1);
    party.host.step();
    let keyframe = party.host.sim().state().to_bytes();
    let bare = GameMap::parse("R", "bare");
    let mut replica = Replica::new(bare, 50, PlayerId(1));
    replica.receive(&binary_protocol::encode_keyframe(&keyframe));
    assert!(!replica.is_synced());
}
