use std::collections::{BTreeMap, BinaryHeap};

const TICKS: u64 = 200_000;
const MAX_LEAD: u64 = 8;

struct Rng(u64);

impl Rng {
    fn unit(&mut self) -> f64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 11) as f64 / (1_u64 << 53) as f64
    }
}

fn main() {
    println!("loss burst jitter_ms | share of ticks the server had to guess: today | repeat 5 | repeat 5 + 2 tick cushion");
    for (loss, burst, jitter) in [
        (0.0, 1, 5.0),
        (0.02, 1, 10.0),
        (0.05, 1, 20.0),
        (0.05, 1, 60.0),
        (0.1, 3, 20.0),
        (0.1, 5, 60.0),
        (0.2, 3, 40.0),
    ] {
        let run = |repeat, cushion| 100.0 * guessed(loss, burst, jitter, repeat, cushion);
        println!(
            "{loss} {burst} {jitter} | {:.2}% | {:.2}% | {:.2}%",
            run(1, 0),
            run(5, 0),
            run(5, 2)
        );
    }
}

fn guessed(loss: f64, burst: u32, jitter: f64, repeat: u64, cushion: u64) -> f64 {
    let mut rng = Rng(0x9e37_79b9_7f4a_7c15);
    let mut arrivals: BinaryHeap<std::cmp::Reverse<(u64, u64)>> = BinaryHeap::new();
    let (mut dropping, mut last) = (0, 0.0_f64);
    let mut pending: BTreeMap<u64, ()> = BTreeMap::new();
    let mut applied: Option<u64> = None;
    let (mut misses, mut total, mut streak) = (0_u64, 0_u64, 0);
    for tick in 1..=TICKS {
        if dropping > 0 {
            dropping -= 1;
        } else if rng.unit() < loss / burst as f64 {
            dropping = burst - 1;
        } else {
            last = last.max(tick as f64 * 20.0 + 3.0 + rng.unit() * jitter);
            for seq in tick + 100 - repeat..=tick + 100 {
                arrivals.push(std::cmp::Reverse(((last * 1000.0) as u64, seq)));
            }
        }
        let now = tick * 20_000 + 10_000;
        while arrivals.peek().is_some_and(|a| a.0 .0 <= now) {
            let seq = arrivals.pop().unwrap().0 .1;
            if applied.is_none_or(|a| seq > a) {
                pending.insert(seq, ());
            }
        }
        let Some(seq) = applied else {
            if let Some((&first, _)) = pending.first_key_value() {
                applied = Some(first.max(tick.saturating_sub(4) + 100) - 1 - cushion);
            }
            continue;
        };
        let mut seq = seq;
        if let Some((&latest, _)) = pending.last_key_value() {
            if latest > seq + MAX_LEAD {
                seq = latest - 1;
                pending.retain(|&s, _| s >= latest);
            }
        }
        seq += 1;
        total += 1;
        if pending.remove(&seq).is_some() {
            streak = 0;
        } else {
            misses += 1;
            streak += 1;
        }
        pending.retain(|&s, _| s > seq);
        applied = if streak >= 8 { None } else { Some(seq) };
        if streak >= 8 {
            streak = 0;
        }
    }
    misses as f64 / total as f64
}
