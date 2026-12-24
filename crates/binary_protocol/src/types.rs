use std::string::FromUtf8Error;

use serde::{Deserialize, Serialize};

const AIM_STEPS: f32 = 65536.0;

#[derive(Debug, Clone)]
pub enum ClientMsg {
    Hello {
        username: String,
        look: Option<u8>,
        color: Option<u8>,
    },
    JoinRoom {
        room_id: Option<String>,
        map: Option<String>,
        version: u8,
    },
    Inputs(InputPacket),
    Ping {
        client_time_ms: u64,
    },
    MatchCmd(MatchCmd),
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum MatchCmd {
    Ready(bool),
    Recipe {
        mode: String,
        time_limit_s: u32,
        frag_limit: u32,
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum Command {
    Join {
        id: u64,
        username: String,
    },
    Leave {
        id: u64,
    },
    Dress {
        id: u64,
        username: String,
        look: Option<u8>,
        color: Option<u8>,
    },
    Match {
        id: u64,
        cmd: MatchCmd,
    },
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct PlayerInput {
    pub key_up: bool,
    pub key_down: bool,
    pub key_left: bool,
    pub key_right: bool,
    pub mouse_down: bool,
    pub facing_left: bool,
    pub weapon_switch: Option<u8>,
    pub weapon_scroll: i8,
    pub aim_angle: f32,
}

#[derive(Debug, Clone, Default, PartialEq)]
pub struct InputPacket {
    pub ack: u32,
    pub first_seq: u32,
    pub inputs: Vec<PlayerInput>,
}

#[derive(Debug, Clone, Default, PartialEq)]
pub struct Turn {
    pub commands: Vec<Command>,
    pub inputs: Vec<PlayerInput>,
    pub checksum: Option<u32>,
}

#[derive(Debug, Clone, Default, PartialEq)]
pub struct TurnPacket {
    pub first_tick: u32,
    pub consumed: u32,
    pub turns: Vec<Turn>,
}

#[derive(Debug)]
pub enum DecodeError {
    Empty,
    UnknownType(u8),
    OutOfBounds,
    InvalidUtf8,
}

impl PlayerInput {
    pub fn as_sent(self) -> Self {
        Self {
            aim_angle: aim_from_steps(aim_to_steps(self.aim_angle)),
            weapon_switch: self.weapon_switch.filter(|weapon| *weapon < 0x0f),
            weapon_scroll: self.weapon_scroll.signum(),
            ..self
        }
    }

    pub fn chooses(self) -> bool {
        self.weapon_switch.is_some() || self.weapon_scroll != 0
    }

    pub fn held(self) -> Self {
        Self {
            weapon_switch: None,
            weapon_scroll: 0,
            ..self
        }
    }

    pub fn released(self) -> Self {
        Self {
            aim_angle: self.aim_angle,
            facing_left: self.facing_left,
            ..Self::default()
        }
    }
}

impl From<FromUtf8Error> for DecodeError {
    fn from(_: FromUtf8Error) -> Self {
        Self::InvalidUtf8
    }
}

impl std::fmt::Display for DecodeError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            DecodeError::Empty => write!(f, "empty buffer"),
            DecodeError::UnknownType(t) => write!(f, "unknown message type: {:#x}", t),
            DecodeError::OutOfBounds => write!(f, "buffer too short"),
            DecodeError::InvalidUtf8 => write!(f, "invalid UTF-8"),
        }
    }
}

impl std::error::Error for DecodeError {}

pub(crate) fn aim_to_steps(aim: f32) -> u16 {
    if !aim.is_finite() {
        return 0;
    }
    (aim / std::f32::consts::TAU * AIM_STEPS)
        .round()
        .rem_euclid(AIM_STEPS) as u16
}

pub(crate) fn aim_from_steps(steps: u16) -> f32 {
    steps as i16 as f32 / AIM_STEPS * std::f32::consts::TAU
}
