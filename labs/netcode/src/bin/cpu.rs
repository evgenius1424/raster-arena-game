use std::hint::black_box;
use std::time::Instant;

use netcode_lab::recording::Recording;

fn main() {
    println!("recording advance_ns step_ns json_ns json_bytes p50_ns p99_ns max_us diverges_at");
    for path in std::env::args().skip(1) {
        let recording = Recording::load(&path);
        let ticks = recording.ticks.len();
        let (mut advance, mut step, mut json) = (f64::MAX, f64::MAX, f64::MAX);
        let mut json_bytes = 0;
        for _ in 0..5 {
            let mut sim = recording.sim();
            let start = Instant::now();
            for tick in 0..ticks {
                recording.drive(&mut sim, tick);
                sim.advance();
                black_box(sim.take_events());
            }
            advance = advance.min(start.elapsed().as_nanos() as f64 / ticks as f64);

            let mut sim = recording.sim();
            let start = Instant::now();
            for tick in 0..ticks {
                recording.drive(&mut sim, tick);
                black_box(sim.step(tick as u64 * 20));
            }
            step = step.min(start.elapsed().as_nanos() as f64 / ticks as f64);

            let start = Instant::now();
            for _ in 0..1000 {
                json_bytes = black_box(sim.game().to_json()).len();
            }
            json = json.min(start.elapsed().as_nanos() as f64 / 1000.0);
        }
        let mut sim = recording.sim();
        let mut diverges = None;
        let mut samples: Vec<u64> = (0..ticks)
            .map(|tick| {
                recording.drive(&mut sim, tick);
                let start = Instant::now();
                black_box(sim.step(tick as u64 * 20));
                let spent = start.elapsed().as_nanos() as u64;
                if diverges.is_none() && recording.first_divergence(&sim, tick) {
                    diverges = Some(tick);
                }
                spent
            })
            .collect();
        samples.sort_unstable();
        println!(
            "{} {advance:.0} {step:.0} {json:.0} {json_bytes} {} {} {:.1} {diverges:?}",
            recording.name,
            samples[ticks / 2],
            samples[ticks * 99 / 100],
            samples[ticks - 1] as f64 / 1000.0,
        );
    }
}
