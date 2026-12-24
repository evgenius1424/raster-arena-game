use game_sim::physics::{step_player, PlayerState};
use netcode_lab::recording::Recording;
use physics_core::{player_hitbox, segment_aabb_t};

const RAIL: f32 = 2000.0;

fn main() {
    println!("delay_ms | shown late: median/p95 px off, perfect shots that hit | predicted: median/p95 px off, hit");
    let recordings: Vec<_> = std::env::args()
        .skip(1)
        .map(|p| Recording::load(&p))
        .collect();
    for ticks in [0, 4, 6, 7, 9, 13, 14, 18, 20] {
        let mut late = Score::default();
        let mut predicted = Score::default();
        for recording in &recordings {
            measure(recording, ticks, &mut late, &mut predicted);
        }
        println!("{} | {} | {}", ticks * 20, late.show(), predicted.show());
    }
}

#[derive(Default)]
struct Score {
    errors: Vec<f32>,
    shots: usize,
    hits: usize,
}

impl Score {
    fn add(&mut self, shooter: &PlayerState, seen: (f32, f32), target: &PlayerState) {
        self.errors
            .push((seen.0 - target.x).hypot(seen.1 - target.y));
        let (dx, dy) = (seen.0 - shooter.x, seen.1 - shooter.y);
        let length = dx.hypot(dy).max(1.0);
        let end = (
            shooter.x + dx / length * RAIL,
            shooter.y + dy / length * RAIL,
        );
        let aabb = player_hitbox(target.x, target.y, target.crouch, 2.0);
        self.shots += 1;
        self.hits += segment_aabb_t(shooter.x, shooter.y, end.0, end.1, aabb).is_some() as usize;
    }

    fn show(&mut self) -> String {
        self.errors.sort_by(f32::total_cmp);
        let at = |share: f64| self.errors[(self.errors.len() as f64 * share) as usize];
        format!(
            "{:.1} {:.1} {:.1}%",
            at(0.5),
            at(0.95),
            100.0 * self.hits as f64 / self.shots as f64
        )
    }
}

fn measure(recording: &Recording, delay: usize, late: &mut Score, predicted: &mut Score) {
    let mut sim = recording.sim();
    let map = recording.map();
    let mut history: Vec<Vec<PlayerState>> = Vec::new();
    for tick in 0..recording.ticks.len() {
        recording.drive(&mut sim, tick);
        sim.advance();
        history.push(
            recording
                .ids
                .iter()
                .map(|id| sim.player_state(*id).unwrap().clone())
                .collect(),
        );
        if tick < delay || tick % 5 != 0 {
            continue;
        }
        let (now, then) = (&history[tick], &history[tick - delay]);
        for (i, target) in now.iter().enumerate() {
            if history[tick - delay..=tick]
                .iter()
                .any(|states| states[i].dead)
            {
                continue;
            }
            let mut guess = then[i].clone();
            for _ in 0..delay {
                step_player(&mut guess, &map);
            }
            for (j, shooter) in now.iter().enumerate() {
                if i != j && !shooter.dead {
                    late.add(shooter, (then[i].x, then[i].y), target);
                    predicted.add(shooter, (guess.x, guess.y), target);
                }
            }
        }
    }
}
