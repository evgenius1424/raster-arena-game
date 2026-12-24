use std::collections::VecDeque;

use binary_protocol::PlayerInput;
use match_rules::Phase;
use physics_core::projectile::ProjectileKind;

use crate::clip::{Clip, Feat};
use crate::events::SimEvent;
use crate::game::WeaponId;
use crate::sim::{Sim, SimState};

pub const KEPT: usize = 3;

const LEAD_TICKS: u64 = 130;
const TAIL_TICKS: u64 = 34;
const SEGMENT_TICKS: usize = 25;
const SEGMENTS: usize = 8;
const APART_TICKS: u64 = 110;
const CHAIN_TICKS: u64 = 150;

const FAVOURITE: f32 = 25.0;
const FULL_FLIGHT_TICKS: f32 = 35.0;
const SHORT_FLIGHT_TICKS: f32 = 8.0;
const LONG_SHOT: f32 = 560.0;
const LAST_BREATH_HEALTH: i32 = 20;
const FULL_SPEED: f32 = 8.0;

/// Keeps the last seconds of a match and picks its most spectacular frags.
#[derive(Clone, Default)]
pub struct Highlights {
    favourite: Option<u64>,
    tape: Tape,
    stances: Vec<Stance>,
    phase: Option<Phase>,
    frags: Vec<(u64, u64)>,
    pending: Option<Frag>,
    best: Vec<(Frag, Clip)>,
}

#[derive(Clone, Default)]
struct Tape {
    segments: VecDeque<Segment>,
    resets: u64,
}

#[derive(Clone)]
struct Segment {
    start: SimState,
    inputs: Vec<PlayerInput>,
}

#[derive(Clone, Copy)]
struct Stance {
    id: u64,
    x: f32,
    y: f32,
    speed: f32,
    flight: f32,
    health: i32,
    dead: bool,
}

#[derive(Clone, Copy)]
struct Frag {
    tick: u64,
    attacker: u64,
    victim: u64,
    weapon: WeaponId,
    feat: Feat,
    score: f32,
}

impl Highlights {
    pub fn favour(&mut self, player: Option<u64>) {
        self.favourite = player;
    }

    /// Call with the inputs in place, right before the sim advances.
    pub fn before(&mut self, sim: &Sim) {
        if self.tape.resets != sim.resets() && sim.game().round() <= 1 {
            self.best.clear();
        }
        if !self.tape.record(sim) {
            self.pending = None;
            self.frags.clear();
        }
        self.phase = Some(sim.game().phase());
        self.note_stances(sim);
    }

    /// Call right after the sim advanced.
    pub fn after(&mut self, sim: &Sim) {
        if matches!(self.phase, Some(Phase::Live | Phase::Overtime)) {
            for event in sim.last_events() {
                let SimEvent::Damage {
                    attacker_id,
                    target_id,
                    killed: true,
                    ..
                } = *event
                else {
                    continue;
                };
                if attacker_id != target_id {
                    self.note_frag(sim, attacker_id, target_id);
                }
            }
        }
        let done = |frag: &Frag| sim.current_tick() >= frag.tick + TAIL_TICKS;
        if self.pending.as_ref().is_some_and(done) {
            if let Some(frag) = self.pending.take() {
                self.keep(frag);
            }
        }
    }

    pub fn forget_tape(&mut self) {
        self.tape.segments.clear();
        self.pending = None;
    }

    pub fn len(&self) -> usize {
        self.best.len()
    }

    pub fn is_empty(&self) -> bool {
        self.best.is_empty()
    }

    pub fn clip(&self, index: usize) -> Option<&Clip> {
        self.best.get(index).map(|(_, clip)| clip)
    }

    fn note_stances(&mut self, sim: &Sim) {
        let old = std::mem::take(&mut self.stances);
        let flight = |id| {
            let before = old.iter().find(|stance| stance.id == id);
            before.map_or(0.0, |stance: &Stance| stance.flight)
        };
        self.stances = sim
            .state()
            .players
            .iter()
            .map(|player| Stance {
                id: player.id,
                x: player.x,
                y: player.y,
                speed: player.velocity_x.hypot(player.velocity_y),
                flight: if player.is_on_ground() || player.dead {
                    0.0
                } else {
                    flight(player.id) + 1.0
                },
                health: player.health,
                dead: player.dead,
            })
            .collect();
    }

    fn note_frag(&mut self, sim: &Sim, attacker: u64, victim: u64) {
        let tick = sim.current_tick();
        self.frags.retain(|(_, at)| at + CHAIN_TICKS >= tick);
        self.frags.push((attacker, tick));
        let stance = |id| self.stances.iter().find(|stance| stance.id == id);
        let (Some(from), Some(to)) = (stance(attacker), stance(victim)) else {
            return;
        };
        let weapon = weapon_of(sim, attacker);
        let chain = self.frags.iter().filter(|(id, _)| *id == attacker).count();
        let won = sim.game().phase() == Phase::Ended;
        let (feat, score) = judge(from, to, weapon, chain, won);
        let favoured = self.favourite == Some(attacker);
        let frag = Frag {
            tick,
            attacker,
            victim,
            weapon,
            feat,
            score: score + if favoured { FAVOURITE } else { 0.0 },
        };
        if self.pending.is_none_or(|other| other.score <= frag.score) {
            self.pending = Some(frag);
        }
    }

    fn keep(&mut self, frag: Frag) {
        let near = |other: &Frag| other.tick.abs_diff(frag.tick) < APART_TICKS;
        if self
            .best
            .iter()
            .any(|(other, _)| near(other) && other.score > frag.score)
        {
            return;
        }
        if self.best.len() == KEPT && self.best.iter().all(|(other, _)| other.score >= frag.score) {
            return;
        }
        let Some(clip) = self.tape.cut(&frag) else {
            return;
        };
        self.best.retain(|(other, _)| !near(other));
        self.best.push((frag, clip));
        self.best
            .sort_by(|(a, _), (b, _)| b.score.total_cmp(&a.score));
        self.best.truncate(KEPT);
    }
}

impl Tape {
    fn record(&mut self, sim: &Sim) -> bool {
        let inputs = sim.inputs();
        let continues = self.resets == sim.resets()
            && self.segments.back().is_some_and(|last| {
                last.start.players.len() == inputs.len() && last.end() == sim.current_tick()
            });
        if !continues {
            self.segments.clear();
            self.resets = sim.resets();
        }
        if inputs.is_empty() {
            return false;
        }
        if self.segments.back().is_none_or(Segment::is_full) {
            if self.segments.len() == SEGMENTS {
                self.segments.pop_front();
            }
            self.segments.push_back(Segment {
                start: sim.state().clone(),
                inputs: Vec::with_capacity(inputs.len() * SEGMENT_TICKS),
            });
        }
        if let Some(segment) = self.segments.back_mut() {
            segment.inputs.extend_from_slice(inputs);
        }
        continues
    }

    fn cut(&self, frag: &Frag) -> Option<Clip> {
        let from = frag.tick.saturating_sub(LEAD_TICKS);
        let reaches = |segment: &Segment| segment.start.tick <= from;
        let first = self.segments.iter().rposition(reaches).unwrap_or(0);
        let start = self.segments.get(first)?.start.clone();
        let inputs = self.segments.range(first..);
        Some(Clip {
            kill: (frag.tick - 1).checked_sub(start.tick)? as usize,
            inputs: inputs
                .flat_map(|segment| segment.inputs.iter().copied())
                .collect(),
            start,
            attacker: frag.attacker,
            victim: frag.victim,
            weapon: frag.weapon as u8,
            feat: frag.feat,
        })
    }
}

impl Segment {
    fn end(&self) -> u64 {
        self.start.tick + (self.inputs.len() / self.start.players.len()) as u64
    }

    fn is_full(&self) -> bool {
        self.inputs.len() >= self.start.players.len() * SEGMENT_TICKS
    }
}

fn judge(from: &Stance, to: &Stance, weapon: WeaponId, chain: usize, won: bool) -> (Feat, f32) {
    let flight = |stance: &Stance, points: f32| {
        if stance.flight < SHORT_FLIGHT_TICKS {
            return 0.0;
        }
        points * (0.5 + 0.5 * (stance.flight / FULL_FLIGHT_TICKS).min(1.0))
    };
    let aimed = matches!(
        weapon,
        WeaponId::Rail | WeaponId::Rocket | WeaponId::Grenade
    );
    let distance = (from.x - to.x).hypot(from.y - to.y) / LONG_SHOT;
    let feats = [
        (Feat::Winner, if won { 22.0 } else { 0.0 }),
        (Feat::Double, if chain == 2 { 34.0 } else { 0.0 }),
        (Feat::Triple, if chain > 2 { 60.0 } else { 0.0 }),
        (
            Feat::MidAir,
            if aimed {
                flight(to, 32.0)
            } else {
                flight(to, 14.0)
            },
        ),
        (Feat::Flying, flight(from, 20.0)),
        (
            Feat::LongShot,
            if aimed && distance >= 1.0 { 24.0 } else { 0.0 },
        ),
        (
            Feat::LastBreath,
            if !from.dead && from.health <= LAST_BREATH_HEALTH {
                18.0
            } else {
                0.0
            },
        ),
        (Feat::Posthumous, if from.dead { 21.0 } else { 0.0 }),
    ];
    let best = feats.iter().fold((Feat::Plain, 0.0), |best, &next| {
        if next.1 > best.1 {
            next
        } else {
            best
        }
    });
    let speed = (to.speed.max(from.speed) / FULL_SPEED).min(1.0) * 8.0;
    let reach = if aimed { distance.min(1.0) * 10.0 } else { 0.0 };
    let total = feats.iter().map(|(_, points)| points).sum::<f32>();
    (best.0, total + speed + reach + flair(weapon))
}

fn flair(weapon: WeaponId) -> f32 {
    match weapon {
        WeaponId::Gauntlet => 32.0,
        WeaponId::Grenade => 22.0,
        WeaponId::Rocket | WeaponId::Rail => 16.0,
        WeaponId::Bfg => 12.0,
        WeaponId::Plasma => 8.0,
        WeaponId::Shaft => 6.0,
        WeaponId::Shotgun => 5.0,
        WeaponId::Machine => 0.0,
    }
}

fn weapon_of(sim: &Sim, attacker: u64) -> WeaponId {
    let blast = sim.last_events().iter().find_map(|event| match *event {
        SimEvent::Explosion { owner_id, kind, .. } if owner_id == attacker => {
            ProjectileKind::from_u8(kind)
        }
        _ => None,
    });
    let shot = sim.last_events().iter().any(|event| {
        matches!(*event, SimEvent::WeaponFired { player_id, weapon_id }
            if player_id == attacker && !matches!(weapon_id, 3 | 4 | 6 | 8))
    });
    match blast.filter(|_| !shot) {
        Some(ProjectileKind::Rocket) => WeaponId::Rocket,
        Some(ProjectileKind::Grenade) => WeaponId::Grenade,
        Some(ProjectileKind::Plasma) => WeaponId::Plasma,
        Some(ProjectileKind::Bfg) => WeaponId::Bfg,
        None => sim
            .player_state(crate::PlayerId(attacker))
            .and_then(|player| WeaponId::try_from(player.current_weapon).ok())
            .unwrap_or(WeaponId::Machine),
    }
}
