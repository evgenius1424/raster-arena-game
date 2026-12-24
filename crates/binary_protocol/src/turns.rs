use crate::constants::{MSG_INPUTS, MSG_TURNS};
use crate::types::{
    aim_from_steps, aim_to_steps, Command, DecodeError, InputPacket, PlayerInput, Turn, TurnPacket,
};

const KEY_UP: u8 = 1;
const KEY_DOWN: u8 = 2;
const KEY_LEFT: u8 = 4;
const KEY_RIGHT: u8 = 8;
const FIRE: u8 = 16;
const FACING_LEFT: u8 = 32;
const AIM_MOVED: u8 = 64;
const WEAPON_CHOICE: u8 = 128;
const NO_SWITCH: u8 = 0x0f;
const HAS_COMMANDS: u8 = 128;
const HAS_CHECKSUM: u8 = 64;
const PLAYER_COUNT: u8 = 63;
const CONSUMED_AT: usize = 5;

pub fn encode_inputs<'a>(
    ack: u32,
    first_seq: u32,
    inputs: impl IntoIterator<Item = &'a PlayerInput>,
) -> Vec<u8> {
    let mut out = vec![MSG_INPUTS];
    out.extend_from_slice(&ack.to_le_bytes());
    out.extend_from_slice(&first_seq.to_le_bytes());
    let mut aim = None;
    for input in inputs {
        write_input(&mut out, input, &mut aim);
    }
    out
}

pub fn encode_turns<'a>(
    first_tick: u32,
    turns: impl IntoIterator<Item = (&'a Turn, u32)>,
    size_limit: usize,
) -> (Vec<u8>, u32) {
    let mut out = vec![MSG_TURNS];
    out.extend_from_slice(&first_tick.to_le_bytes());
    out.extend_from_slice(&[0; 4]);
    let header = out.len();
    let mut aims = Vec::new();
    let mut count = 0;
    for (turn, consumed) in turns {
        let start = out.len();
        write_turn(&mut out, turn, &mut aims);
        if out.len() > size_limit && start > header {
            out.truncate(start);
            break;
        }
        out[CONSUMED_AT..header].copy_from_slice(&consumed.to_le_bytes());
        count += 1;
    }
    (out, count)
}

pub fn decode_inputs(bytes: &[u8]) -> Result<InputPacket, DecodeError> {
    let mut reader = Reader::new(bytes);
    reader.expect(MSG_INPUTS)?;
    let ack = reader.u32()?;
    let first_seq = reader.u32()?;
    let mut inputs = Vec::new();
    let mut aim = None;
    while !reader.is_empty() {
        inputs.push(read_input(&mut reader, &mut aim)?);
    }
    Ok(InputPacket {
        ack,
        first_seq,
        inputs,
    })
}

pub fn decode_turns(bytes: &[u8]) -> Result<TurnPacket, DecodeError> {
    let mut reader = Reader::new(bytes);
    reader.expect(MSG_TURNS)?;
    let first_tick = reader.u32()?;
    let consumed = reader.u32()?;
    let mut turns = Vec::new();
    let mut aims = Vec::new();
    while !reader.is_empty() {
        turns.push(read_turn(&mut reader, &mut aims)?);
    }
    Ok(TurnPacket {
        first_tick,
        consumed,
        turns,
    })
}

fn write_turn(out: &mut Vec<u8>, turn: &Turn, aims: &mut Vec<Option<u16>>) {
    let mut header = turn.inputs.len() as u8 & PLAYER_COUNT;
    if !turn.commands.is_empty() {
        header |= HAS_COMMANDS;
        aims.clear();
    }
    if turn.checksum.is_some() {
        header |= HAS_CHECKSUM;
    }
    out.push(header);
    if !turn.commands.is_empty() {
        out.extend(postcard::to_allocvec(&turn.commands).unwrap_or_default());
    }
    if let Some(checksum) = turn.checksum {
        out.extend_from_slice(&checksum.to_le_bytes());
    }
    aims.resize(turn.inputs.len(), None);
    for (input, aim) in turn.inputs.iter().zip(aims) {
        write_input(out, input, aim);
    }
}

fn read_turn(reader: &mut Reader<'_>, aims: &mut Vec<Option<u16>>) -> Result<Turn, DecodeError> {
    let header = reader.u8()?;
    let mut commands = Vec::new();
    if header & HAS_COMMANDS != 0 {
        commands = reader.commands()?;
        aims.clear();
    }
    let checksum = if header & HAS_CHECKSUM != 0 {
        Some(reader.u32()?)
    } else {
        None
    };
    aims.resize((header & PLAYER_COUNT) as usize, None);
    let inputs = aims
        .iter_mut()
        .map(|aim| read_input(reader, aim))
        .collect::<Result<_, _>>()?;
    Ok(Turn {
        commands,
        inputs,
        checksum,
    })
}

fn write_input(out: &mut Vec<u8>, input: &PlayerInput, last_aim: &mut Option<u16>) {
    let aim = aim_to_steps(input.aim_angle);
    let aim_moved = *last_aim != Some(aim);
    let choice = input.chooses();
    let flags = [
        (input.key_up, KEY_UP),
        (input.key_down, KEY_DOWN),
        (input.key_left, KEY_LEFT),
        (input.key_right, KEY_RIGHT),
        (input.mouse_down, FIRE),
        (input.facing_left, FACING_LEFT),
        (aim_moved, AIM_MOVED),
        (choice, WEAPON_CHOICE),
    ];
    out.push(
        flags
            .iter()
            .filter(|(on, _)| *on)
            .fold(0, |bits, (_, bit)| bits | bit),
    );
    if aim_moved {
        out.extend_from_slice(&aim.to_le_bytes());
        *last_aim = Some(aim);
    }
    if choice {
        let switch = input.weapon_switch.unwrap_or(NO_SWITCH).min(NO_SWITCH);
        out.push(switch | ((input.weapon_scroll.signum() + 1) as u8) << 4);
    }
}

fn read_input(
    reader: &mut Reader<'_>,
    last_aim: &mut Option<u16>,
) -> Result<PlayerInput, DecodeError> {
    let flags = reader.u8()?;
    if flags & AIM_MOVED != 0 {
        *last_aim = Some(reader.u16()?);
    }
    let mut input = PlayerInput {
        key_up: flags & KEY_UP != 0,
        key_down: flags & KEY_DOWN != 0,
        key_left: flags & KEY_LEFT != 0,
        key_right: flags & KEY_RIGHT != 0,
        mouse_down: flags & FIRE != 0,
        facing_left: flags & FACING_LEFT != 0,
        aim_angle: aim_from_steps(last_aim.unwrap_or(0)),
        ..PlayerInput::default()
    };
    if flags & WEAPON_CHOICE != 0 {
        let choice = reader.u8()?;
        input.weapon_switch = Some(choice & NO_SWITCH).filter(|weapon| *weapon != NO_SWITCH);
        input.weapon_scroll = ((choice >> 4 & 3) as i8 - 1).min(1);
    }
    Ok(input)
}

struct Reader<'a> {
    rest: &'a [u8],
}

impl<'a> Reader<'a> {
    fn new(bytes: &'a [u8]) -> Self {
        Self { rest: bytes }
    }

    fn is_empty(&self) -> bool {
        self.rest.is_empty()
    }

    fn expect(&mut self, kind: u8) -> Result<(), DecodeError> {
        match self.u8()? {
            found if found == kind => Ok(()),
            found => Err(DecodeError::UnknownType(found)),
        }
    }

    fn take<const N: usize>(&mut self) -> Result<[u8; N], DecodeError> {
        let (head, rest) = self
            .rest
            .split_first_chunk()
            .ok_or(DecodeError::OutOfBounds)?;
        self.rest = rest;
        Ok(*head)
    }

    fn u8(&mut self) -> Result<u8, DecodeError> {
        self.take::<1>().map(|[byte]| byte)
    }

    fn u16(&mut self) -> Result<u16, DecodeError> {
        self.take().map(u16::from_le_bytes)
    }

    fn u32(&mut self) -> Result<u32, DecodeError> {
        self.take().map(u32::from_le_bytes)
    }

    fn commands(&mut self) -> Result<Vec<Command>, DecodeError> {
        let (commands, rest) =
            postcard::take_from_bytes(self.rest).map_err(|_| DecodeError::OutOfBounds)?;
        self.rest = rest;
        Ok(commands)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_aim_step_survives_the_wire() {
        for steps in 0..=u16::MAX {
            assert_eq!(aim_to_steps(aim_from_steps(steps)), steps);
        }
        assert_eq!(aim_to_steps(f32::NAN), 0);
    }

    #[test]
    fn inputs_arrive_as_sent() {
        let sent = [
            PlayerInput {
                key_left: true,
                aim_angle: 3.0,
                weapon_switch: Some(8),
                ..Default::default()
            },
            PlayerInput {
                mouse_down: true,
                facing_left: true,
                aim_angle: 3.0,
                weapon_scroll: -1,
                ..Default::default()
            },
        ]
        .map(PlayerInput::as_sent);
        let packet = decode_inputs(&encode_inputs(7, 90, &sent)).unwrap();
        assert_eq!((packet.ack, packet.first_seq), (7, 90));
        assert_eq!(packet.inputs, sent);
    }

    #[test]
    fn turns_arrive_in_order_and_stop_at_the_size_limit() {
        let turn = |tick: u32| Turn {
            commands: if tick == 2 {
                vec![Command::Join {
                    id: 9,
                    username: "語".to_string(),
                }]
            } else {
                Vec::new()
            },
            inputs: vec![
                PlayerInput {
                    aim_angle: 0.5,
                    ..Default::default()
                }
                .as_sent();
                if tick < 2 { 1 } else { 2 }
            ],
            checksum: (tick == 3).then_some(77),
        };
        let turns: Vec<Turn> = (0..5).map(turn).collect();
        let numbered = || turns.iter().zip(100..);
        let (bytes, count) = encode_turns(40, numbered(), 1000);
        assert_eq!(count, 5);
        let all = decode_turns(&bytes).unwrap();
        assert_eq!((all.first_tick, all.consumed), (40, 104));
        assert_eq!(all.turns, turns);
        let (bytes, count) = encode_turns(40, numbered(), 16);
        assert_eq!(count, 2);
        let some = decode_turns(&bytes).unwrap();
        assert_eq!(some.turns, turns[..2]);
        assert_eq!(some.consumed, 101);
    }

    #[test]
    fn cut_packets_are_refused() {
        let turn = Turn {
            commands: vec![Command::Leave { id: 300 }],
            inputs: vec![PlayerInput::default()],
            checksum: Some(1),
        };
        let (bytes, _) = encode_turns(1, [(&turn, 1)], 1000);
        for len in (0..9).chain(10..bytes.len()) {
            assert!(decode_turns(&bytes[..len]).is_err(), "{len}");
        }
    }
}
