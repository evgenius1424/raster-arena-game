use binary_protocol::PlayerInput;
use match_rules::{Match, Mode, Recipe};

use crate::clip_code;
use crate::events::SimEvent;
use crate::sim::{PlayerId, Sim, SimState};

const LEADS: [usize; 4] = [130, 110, 90, 75];
const SHORTEST_LEAD: usize = 50;

#[derive(Clone)]
pub struct Clip {
    pub start: SimState,
    pub inputs: Vec<PlayerInput>,
    pub kill: usize,
    pub attacker: u64,
    pub victim: u64,
    pub weapon: u8,
    pub feat: Feat,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[repr(u8)]
pub enum Feat {
    #[default]
    Plain = 0,
    Winner = 1,
    Double = 2,
    Triple = 3,
    MidAir = 4,
    Flying = 5,
    LongShot = 6,
    LastBreath = 7,
    Posthumous = 8,
}

#[derive(Clone)]
pub struct Playback {
    clip: Clip,
    sim: Sim,
    next: usize,
}

impl Feat {
    pub fn from_u8(value: u8) -> Self {
        [
            Self::Winner,
            Self::Double,
            Self::Triple,
            Self::MidAir,
            Self::Flying,
            Self::LongShot,
            Self::LastBreath,
            Self::Posthumous,
        ]
        .into_iter()
        .find(|feat| *feat as u8 == value)
        .unwrap_or_default()
    }
}

impl Clip {
    pub fn read(bytes: &[u8], sim: &Sim) -> Option<Self> {
        clip_code::read(bytes, sim.map(), sim.items()).filter(|clip| clip.plays_out(sim))
    }

    pub fn write(&self) -> Vec<u8> {
        clip_code::write(self)
    }

    /// Shortens the lead, then leaves out the farthest bystanders, until the code fits. Every
    /// version is played first and kept only if the same frag still happens on the same tick.
    pub fn write_within(&self, sim: &Sim, max_bytes: usize) -> Option<Vec<u8>> {
        let fits = |clip: &Clip| {
            let bytes = clip.write();
            (bytes.len() <= max_bytes && clip.plays_out(sim)).then_some(bytes)
        };
        for lead in LEADS {
            if let Some(bytes) = fits(&self.with_lead(lead, sim)) {
                return Some(bytes);
            }
        }
        let mut clip = self.with_lead(LEADS[LEADS.len() - 1], sim);
        for id in self.bystanders(sim) {
            let smaller = clip.without(id, sim);
            if !smaller.plays_out(sim) {
                continue;
            }
            clip = smaller;
            if let Some(bytes) = fits(&clip) {
                return Some(bytes);
            }
        }
        fits(&clip.with_lead(SHORTEST_LEAD, sim))
    }

    pub fn ticks(&self) -> usize {
        self.inputs.len() / self.start.players.len().max(1)
    }

    pub(crate) fn blank() -> Self {
        Self {
            start: SimState {
                seed: 0,
                tick: 0,
                resets: 0,
                items: Vec::new(),
                projectiles: Vec::new(),
                players: Vec::new(),
                inputs: Vec::new(),
                game: Match::new(Recipe::preset(Mode::Practice), 0),
            },
            inputs: Vec::new(),
            kill: 0,
            attacker: 0,
            victim: 0,
            weapon: 0,
            feat: Feat::Plain,
        }
    }

    fn plays_out(&self, sim: &Sim) -> bool {
        let mut playback = Playback::new(self.clone(), sim);
        let mut happened = false;
        while playback.step() {
            if !playback.sim.is_finite() {
                return false;
            }
            happened |= playback.next == self.kill + 1
                && playback.sim.last_events().iter().any(|event| {
                    matches!(*event, SimEvent::Damage { attacker_id, target_id, killed: true, .. }
                        if attacker_id == self.attacker && target_id == self.victim)
                });
        }
        happened
    }

    fn with_lead(&self, lead: usize, sim: &Sim) -> Self {
        let skipped = self.kill.saturating_sub(lead);
        let mut playback = Playback::new(self.clone(), sim);
        for _ in 0..skipped {
            playback.step();
        }
        Self {
            start: playback.sim.state().clone(),
            inputs: self.inputs[skipped * self.start.players.len()..].to_vec(),
            kill: self.kill - skipped,
            ..self.clone()
        }
    }

    fn without(&self, id: u64, sim: &Sim) -> Self {
        let count = self.start.players.len();
        let Some(gone) = self.start.players.iter().position(|p| p.id == id) else {
            return self.clone();
        };
        let mut sim = sim.clone();
        sim.restore(&self.start);
        sim.leave(PlayerId(id));
        let stays = |(at, input): (usize, &PlayerInput)| (at % count != gone).then_some(*input);
        Self {
            start: sim.state().clone(),
            inputs: self.inputs.iter().enumerate().filter_map(stays).collect(),
            ..self.clone()
        }
    }

    fn bystanders(&self, sim: &Sim) -> Vec<u64> {
        let mut playback = Playback::new(self.clone(), sim);
        let mut nearest: Vec<(f32, u64)> = Vec::new();
        nearest.extend(
            self.start
                .players
                .iter()
                .map(|player| (f32::MAX, player.id)),
        );
        while playback.step() {
            let players = &playback.sim.state().players;
            let Some(victim) = players.iter().find(|player| player.id == self.victim) else {
                break;
            };
            for (near, player) in nearest.iter_mut().zip(players) {
                near.0 = near.0.min((player.x - victim.x).hypot(player.y - victim.y));
            }
        }
        nearest.retain(|&(_, id)| id != self.attacker && id != self.victim);
        nearest.sort_unstable_by(|a, b| b.0.total_cmp(&a.0));
        nearest.into_iter().map(|(_, id)| id).collect()
    }
}

impl Playback {
    pub fn new(clip: Clip, sim: &Sim) -> Self {
        let mut playback = Self {
            clip,
            sim: sim.clone(),
            next: 0,
        };
        playback.rewind();
        playback
    }

    pub fn clip(&self) -> &Clip {
        &self.clip
    }

    pub fn sim(&self) -> &Sim {
        &self.sim
    }

    pub fn tick(&self) -> usize {
        self.next
    }

    pub fn rewind(&mut self) {
        self.sim.restore(&self.clip.start);
        self.next = 0;
    }

    pub fn step(&mut self) -> bool {
        let count = self.clip.start.players.len();
        let turn = self.next * count..(self.next + 1) * count;
        let Some(inputs) = self.clip.inputs.get(turn).filter(|turn| !turn.is_empty()) else {
            return false;
        };
        self.sim.drive_all(inputs);
        self.sim.advance();
        self.next += 1;
        true
    }

    pub fn take_events(&mut self) -> impl Iterator<Item = SimEvent> {
        self.sim.take_events().into_iter()
    }
}
