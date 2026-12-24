use std::collections::BTreeMap;

use binary_protocol::PlayerInput;

const PATIENCE: Patience = Patience {
    release_after: 8,
    spare_window: 25,
};
const MAX_PENDING: usize = 64;

#[derive(Clone, Copy)]
struct Patience {
    release_after: u8,
    spare_window: u8,
}

#[derive(Clone)]
pub struct InputStream {
    patience: Patience,
    pending: BTreeMap<u32, PlayerInput>,
    held: PlayerInput,
    consumed: u32,
    misses: u8,
    live: bool,
    spare: usize,
    window: u8,
}

impl Default for InputStream {
    fn default() -> Self {
        Self {
            patience: PATIENCE,
            pending: BTreeMap::new(),
            held: PlayerInput::default(),
            consumed: 0,
            misses: 0,
            live: false,
            spare: usize::MAX,
            window: 0,
        }
    }
}

impl InputStream {
    pub fn consumed(&self) -> u32 {
        self.consumed
    }

    pub fn receive(&mut self, first_seq: u32, inputs: &[PlayerInput]) {
        let outdated = inputs.len().saturating_sub(MAX_PENDING);
        for (seq, input) in (first_seq..=u32::MAX).zip(inputs).skip(outdated) {
            if seq > self.consumed {
                self.pending.entry(seq).or_insert(*input);
            }
        }
        while self.pending.len() > MAX_PENDING {
            self.pending.pop_first();
        }
    }

    pub fn next_input(&mut self) -> PlayerInput {
        if !self.live {
            self.start();
            return self.held;
        }
        let Some(mut input) = self.take_next() else {
            self.wait();
            return self.held;
        };
        for _ in 0..self.excess() {
            let next = self.pending.first_key_value();
            if next.is_none_or(|(_, next)| input.chooses() && next.chooses()) {
                break;
            }
            if let Some(next) = self.take_next() {
                input = merge(input, next);
            }
        }
        self.held = self.held.held();
        input
    }

    fn start(&mut self) {
        let Some((newest, latest)) = self.pending.pop_last() else {
            return;
        };
        let waiting = std::mem::take(&mut self.pending).into_values();
        self.pending.insert(newest, latest);
        self.consumed = newest - 1;
        for choice in waiting.rev().filter(|input| input.chooses()) {
            let input = PlayerInput {
                weapon_switch: choice.weapon_switch,
                weapon_scroll: choice.weapon_scroll,
                ..latest.released()
            };
            self.pending.insert(self.consumed, input);
            self.consumed -= 1;
        }
        self.live = true;
        self.misses = 0;
        self.watch_spare();
    }

    fn wait(&mut self) {
        self.watch_spare();
        self.misses += 1;
        if self.misses >= self.patience.release_after {
            self.held = self.held.released();
            self.live = false;
        }
    }

    fn take_next(&mut self) -> Option<PlayerInput> {
        let (seq, input) = self.pending.pop_first()?;
        self.consumed = seq;
        self.held = input;
        self.misses = 0;
        Some(input)
    }

    fn excess(&mut self) -> usize {
        self.spare = self.spare.min(self.pending.len());
        self.window += 1;
        if self.window < self.patience.spare_window {
            return 0;
        }
        let excess = self.spare.saturating_sub(1).div_ceil(2);
        self.watch_spare();
        excess
    }

    fn watch_spare(&mut self) {
        self.spare = usize::MAX;
        self.window = 0;
    }
}

fn merge(earlier: PlayerInput, later: PlayerInput) -> PlayerInput {
    PlayerInput {
        mouse_down: earlier.mouse_down || later.mouse_down,
        weapon_switch: later.weapon_switch.or(earlier.weapon_switch),
        weapon_scroll: if later.weapon_scroll != 0 {
            later.weapon_scroll
        } else {
            earlier.weapon_scroll
        },
        ..later
    }
}

#[cfg(test)]
mod model {
    use state_graph::{flag, record, tuple, StateGraph};

    use super::*;

    const PRESSES: u32 = 6;
    const PATIENCE: Patience = Patience {
        release_after: 2,
        spare_window: 2,
    };

    #[derive(Clone)]
    struct World {
        stream: InputStream,
        pressed: Vec<PlayerInput>,
        heard: u32,
        played: Vec<u8>,
    }

    #[test]
    fn inputs_are_played_exactly_like_the_tla_model() {
        let start = World {
            stream: InputStream {
                patience: PATIENCE,
                ..InputStream::default()
            },
            pressed: Vec::new(),
            heard: 0,
            played: Vec::new(),
        };
        let graph = StateGraph::explore(vec![start], World::next_states, World::show);
        if let Ok(path) = std::env::var("INPUTS_GRAPH") {
            graph.assert_same_as_tlc(&std::fs::read_to_string(path).unwrap());
        }
        assert_eq!(
            graph.size(),
            (40_661, 164_618),
            "update formal/Inputs.tla, then run formal/check.sh"
        );
    }

    impl World {
        fn next_states(&self) -> Vec<Self> {
            let mut next = Vec::new();
            let mut act = |action: &dyn Fn(&mut Self)| {
                let mut copy = self.clone();
                action(&mut copy);
                next.push(copy);
            };
            let count = self.pressed.len() as u32;
            if count < PRESSES {
                for weapon_switch in [None, Some(count as u8 + 1)] {
                    act(&|world| {
                        world.pressed.push(PlayerInput {
                            weapon_switch,
                            ..PlayerInput::default()
                        });
                    });
                }
            }
            for first in 1..=self.heard + 1 {
                for last in first..=count {
                    act(&|world| {
                        let inputs = &world.pressed[first as usize - 1..last as usize];
                        world.stream.receive(first, inputs);
                    });
                }
            }
            for heard in self.heard + 1..=self.stream.consumed {
                act(&|world| world.heard = heard);
            }
            act(&|world| world.played.extend(world.stream.next_input().weapon_switch));
            next
        }

        fn show(&self) -> String {
            let choices = |inputs: &mut dyn Iterator<Item = &PlayerInput>| {
                tuple(inputs.map(|input| input.weapon_switch.unwrap_or(0)))
            };
            let stream = &self.stream;
            record([
                ("pressed", choices(&mut self.pressed.iter())),
                ("heard", self.heard.to_string()),
                ("queue", choices(&mut stream.pending.values())),
                ("consumed", stream.consumed.to_string()),
                ("live", flag(stream.live)),
                ("misses", stream.misses.to_string()),
                ("spare", stream.spare.min(99).to_string()),
                ("window", stream.window.to_string()),
                ("played", tuple(&self.played)),
            ])
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn aim(value: u32) -> PlayerInput {
        PlayerInput {
            aim_angle: value as f32,
            mouse_down: true,
            ..Default::default()
        }
    }

    fn started() -> InputStream {
        let mut stream = InputStream::default();
        stream.receive(1, &[aim(1)]);
        stream.next_input();
        stream
    }

    #[test]
    fn a_late_input_is_waited_for_and_still_played() {
        let mut stream = started();
        assert_eq!(stream.next_input(), aim(1));
        assert_eq!(stream.next_input(), aim(1));
        stream.receive(1, &[aim(9), aim(2), aim(3)]);
        assert_eq!(stream.next_input(), aim(2));
        assert_eq!(stream.next_input(), aim(3));
        assert_eq!(stream.consumed(), 3);
    }

    #[test]
    fn silence_lets_go_of_the_keys_and_resumes_at_the_newest_input() {
        let mut stream = started();
        stream.next_input();
        for _ in 0..PATIENCE.release_after {
            stream.next_input();
        }
        assert!(!stream.next_input().mouse_down);
        let late: Vec<_> = (2..40).map(aim).collect();
        stream.receive(2, &late);
        stream.next_input();
        assert_eq!(stream.next_input(), aim(39));
    }

    #[test]
    fn weapon_choices_survive_a_silence() {
        let mut stream = started();
        for _ in 0..=PATIENCE.release_after {
            stream.next_input();
        }
        let late: Vec<_> = (2..40)
            .map(|seq| PlayerInput {
                weapon_scroll: i8::from(seq == 5 || seq == 9),
                ..aim(seq)
            })
            .collect();
        stream.receive(2, &late);
        let played: Vec<_> = (0..5).map(|_| stream.next_input()).collect();
        let scrolls: Vec<_> = played.iter().map(|input| input.weapon_scroll).collect();
        assert_eq!(scrolls, [0, 1, 1, 0, 0]);
        assert!(!played[1].mouse_down && !played[2].mouse_down);
        assert_eq!(played[3], aim(39));
        assert_eq!(stream.consumed(), 39);
    }

    #[test]
    fn inputs_may_carry_the_last_possible_number() {
        let mut stream = InputStream::default();
        stream.receive(u32::MAX, &[aim(1), aim(2)]);
        stream.next_input();
        assert_eq!(stream.next_input(), aim(1));
        assert_eq!(stream.consumed(), u32::MAX);
    }

    #[test]
    fn a_queue_that_stays_long_shrinks_without_losing_a_weapon_choice() {
        let mut stream = started();
        let choice = |seq: u32| PlayerInput {
            weapon_switch: (seq % 9 == 0).then_some((seq / 9 % 9) as u8),
            ..aim(seq)
        };
        let ahead = 8;
        for seq in 2..ahead {
            stream.receive(seq, &[choice(seq)]);
        }
        let mut chosen = Vec::new();
        for seq in ahead..200 {
            stream.receive(seq, &[choice(seq)]);
            chosen.extend(stream.next_input().weapon_switch);
        }
        assert_eq!(stream.pending.len(), 1);
        let sent: Vec<_> = (2..199)
            .filter_map(|seq| choice(seq).weapon_switch)
            .collect();
        assert_eq!(chosen, sent);
    }
}
