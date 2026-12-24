use std::collections::VecDeque;

use binary_protocol::{decode_inputs, encode_inputs};
use game_sim::{PlayerInput, Sim, SimState};

const SEGMENT_TICKS: usize = 25;
const SEGMENTS: usize = 16;

#[derive(Default)]
pub struct Tape {
    segments: VecDeque<Segment>,
    resets: u64,
}

struct Segment {
    start: SimState,
    turns: Vec<Vec<PlayerInput>>,
}

pub struct Playback {
    start: SimState,
    turns: Vec<Vec<PlayerInput>>,
    next: usize,
}

impl Tape {
    pub fn record(&mut self, sim: &Sim) {
        let players = sim.player_count();
        let continues = self.resets == sim.resets()
            && self
                .segments
                .back()
                .is_some_and(|segment| segment.turns[0].len() == players);
        if !continues {
            self.segments.clear();
            self.resets = sim.resets();
        }
        let full = self
            .segments
            .back()
            .is_none_or(|segment| segment.turns.len() == SEGMENT_TICKS);
        if full {
            if self.segments.len() == SEGMENTS {
                self.segments.pop_front();
            }
            self.segments.push_back(Segment {
                start: sim.state().clone(),
                turns: Vec::with_capacity(SEGMENT_TICKS),
            });
        }
        let segment = self.segments.back_mut().unwrap();
        segment.turns.push(sim.inputs().to_vec());
    }

    pub fn cut(&self, ticks: usize) -> Vec<u8> {
        let mut covered = 0;
        let mut first = self.segments.len();
        while first > 0 && covered < ticks {
            first -= 1;
            covered += self.segments[first].turns.len();
        }
        let Some(segment) = self.segments.get(first) else {
            return Vec::new();
        };
        let mut out = Vec::new();
        write_chunk(&mut out, &segment.start.to_bytes());
        for player in 0..segment.turns[0].len() {
            let inputs = self
                .segments
                .iter()
                .skip(first)
                .flat_map(|segment| segment.turns.iter().map(|turn| &turn[player]));
            write_chunk(&mut out, &encode_inputs(0, 0, inputs));
        }
        out
    }
}

impl Playback {
    pub fn open(clip: &[u8]) -> Option<Self> {
        let mut chunks = read_chunks(clip)?.into_iter();
        let start = SimState::from_bytes(chunks.next()?)?;
        let players = chunks
            .map(|chunk| decode_inputs(chunk).ok().map(|packet| packet.inputs))
            .collect::<Option<Vec<_>>>()?;
        let ticks = players.iter().map(Vec::len).min()?;
        let turns = (0..ticks)
            .map(|tick| players.iter().map(|inputs| inputs[tick]).collect())
            .collect();
        Some(Self {
            start,
            turns,
            next: 0,
        })
    }

    pub fn rewind(&mut self, sim: &mut Sim) -> bool {
        sim.restore(&self.start);
        self.next = 0;
        true
    }

    pub fn drive(&mut self, sim: &mut Sim) -> bool {
        let Some(turn) = self.turns.get(self.next) else {
            return false;
        };
        sim.drive_all(turn);
        self.next += 1;
        true
    }

    pub fn ticks_left(&self) -> usize {
        self.turns.len() - self.next
    }
}

fn write_chunk(out: &mut Vec<u8>, bytes: &[u8]) {
    out.extend_from_slice(&(bytes.len() as u16).to_le_bytes());
    out.extend_from_slice(bytes);
}

fn read_chunks(mut bytes: &[u8]) -> Option<Vec<&[u8]>> {
    let mut chunks = Vec::new();
    while !bytes.is_empty() {
        let length = u16::from_le_bytes([*bytes.first()?, *bytes.get(1)?]) as usize;
        chunks.push(bytes.get(2..2 + length)?);
        bytes = &bytes[2 + length..];
    }
    Some(chunks)
}

#[cfg(test)]
mod tests {
    use super::*;
    use game_sim::{GameMap, PlayerId, SimConfig};

    #[test]
    fn a_clip_plays_out_exactly_as_it_happened() {
        let text = include_str!("../../../apps/client/public/maps/crucible.txt");
        let sim = || {
            let config = SimConfig {
                room_id: "7".into(),
                max_players: 8,
                tick_rate: 50,
            };
            Sim::new(GameMap::parse(text, "local"), config)
        };
        let mut live = sim();
        for id in 1..4 {
            live.join(PlayerId(id), "x").unwrap();
        }
        let mut tape = Tape::default();
        for tick in 0..700_u64 {
            for id in 1..4 {
                let n = tick * 7 + id * 131;
                let input = PlayerInput {
                    key_left: n / 60 % 2 == 0,
                    key_right: n / 60 % 2 == 1,
                    key_up: n / 25 % 3 == 0,
                    mouse_down: n / 40 % 2 == 0,
                    aim_angle: (n % 628) as f32 / 100.0 - 3.14,
                    ..Default::default()
                };
                live.drive(PlayerId(id), input.as_sent());
            }
            tape.record(&live);
            live.advance();
        }
        let mut playback = Playback::open(&tape.cut(160)).unwrap();
        let mut again = sim();
        playback.rewind(&mut again);
        while playback.drive(&mut again) {
            again.advance();
        }
        assert_eq!(live.current_tick(), again.current_tick());
        assert_eq!(live.checksum(), again.checksum());
    }
}
