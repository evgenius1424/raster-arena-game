use serde::{Deserialize, Serialize};

const MINUTE_MS: u64 = 60_000;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Mode {
    Practice,
    Ffa,
    Duel,
    Team,
    Rail,
    Arena,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Loadout {
    Default,
    Rail,
    Full,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Rules {
    pub loadout: Loadout,
    pub instakill: bool,
    pub pickups: bool,
    pub friendly_fire: bool,
    pub rounds: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Recipe {
    pub mode: Mode,
    pub time_limit_ms: u64,
    pub frag_limit: u32,
    pub warmup_ms: u64,
    pub countdown_ms: u64,
    pub end_ms: u64,
    pub overtime_cap_ms: u64,
    pub round_ms: u64,
}

impl Mode {
    pub const ALL: [Mode; 6] = [
        Mode::Practice,
        Mode::Ffa,
        Mode::Duel,
        Mode::Team,
        Mode::Rail,
        Mode::Arena,
    ];

    pub fn id(self) -> &'static str {
        match self {
            Mode::Practice => "practice",
            Mode::Ffa => "ffa",
            Mode::Duel => "duel",
            Mode::Team => "team",
            Mode::Rail => "rail",
            Mode::Arena => "arena",
        }
    }

    pub fn parse(id: &str) -> Option<Mode> {
        Mode::ALL.into_iter().find(|mode| mode.id() == id)
    }

    pub fn teams(self) -> bool {
        matches!(self, Mode::Team)
    }

    pub fn rules(self) -> Rules {
        Rules {
            loadout: match self {
                Mode::Rail => Loadout::Rail,
                Mode::Arena => Loadout::Full,
                _ => Loadout::Default,
            },
            instakill: self == Mode::Rail,
            pickups: !matches!(self, Mode::Rail | Mode::Arena),
            friendly_fire: false,
            rounds: self == Mode::Arena,
        }
    }

    pub fn min_players(self) -> usize {
        match self {
            Mode::Practice => 1,
            _ => 2,
        }
    }
}

impl Loadout {
    pub fn id(self) -> &'static str {
        match self {
            Loadout::Default => "default",
            Loadout::Rail => "rail",
            Loadout::Full => "full",
        }
    }
}

pub const ROUND_MS: u64 = 90_000;
pub const DRAIN_HP_PER_S: i32 = 10;

impl Recipe {
    pub fn preset(mode: Mode) -> Self {
        let (time_limit_ms, frag_limit) = match mode {
            Mode::Practice => (0, 0),
            Mode::Ffa => (8 * MINUTE_MS, 25),
            Mode::Duel => (10 * MINUTE_MS, 0),
            Mode::Team => (10 * MINUTE_MS, 50),
            Mode::Rail => (5 * MINUTE_MS, 30),
            Mode::Arena => (0, 5),
        };
        Self {
            mode,
            time_limit_ms,
            frag_limit,
            warmup_ms: 20_000,
            countdown_ms: 3_000,
            end_ms: 15_000,
            overtime_cap_ms: 2 * MINUTE_MS,
            round_ms: if mode == Mode::Arena { ROUND_MS } else { 0 },
        }
    }

    pub fn with_limits(mut self, time_limit_s: u32, frag_limit: u32) -> Self {
        self.time_limit_ms = time_limit_s as u64 * 1000;
        if frag_limit > 0 || !self.mode.rules().rounds {
            self.frag_limit = frag_limit;
        }
        self
    }

    pub fn parse(mode: &str, time_limit_s: u32, frag_limit: u32) -> Self {
        let preset = Recipe::preset(Mode::parse(mode).unwrap_or(Mode::Ffa));
        if time_limit_s == 0 && frag_limit == 0 {
            return preset;
        }
        preset.with_limits(time_limit_s, frag_limit)
    }
}
