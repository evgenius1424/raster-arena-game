mod json;
mod recipe;

use serde::{Deserialize, Serialize};

pub use recipe::{Loadout, Mode, Recipe, Rules, DRAIN_HP_PER_S};

const LOOK_LIMIT: u8 = 8;
const COLOR_COUNT: u8 = 6;
const CLOCK_LIMIT_MS: u64 = 1 << 45;
const SCORE_LIMIT: u32 = 1 << 24;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Phase {
    Warmup,
    Countdown,
    Live,
    Overtime,
    Ended,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Winner {
    Player(u64),
    Team(u8),
    Draw,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Outfit {
    pub look: Option<u8>,
    pub color: Option<u8>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Entry {
    pub id: u64,
    pub name: String,
    pub team: u8,
    pub frags: i32,
    pub deaths: u32,
    pub rounds: u32,
    pub ready: bool,
    pub shots: u32,
    pub hits: u32,
    pub outfit: Outfit,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct Match {
    recipe: Recipe,
    phase: Phase,
    phase_started_ms: u64,
    now_ms: u64,
    warmup_since_ms: Option<u64>,
    entries: Vec<Entry>,
    winner: Option<Winner>,
    version: u64,
    reset_pending: bool,
    round: u32,
    team_scores: [i32; 3],
    eliminated: Vec<u64>,
    check_pending: bool,
}

impl Outfit {
    pub fn new(look: Option<u8>, color: Option<u8>) -> Self {
        Self {
            look: look.filter(|v| *v < LOOK_LIMIT),
            color: color.filter(|v| *v < COLOR_COUNT),
        }
    }
}

impl Phase {
    pub fn id(self) -> &'static str {
        match self {
            Phase::Warmup => "warmup",
            Phase::Countdown => "countdown",
            Phase::Live => "live",
            Phase::Overtime => "overtime",
            Phase::Ended => "ended",
        }
    }
}

impl Match {
    pub fn new(recipe: Recipe, now_ms: u64) -> Self {
        let mut game = Self {
            recipe,
            phase: Phase::Warmup,
            phase_started_ms: now_ms,
            now_ms,
            warmup_since_ms: None,
            entries: Vec::new(),
            winner: None,
            version: 1,
            reset_pending: false,
            round: 0,
            team_scores: [0; 3],
            eliminated: Vec::new(),
            check_pending: false,
        };
        game.restart(now_ms);
        game
    }

    pub fn recipe(&self) -> Recipe {
        self.recipe
    }

    pub fn phase(&self) -> Phase {
        self.phase
    }

    pub fn version(&self) -> u64 {
        self.version
    }

    pub fn entries(&self) -> &[Entry] {
        &self.entries
    }

    pub fn winner(&self) -> Option<Winner> {
        self.winner
    }

    pub fn rules(&self) -> Rules {
        self.recipe.mode.rules()
    }

    pub fn round(&self) -> u32 {
        self.round
    }

    pub fn eliminated(&self) -> &[u64] {
        &self.eliminated
    }

    pub fn team_of(&self, id: u64) -> u8 {
        self.entry(id).map_or(0, |entry| entry.team)
    }

    pub fn can_respawn(&self, id: u64) -> bool {
        !(self.rules().rounds && self.scoring() && self.eliminated.contains(&id))
    }

    pub fn frozen(&self) -> bool {
        matches!(self.phase, Phase::Countdown | Phase::Ended)
    }

    pub fn draining(&self) -> bool {
        self.phase == Phase::Live
            && self.rules().rounds
            && self.recipe.round_ms > 0
            && self.elapsed_ms() >= self.recipe.round_ms
    }

    pub fn is_sound(&self) -> bool {
        let recipe = &self.recipe;
        let times = [
            self.phase_started_ms,
            self.now_ms,
            self.warmup_since_ms.unwrap_or(0),
            recipe.time_limit_ms,
            recipe.warmup_ms,
            recipe.countdown_ms,
            recipe.end_ms,
            recipe.overtime_cap_ms,
            recipe.round_ms,
        ];
        let is_score = |score: i32| score.unsigned_abs() < SCORE_LIMIT;
        times.iter().all(|&ms| ms < CLOCK_LIMIT_MS)
            && self.version < CLOCK_LIMIT_MS
            && self.round < SCORE_LIMIT
            && self.team_scores.into_iter().all(is_score)
            && self.entries.iter().all(|entry| {
                (entry.team as usize) < self.team_scores.len()
                    && is_score(entry.frags)
                    && [entry.deaths, entry.rounds, entry.shots, entry.hits]
                        .iter()
                        .all(|&count| count < SCORE_LIMIT)
            })
    }

    pub fn scoring(&self) -> bool {
        matches!(self.phase, Phase::Live | Phase::Overtime)
    }

    pub fn remaining_ms(&self) -> Option<u64> {
        let length = match self.phase {
            Phase::Warmup => self
                .warmup_since_ms
                .map(|since| self.recipe.warmup_ms + since.saturating_sub(self.phase_started_ms))?,
            Phase::Countdown => self.recipe.countdown_ms,
            Phase::Live if self.rules().rounds && self.recipe.round_ms > 0 => {
                if self.draining() {
                    return Some(0);
                }
                self.recipe.round_ms
            }
            Phase::Live if self.recipe.time_limit_ms > 0 => self.recipe.time_limit_ms,
            Phase::Overtime => self.recipe.overtime_cap_ms,
            Phase::Ended => self.recipe.end_ms,
            Phase::Live => return None,
        };
        Some(length.saturating_sub(self.elapsed_ms()))
    }

    pub fn set_recipe(&mut self, recipe: Recipe, now_ms: u64) {
        self.recipe = recipe;
        self.reassign_teams();
        self.restart(now_ms);
    }

    pub fn restart(&mut self, now_ms: u64) {
        self.now_ms = now_ms;
        self.winner = None;
        self.round = 0;
        self.eliminated.clear();
        self.check_pending = false;
        self.warmup_since_ms = None;
        self.zero_scores();
        self.clear_ready();
        let phase = if self.is_practice() {
            Phase::Live
        } else {
            Phase::Warmup
        };
        self.enter(phase);
        self.reset_pending = true;
    }

    pub fn add_player(&mut self, id: u64, name: &str) {
        if self.entry_mut(id).is_some() {
            self.rename_player(id, name);
        } else {
            let team = self.next_team();
            self.entries.push(Entry {
                id,
                name: name.to_string(),
                team,
                frags: 0,
                deaths: 0,
                rounds: 0,
                ready: false,
                shots: 0,
                hits: 0,
                outfit: Outfit::default(),
            });
            if self.rules().rounds && self.scoring() {
                self.eliminated.push(id);
            }
        }
        self.touch();
    }

    pub fn rename_player(&mut self, id: u64, name: &str) {
        if let Some(entry) = self.entry_mut(id) {
            if entry.name != name {
                entry.name = name.to_string();
                self.touch();
            }
        }
    }

    pub fn set_outfit(&mut self, id: u64, outfit: Outfit) {
        if let Some(entry) = self.entry_mut(id) {
            if entry.outfit != outfit {
                entry.outfit = outfit;
                self.touch();
            }
        }
    }

    pub fn remove_player(&mut self, id: u64) {
        let before = self.entries.len();
        self.entries.retain(|entry| entry.id != id);
        self.eliminated.retain(|other| *other != id);
        if self.entries.len() != before {
            self.touch();
            self.check_pending |= self.scoring();
        }
    }

    pub fn set_ready(&mut self, id: u64, ready: bool) {
        if !matches!(self.phase, Phase::Warmup | Phase::Ended) {
            return;
        }
        if let Some(entry) = self.entry_mut(id) {
            if entry.ready != ready {
                entry.ready = ready;
                self.touch();
            }
        }
    }

    pub fn record_shot(&mut self, id: u64) {
        if !self.scoring() {
            return;
        }
        if let Some(entry) = self.entry_mut(id) {
            entry.shots += 1;
        }
    }

    pub fn record_hit(&mut self, id: u64) {
        if !self.scoring() {
            return;
        }
        if let Some(entry) = self.entry_mut(id) {
            entry.hits = (entry.hits + 1).min(entry.shots);
        }
    }

    pub fn record_kill(&mut self, victim: u64, attacker: Option<u64>) -> bool {
        if !self.scoring() {
            return false;
        }
        let victim_team = self.entry(victim).map(|entry| entry.team);
        if let Some(entry) = self.entry_mut(victim) {
            entry.deaths += 1;
        }
        let payer = attacker.unwrap_or(victim);
        let teams = self.recipe.mode.teams();
        if let Some(entry) = self.entry_mut(payer) {
            let friendly = teams && Some(entry.team) == victim_team;
            let points = if payer == victim || friendly { -1 } else { 1 };
            entry.frags += points;
            let team = entry.team;
            self.team_scores[team as usize] += points;
        }
        if self.rules().rounds && !self.eliminated.contains(&victim) {
            self.eliminated.push(victim);
        }
        self.touch();
        if self.rules().rounds {
            self.check_pending = true;
        } else {
            self.check_score_end();
        }
        true
    }

    pub fn step(&mut self, now_ms: u64) {
        self.now_ms = now_ms;
        let enough = self.has_opponents();
        if std::mem::take(&mut self.check_pending) && self.scoring() {
            if self.rules().rounds {
                self.check_round_end();
            } else if self.phase == Phase::Overtime && enough {
                self.check_score_end();
            }
        }
        match self.phase {
            Phase::Warmup => self.step_warmup(enough),
            Phase::Countdown => {
                if !enough {
                    self.restart(now_ms);
                } else if self.elapsed_ms() >= self.recipe.countdown_ms {
                    if self.round == 0 {
                        self.zero_scores();
                    }
                    self.clear_ready();
                    self.eliminated.clear();
                    self.round += 1;
                    self.reset_pending = true;
                    self.enter(Phase::Live);
                }
            }
            Phase::Live => {
                if self.is_practice() {
                    return;
                }
                if !enough {
                    self.restart(now_ms);
                } else if self.recipe.time_limit_ms > 0
                    && !self.rules().rounds
                    && self.elapsed_ms() >= self.recipe.time_limit_ms
                {
                    match self.leader() {
                        Winner::Draw => self.enter(Phase::Overtime),
                        winner => self.finish(winner),
                    }
                }
            }
            Phase::Overtime => {
                if !enough {
                    self.restart(now_ms);
                } else if self.elapsed_ms() >= self.recipe.overtime_cap_ms {
                    self.finish(self.leader());
                }
            }
            Phase::Ended => {
                let rematch = enough && self.entries.iter().all(|entry| entry.ready);
                if rematch {
                    self.restart(now_ms);
                    self.enter(Phase::Countdown);
                } else if self.elapsed_ms() >= self.recipe.end_ms {
                    self.restart(now_ms);
                }
            }
        }
    }

    pub fn take_reset(&mut self) -> bool {
        std::mem::take(&mut self.reset_pending)
    }

    pub fn team_score(&self, team: u8) -> i32 {
        self.team_scores.get(team as usize).copied().unwrap_or(0)
    }

    pub fn score_of(&self, entry: &Entry) -> i32 {
        if self.rules().rounds {
            entry.rounds as i32
        } else {
            entry.frags
        }
    }

    pub fn leader(&self) -> Winner {
        if self.recipe.mode.teams() {
            let (red, blue) = (self.team_score(1), self.team_score(2));
            return match red.cmp(&blue) {
                std::cmp::Ordering::Greater => Winner::Team(1),
                std::cmp::Ordering::Less => Winner::Team(2),
                std::cmp::Ordering::Equal => Winner::Draw,
            };
        }
        let mut best: Option<&Entry> = None;
        let mut tied = false;
        for entry in &self.entries {
            match best {
                Some(top) if self.score_of(entry) == self.score_of(top) => tied = true,
                Some(top) if self.score_of(entry) < self.score_of(top) => {}
                _ => {
                    best = Some(entry);
                    tied = false;
                }
            }
        }
        match best {
            Some(top) if !tied => Winner::Player(top.id),
            _ => Winner::Draw,
        }
    }

    pub fn to_json(&self) -> String {
        json::encode(self)
    }

    fn step_warmup(&mut self, enough: bool) {
        if !enough {
            if self.warmup_since_ms.take().is_some() {
                self.touch();
            }
            if self.entries.len() >= self.recipe.mode.min_players() {
                self.reassign_teams();
                self.touch();
            }
            return;
        }
        let since = match self.warmup_since_ms {
            Some(since) => since,
            None => {
                self.warmup_since_ms = Some(self.now_ms);
                self.touch();
                self.now_ms
            }
        };
        let all_ready = self.entries.iter().all(|entry| entry.ready);
        if all_ready || self.now_ms.saturating_sub(since) >= self.recipe.warmup_ms {
            self.enter(Phase::Countdown);
        }
    }

    fn check_score_end(&mut self) {
        let leader = self.leader();
        if self.phase == Phase::Overtime && leader != Winner::Draw {
            self.finish(leader);
            return;
        }
        let limit = self.recipe.frag_limit as i32;
        if limit <= 0 || self.is_practice() {
            return;
        }
        let top = if self.recipe.mode.teams() {
            self.team_score(1).max(self.team_score(2))
        } else {
            self.entries
                .iter()
                .map(|entry| self.score_of(entry))
                .max()
                .unwrap_or(0)
        };
        if top >= limit {
            self.finish(leader);
        }
    }

    fn check_round_end(&mut self) {
        let eliminated = &self.eliminated;
        let mut alive = self
            .entries
            .iter_mut()
            .filter(|entry| !eliminated.contains(&entry.id));
        match (alive.next(), alive.next()) {
            (Some(_), Some(_)) => return,
            (Some(last), None) => last.rounds += 1,
            _ => {}
        }
        let before = self.phase;
        self.check_score_end();
        if self.phase == before {
            self.enter(Phase::Countdown);
        }
    }

    fn finish(&mut self, winner: Winner) {
        self.winner = Some(winner);
        self.enter(Phase::Ended);
    }

    fn enter(&mut self, phase: Phase) {
        self.phase = phase;
        self.phase_started_ms = self.now_ms;
        if phase != Phase::Warmup {
            self.warmup_since_ms = None;
        }
        self.touch();
    }

    fn elapsed_ms(&self) -> u64 {
        self.now_ms.saturating_sub(self.phase_started_ms)
    }

    fn has_opponents(&self) -> bool {
        if self.entries.len() < self.recipe.mode.min_players() {
            return false;
        }
        !self.recipe.mode.teams()
            || (self.entries.iter().any(|entry| entry.team == 1)
                && self.entries.iter().any(|entry| entry.team == 2))
    }

    fn is_practice(&self) -> bool {
        self.recipe.mode == Mode::Practice
    }

    fn zero_scores(&mut self) {
        for entry in &mut self.entries {
            entry.frags = 0;
            entry.deaths = 0;
            entry.rounds = 0;
            entry.shots = 0;
            entry.hits = 0;
        }
        self.team_scores = [0; 3];
    }

    fn clear_ready(&mut self) {
        for entry in &mut self.entries {
            entry.ready = false;
        }
    }

    fn next_team(&self) -> u8 {
        if !self.recipe.mode.teams() {
            return 0;
        }
        let red = self.entries.iter().filter(|entry| entry.team == 1).count();
        let blue = self.entries.iter().filter(|entry| entry.team == 2).count();
        if red <= blue {
            1
        } else {
            2
        }
    }

    fn reassign_teams(&mut self) {
        let teams = self.recipe.mode.teams();
        for (index, entry) in self.entries.iter_mut().enumerate() {
            entry.team = if teams { 1 + (index % 2) as u8 } else { 0 };
        }
    }

    fn entry(&self, id: u64) -> Option<&Entry> {
        self.entries.iter().find(|entry| entry.id == id)
    }

    fn entry_mut(&mut self, id: u64) -> Option<&mut Entry> {
        self.entries.iter_mut().find(|entry| entry.id == id)
    }

    fn touch(&mut self) {
        self.version = self.version.wrapping_add(1);
    }
}

#[cfg(test)]
mod model;
#[cfg(test)]
mod tests;
