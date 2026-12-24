use std::collections::BTreeMap;

use game_sim::snapshot::EffectEvent;
use netcode_lab::inputs::{code_frame, wrap, Frame, History, AIM_STEPS};
use netcode_lab::range::{Coder, Decoder, Encoder, Model};
use netcode_lab::recording::Recording;

const PACKETS_PER_SECOND: f64 = 25.0;

fn main() {
    let (train, test): (Vec<_>, Vec<_>) = std::env::args()
        .skip(1)
        .map(|path| (path.contains("/train/"), Recording::load(&path)))
        .partition(|(train, _)| *train);
    println!("== today: snapshot bytes by part, averages per snapshot");
    for (_, recording) in &test {
        today(recording);
    }
    println!("== inputs only: bytes per packet at 25 packets/s, by ticks repeated for loss");
    let mut model = Model::default();
    for (_, recording) in &train {
        for repeat in [0, 4, 8] {
            for tick in (repeat + 2..recording.ticks.len()).step_by(2) {
                packet(&mut model, recording, tick, repeat, None);
            }
        }
    }
    println!("model contexts {}", model.contexts());
    for (_, recording) in &test {
        print!("{}", recording.name);
        for repeat in [0, 2, 4, 6, 8, 12] {
            let mut sizes: Vec<usize> = (repeat + 2..recording.ticks.len())
                .step_by(2)
                .map(|tick| {
                    let mut encoder = Encoder::new(&model);
                    let sent = packet(&mut encoder, recording, tick, repeat, None);
                    let bytes = encoder.finish();
                    let mut decoder = Decoder::new(&model, &bytes);
                    let got = packet(&mut decoder, recording, tick, repeat, Some(()));
                    assert_eq!(sent, got);
                    bytes.len()
                })
                .collect();
            sizes.sort_unstable();
            let mean = sizes.iter().sum::<usize>() as f64 / sizes.len() as f64;
            print!(
                " | +{repeat}: {mean:.1} p99 {}",
                sizes[sizes.len() * 99 / 100]
            );
        }
        println!();
    }
}

fn packet(
    coder: &mut impl Coder,
    recording: &Recording,
    tick: usize,
    repeat: usize,
    blind: Option<()>,
) -> Vec<Frame> {
    let mut out = Vec::new();
    let first = tick - repeat - 2;
    for player in 0..recording.ids.len() {
        let at = |tick: usize| {
            let mut frame = Frame::of(&recording.ticks[tick][player].input);
            frame.aim = wrap(frame.aim as i32 + shake(tick, player));
            frame
        };
        let mut history = History::default();
        if first > 0 {
            history.last = at(first - 1);
            if first > 1 {
                let before = History {
                    last: at(first - 2),
                    turn: 0,
                };
                history.turn = turn(before.last, history.last);
            }
        }
        for tick in first..tick {
            let frame = if blind.is_some() {
                Frame::default()
            } else {
                at(tick)
            };
            out.push(code_frame(coder, &mut history, frame));
        }
    }
    out
}

fn turn(before: Frame, now: Frame) -> i16 {
    let base = if (before.flags ^ now.flags) & 32 != 0 {
        wrap(AIM_STEPS / 2 - before.aim as i32)
    } else {
        before.aim
    };
    wrap(now.aim as i32 - base as i32)
}

fn today(recording: &Recording) {
    let mut sim = recording.sim();
    let mut parts: BTreeMap<&str, usize> = BTreeMap::new();
    let mut sizes = Vec::new();
    let items = sim.items().len();
    for tick in 0..recording.ticks.len() {
        recording.drive(&mut sim, tick);
        sim.advance();
        if tick % 2 == 0 {
            continue;
        }
        let mut size = 22 + recording.ids.len() * 63 + items * 3;
        *parts.entry("header").or_default() += 22;
        *parts.entry("players").or_default() += recording.ids.len() * 63;
        *parts.entry("items").or_default() += items * 3;
        for event in sim.take_events() {
            let (name, bytes) = weigh(&event);
            *parts.entry(name).or_default() += bytes;
            size += bytes;
        }
        sizes.push(size);
    }
    sizes.sort_unstable();
    let count = sizes.len() as f64;
    let mean = sizes.iter().sum::<usize>() as f64 / count;
    print!(
        "{} mean {mean:.0} p50 {} p99 {} max {} over1150 {:.2}% kB/s {:.1} |",
        recording.name,
        sizes[sizes.len() / 2],
        sizes[sizes.len() * 99 / 100],
        sizes[sizes.len() - 1],
        100.0 * sizes.iter().filter(|size| **size > 1150).count() as f64 / count,
        mean * PACKETS_PER_SECOND / 1000.0,
    );
    for (name, bytes) in parts {
        print!(" {name} {:.0}", bytes as f64 / count);
    }
    println!();
}

fn weigh(event: &EffectEvent) -> (&'static str, usize) {
    match event {
        EffectEvent::WeaponFired { .. } => ("fired", 10),
        EffectEvent::ProjectileSpawn { .. } => ("spawned", 34),
        EffectEvent::Rail { .. } => ("rail", 17),
        EffectEvent::Shaft { .. } => ("beam", 17),
        EffectEvent::BulletImpact { .. } => ("impact", 13),
        EffectEvent::Gauntlet { .. } => ("melee", 9),
        EffectEvent::Explosion { .. } => ("explosion", 10),
        EffectEvent::Damage { .. } => ("damage", 20),
        EffectEvent::ProjectileRemove { .. } => ("removed", 18),
    }
}

fn shake(tick: usize, player: usize) -> i32 {
    let reach: i32 = std::env::var("SHAKE")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(0);
    let mix = ((tick * 8 + player) as u64 + 1).wrapping_mul(0x9e37_79b9_7f4a_7c15);
    ((mix ^ mix >> 29).wrapping_mul(0xbf58_476d_1ce4_e5b9) >> 33) as i32 % (2 * reach + 1) - reach
}
