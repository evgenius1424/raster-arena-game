use game_sim::PlayerInput;

use crate::range::Coder;

pub const AIM_STEPS: i32 = 4096;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Frame {
    pub flags: u8,
    pub aim: i16,
    pub weapon: u8,
}

#[derive(Clone, Copy, Default)]
pub struct History {
    pub last: Frame,
    pub turn: i16,
}

impl Frame {
    pub fn of(input: &PlayerInput) -> Self {
        let flags = [
            input.key_up,
            input.key_down,
            input.key_left,
            input.key_right,
            input.mouse_down,
            input.facing_left,
        ];
        let weapon = match (input.weapon_switch, input.weapon_scroll) {
            (Some(weapon), _) => 1 + weapon as u8,
            (None, 0) => 0,
            (None, scroll) => 10 + (scroll > 0) as u8,
        };
        Self {
            flags: flags.iter().rev().fold(0, |out, on| out << 1 | *on as u8),
            aim: wrap((input.aim_angle / std::f32::consts::TAU * AIM_STEPS as f32).round() as i32),
            weapon,
        }
    }
}

pub fn code_frame(coder: &mut impl Coder, history: &mut History, frame: Frame) -> Frame {
    let last = history.last;
    let mut out = Frame::default();
    let same = coder.bit(0x01, frame.flags == last.flags);
    out.flags = if same { last.flags } else { 0 };
    if !same {
        for i in 0..6 {
            let was = (last.flags >> i & 1) as u32;
            let bit = coder.bit(0x02 | i << 8 | was << 12, frame.flags >> i & 1 == 1);
            out.flags |= (bit as u8) << i;
        }
    }
    let mirrored = (out.flags ^ last.flags) & 32 != 0;
    let base = if mirrored {
        wrap(AIM_STEPS / 2 - last.aim as i32)
    } else {
        last.aim
    };
    let pace = (history.turn.unsigned_abs() as u32).min(63);
    let pace = 32 - pace.leading_zeros();
    let guess = if mirrored {
        base
    } else {
        wrap(base as i32 + history.turn as i32)
    };
    let error = coder.signed(
        0x03 | pace << 24,
        wrap(frame.aim as i32 - guess as i32) as i32,
    );
    out.aim = wrap(guess as i32 + error);
    if coder.bit(0x04, frame.weapon != 0) {
        out.weapon = coder.raw(frame.weapon as u32, 4) as u8;
    }
    history.turn = wrap(out.aim as i32 - base as i32);
    history.last = out;
    out
}

pub fn wrap(aim: i32) -> i16 {
    ((aim + AIM_STEPS / 2).rem_euclid(AIM_STEPS) - AIM_STEPS / 2) as i16
}
