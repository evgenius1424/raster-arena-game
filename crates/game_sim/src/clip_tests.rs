use binary_protocol::PlayerInput;
use match_rules::{Mode, Recipe};
use rand::{RngExt, SeedableRng};
use rand_chacha::ChaCha8Rng;

use crate::{Clip, GameMap, Highlights, Playback, PlayerId, Sim, SimConfig};

const MAP: &str = include_str!("../../../apps/client/public/maps/crucible.txt");
const TICKS: u64 = 9_000;
const LINK_BYTES: usize = 1_430;

#[test]
fn a_clip_plays_out_exactly_as_it_happened() {
    let mut states = Vec::new();
    let (sim, found) = watch(4, 1, |sim| states.push(sim.state().to_bytes()));
    assert_eq!(found.len(), 3);
    for index in 0..found.len() {
        let clip = found.clip(index).unwrap();
        let read = Clip::read(&clip.write(), &sim).unwrap();
        assert_eq!(
            (read.kill, read.weapon, read.feat),
            (clip.kill, clip.weapon, clip.feat)
        );
        let mut playback = Playback::new(read, &sim);
        while playback.step() {
            let tick = playback.sim().current_tick() as usize;
            assert_eq!(playback.sim().state().to_bytes(), states[tick - 1]);
        }
    }
}

#[test]
fn eight_players_fit_in_one_link() {
    for seed in 0..4 {
        let (sim, found) = watch(8, seed, |_| {});
        for index in 0..found.len() {
            let clip = found.clip(index).unwrap();
            let bytes = clip.write_within(&sim, LINK_BYTES).unwrap();
            assert!(bytes.len() <= LINK_BYTES);
            let read = Clip::read(&bytes, &sim).unwrap();
            assert_eq!((read.attacker, read.victim), (clip.attacker, clip.victim));
        }
    }
}

#[test]
fn a_damaged_link_is_refused_or_still_shows_its_frag() {
    let (sim, found) = watch(4, 2, |_| {});
    let bytes = found
        .clip(0)
        .unwrap()
        .write_within(&sim, LINK_BYTES)
        .unwrap();
    let mut rng = ChaCha8Rng::seed_from_u64(3);
    for _ in 0..3_000 {
        let mut damaged = bytes.clone();
        for _ in 0..rng.random_range(1..4) {
            let at = rng.random_range(1..damaged.len() as u32) as usize;
            damaged[at] = rng.random();
        }
        damaged.truncate(rng.random_range(1..=damaged.len() as u32 * 2) as usize);
        let _ = Clip::read(&damaged, &sim);
    }
    for _ in 0..3_000 {
        let mut noise: Vec<u8> = (0..rng.random_range(1..900))
            .map(|_| rng.random())
            .collect();
        noise[0] = bytes[0];
        assert!(Clip::read(&noise, &sim).is_none());
    }
}

fn watch(players: u64, seed: u64, mut each: impl FnMut(&Sim)) -> (Sim, Highlights) {
    let config = SimConfig {
        room_id: format!("clip-{seed}"),
        max_players: 8,
        tick_rate: 50,
    };
    let mut sim = Sim::new(GameMap::parse(MAP, "crucible"), config);
    for id in 1..=players {
        sim.join(PlayerId(id), &format!("Player {id}")).unwrap();
    }
    sim.set_recipe(Recipe::parse(Mode::Arena.id(), 0, 50));
    let mut rng = ChaCha8Rng::seed_from_u64(seed);
    let mut inputs = vec![PlayerInput::default(); players as usize];
    let mut highlights = Highlights::default();
    for _ in 0..TICKS {
        for (idx, input) in inputs.iter_mut().enumerate() {
            fidget(input, &mut rng);
            sim.drive(PlayerId(idx as u64 + 1), input.as_sent());
        }
        highlights.before(&sim);
        sim.advance();
        highlights.after(&sim);
        each(&sim);
    }
    (sim, highlights)
}

fn fidget(input: &mut PlayerInput, rng: &mut ChaCha8Rng) {
    input.weapon_switch = None;
    if rng.random_bool(0.06) {
        input.key_left = rng.random();
        input.key_right = !input.key_left;
    }
    if rng.random_bool(0.05) {
        input.key_up = rng.random();
        input.mouse_down = rng.random_bool(0.8);
    }
    if rng.random_bool(0.01) {
        input.weapon_switch = Some(rng.random_range(2..9));
    }
    if rng.random_bool(0.6) {
        input.aim_angle += rng.random_range(-0.08..0.08);
    }
    input.facing_left = input.key_left;
}
