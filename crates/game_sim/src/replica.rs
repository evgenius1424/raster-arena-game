use std::collections::VecDeque;

use binary_protocol::{
    decode_turns, encode_inputs, PlayerInput, TurnPacket, MSG_KEYFRAME, MSG_TURNS,
};
use smallvec::SmallVec;

use crate::events::SimEvent;
use crate::highlights::Highlights;
use crate::map::{GameMap, MapItem};
use crate::physics::PlayerState;
use crate::sim::{PlayerId, Sim, SimConfig, SimState};
use physics_core::projectile::Projectile;

const MAX_PENDING: usize = 60;
const MAX_EVENTS: usize = 256;
const SAME_SHOT_TICKS: u64 = 10;
const SAME_BLAST_DISTANCE: f32 = 48.0;
const TELEPORT_DISTANCE: f32 = 120.0;

#[derive(Clone)]
pub struct Replica {
    me: PlayerId,
    confirmed: Sim,
    predicted: Sim,
    synced: bool,
    outdated: bool,
    pending: VecDeque<PlayerInput>,
    consumed: u32,
    events: Vec<SimEvent>,
    shown_shots: VecDeque<u64>,
    shown_blasts: Vec<Blast>,
    corrections: Vec<Correction>,
    recoveries: u32,
    highlights: Option<Highlights>,
}

#[derive(Clone, Copy)]
pub struct Correction {
    pub player_id: u64,
    pub x: f32,
    pub y: f32,
}

#[derive(Clone, Copy)]
struct Blast {
    id: u64,
    owner_id: u64,
    x: f32,
    y: f32,
    tick: u64,
}

impl Replica {
    pub fn new(map: GameMap, tick_rate: u64, me: PlayerId) -> Self {
        let sim = |map| {
            Sim::new(
                map,
                SimConfig {
                    room_id: String::new(),
                    max_players: usize::MAX,
                    tick_rate,
                },
            )
        };
        Self {
            me,
            confirmed: sim(map.clone()),
            predicted: sim(map),
            synced: false,
            outdated: false,
            pending: VecDeque::new(),
            consumed: 0,
            events: Vec::new(),
            shown_shots: VecDeque::new(),
            shown_blasts: Vec::new(),
            corrections: Vec::new(),
            recoveries: 0,
            highlights: None,
        }
    }

    pub fn keep_highlights(&mut self) {
        self.highlights = Some(Highlights::default());
    }

    pub fn highlights(&self) -> Option<&Highlights> {
        self.highlights.as_ref()
    }

    pub fn confirmed(&self) -> &Sim {
        &self.confirmed
    }

    pub fn is_playing(&self) -> bool {
        self.predicted.contains(self.me)
    }

    pub fn recoveries(&self) -> u32 {
        self.recoveries
    }

    pub fn ticks_ahead(&self) -> usize {
        self.pending.len()
    }

    pub fn receive(&mut self, bytes: &[u8]) {
        match bytes.first() {
            Some(&MSG_KEYFRAME) => {
                if let Some(state) = SimState::from_bytes(&bytes[1..]) {
                    self.take_keyframe(&state);
                }
            }
            Some(&MSG_TURNS) => {
                if let Ok(packet) = decode_turns(bytes) {
                    self.take_turns(&packet);
                }
            }
            _ => {}
        }
    }

    pub fn prepare(&mut self) -> bool {
        let changed = self.outdated;
        self.settle();
        changed
    }

    pub fn step(&mut self, input: PlayerInput) -> bool {
        self.settle();
        if !self.is_playing() || self.pending.len() >= MAX_PENDING {
            return false;
        }
        let input = input.as_sent();
        self.pending.push_back(input);
        self.predict(input);
        for event in self.predicted.take_events() {
            self.show_predicted(event);
        }
        true
    }

    pub fn packet(&self) -> Vec<u8> {
        let ack = if self.synced {
            self.confirmed.current_tick() as u32
        } else {
            0
        };
        encode_inputs(ack, self.consumed + 1, &self.pending)
    }

    pub fn player(&self, id: PlayerId) -> Option<PlayerState> {
        let confirmed = self.confirmed.player_state(id);
        if let Some(fallen) = confirmed.filter(|player| player.dead) {
            return Some(fallen.clone());
        }
        let mut player = self.predicted.player_state(id)?.clone();
        if player.dead && confirmed.is_some() {
            player.dead = false;
            player.health = player.health.max(1);
        }
        Some(player)
    }

    pub fn player_ids(&self) -> impl Iterator<Item = PlayerId> + '_ {
        self.predicted.player_ids()
    }

    pub fn projectiles(&self) -> &[Projectile] {
        self.predicted.projectiles()
    }

    pub fn items(&self) -> &[MapItem] {
        self.predicted.items()
    }

    pub fn take_events(&mut self) -> Vec<SimEvent> {
        std::mem::take(&mut self.events)
    }

    pub fn take_corrections(&mut self) -> Vec<Correction> {
        std::mem::take(&mut self.corrections)
    }

    #[cfg(test)]
    pub fn is_synced(&self) -> bool {
        self.synced
    }

    #[cfg(test)]
    pub fn disturb(&mut self, change: impl FnOnce(&mut Sim)) {
        change(&mut self.confirmed);
    }

    fn take_keyframe(&mut self, state: &SimState) {
        if !state.fits(&self.confirmed) {
            return;
        }
        if self.synced && state.tick() <= self.confirmed.current_tick() {
            return;
        }
        self.confirmed.restore(state);
        if let Some(highlights) = &mut self.highlights {
            highlights.forget_tape();
        }
        self.synced = true;
        self.outdated = true;
        self.shown_shots.clear();
        self.shown_blasts.clear();
    }

    fn take_turns(&mut self, packet: &TurnPacket) {
        let next = self.confirmed.current_tick() + 1;
        let first = packet.first_tick as u64;
        let end = first + packet.turns.len() as u64;
        if !self.synced || first > next || end <= next {
            return;
        }
        for turn in packet.turns.iter().skip((next - first) as usize) {
            for command in &turn.commands {
                self.confirmed.command(command);
            }
            self.confirmed.drive_all(&turn.inputs);
            if let Some(highlights) = &mut self.highlights {
                highlights.before(&self.confirmed);
            }
            self.confirmed.advance();
            if let Some(highlights) = &mut self.highlights {
                highlights.after(&self.confirmed);
            }
            self.show_confirmed();
            let differs = |sum| sum != self.confirmed.checksum();
            if turn.checksum.is_some_and(differs) {
                self.synced = false;
                self.recoveries += 1;
                break;
            }
        }
        let acknowledged = packet.consumed.saturating_sub(self.consumed) as usize;
        self.pending.drain(..acknowledged.min(self.pending.len()));
        self.consumed += acknowledged as u32;
        self.outdated = true;
    }

    fn settle(&mut self) {
        if !std::mem::take(&mut self.outdated) {
            return;
        }
        let before = self.drawn_players();
        self.predicted.restore(self.confirmed.state());
        for idx in 0..self.pending.len() {
            self.predict(self.pending[idx]);
            for event in self.predicted.take_events() {
                if matches!(event, SimEvent::Explosion { .. }) {
                    self.show_predicted(event);
                }
            }
        }
        for now in self.drawn_players() {
            let was = before
                .iter()
                .find(|was| was.id == now.id && was.dead == now.dead);
            let Some(was) = was else {
                continue;
            };
            let (x, y) = (was.x - now.x, was.y - now.y);
            if (x, y) != (0.0, 0.0) && x.hypot(y) < TELEPORT_DISTANCE {
                self.corrections.push(Correction {
                    player_id: now.id,
                    x,
                    y,
                });
            }
        }
    }

    fn predict(&mut self, input: PlayerInput) {
        self.predicted.drive(self.me, input);
        self.predicted.advance();
    }

    fn drawn_players(&self) -> SmallVec<[PlayerState; 8]> {
        self.player_ids().filter_map(|id| self.player(id)).collect()
    }

    fn show_predicted(&mut self, event: SimEvent) {
        let tick = self.predicted.current_tick();
        match event {
            SimEvent::WeaponFired { player_id, .. } if player_id == self.me.0 => {
                self.shown_shots.push_back(tick);
            }
            SimEvent::Explosion {
                id, owner_id, x, y, ..
            } => {
                if self.shown_blasts.iter().any(|blast| blast.id == id) {
                    return;
                }
                self.shown_blasts.push(Blast {
                    id,
                    owner_id,
                    x,
                    y,
                    tick,
                });
            }
            _ if shooter(&event) != Some(self.me.0) => return,
            _ => {}
        }
        self.show(event);
    }

    fn show_confirmed(&mut self) {
        let tick = self.confirmed.current_tick();
        self.shown_shots
            .retain(|shot| shot + SAME_SHOT_TICKS >= tick);
        self.shown_blasts
            .retain(|blast| blast.tick + SAME_SHOT_TICKS >= tick);
        let mut already_shown = false;
        for event in self.confirmed.take_events() {
            match event {
                SimEvent::ProjectileSpawn { .. } => continue,
                SimEvent::Explosion {
                    id, owner_id, x, y, ..
                } => {
                    if self.forget_blast(id, owner_id, x, y) {
                        continue;
                    }
                }
                SimEvent::WeaponFired { player_id, .. } if player_id == self.me.0 => {
                    already_shown = self
                        .shown_shots
                        .front()
                        .is_some_and(|shot| *shot <= tick + SAME_SHOT_TICKS);
                    if already_shown {
                        self.shown_shots.pop_front();
                        continue;
                    }
                }
                _ if already_shown && shooter(&event) == Some(self.me.0) => continue,
                _ => {}
            }
            self.show(event);
        }
    }

    fn forget_blast(&mut self, id: u64, owner_id: u64, x: f32, y: f32) -> bool {
        let near = |blast: &Blast| (blast.x - x).hypot(blast.y - y) < SAME_BLAST_DISTANCE;
        let blasts = &self.shown_blasts;
        let found = blasts
            .iter()
            .position(|blast| blast.id == id && near(blast))
            .or_else(|| {
                blasts
                    .iter()
                    .position(|blast| blast.owner_id == owner_id && near(blast))
            });
        if let Some(index) = found {
            self.shown_blasts.remove(index);
        }
        found.is_some()
    }

    fn show(&mut self, event: SimEvent) {
        if self.events.len() < MAX_EVENTS {
            self.events.push(event);
        }
    }
}

fn shooter(event: &SimEvent) -> Option<u64> {
    match *event {
        SimEvent::Rail { player_id, .. }
        | SimEvent::Shaft { player_id, .. }
        | SimEvent::BulletImpact { player_id, .. }
        | SimEvent::Gauntlet { player_id, .. } => Some(player_id),
        _ => None,
    }
}
