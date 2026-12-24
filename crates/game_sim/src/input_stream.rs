use std::collections::BTreeMap;

use binary_protocol::PlayerInput;

pub const RELEASE_AFTER: u8 = 8;
const MAX_PENDING: usize = 64;
const SPARE_WINDOW: u8 = 25;

#[derive(Default)]
pub struct InputStream {
    pending: BTreeMap<u32, PlayerInput>,
    held: PlayerInput,
    consumed: u32,
    misses: u8,
    live: bool,
    spare: usize,
    window: u8,
}

impl InputStream {
    pub fn consumed(&self) -> u32 {
        self.consumed
    }

    pub fn receive(&mut self, first_seq: u32, inputs: &[PlayerInput]) {
        for (seq, input) in (first_seq..).zip(inputs) {
            if seq > self.consumed {
                self.pending.entry(seq).or_insert(*input);
            }
        }
        self.keep_newest(MAX_PENDING);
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
            if let Some(next) = self.take_next() {
                input = merge(input, next);
            }
        }
        self.held = self.held.held();
        input
    }

    fn start(&mut self) {
        self.keep_newest(1);
        if let Some(&first) = self.pending.keys().next() {
            self.consumed = first - 1;
            self.live = true;
            self.misses = 0;
            self.watch_spare();
        }
    }

    fn wait(&mut self) {
        self.watch_spare();
        self.misses += 1;
        if self.misses >= RELEASE_AFTER {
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
        if self.window < SPARE_WINDOW {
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

    fn keep_newest(&mut self, count: usize) {
        while self.pending.len() > count {
            self.pending.pop_first();
        }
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
        for _ in 0..RELEASE_AFTER {
            stream.next_input();
        }
        assert!(!stream.next_input().mouse_down);
        let late: Vec<_> = (2..40).map(aim).collect();
        stream.receive(2, &late);
        stream.next_input();
        assert_eq!(stream.next_input(), aim(39));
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
