use std::collections::HashMap;
use std::path::Path;

use binary_protocol::MatchCmd;
use match_rules::{Mode, Phase, Winner};
use physics_core::constants::{MAX_AMMO, MAX_ARMOR, MEGA_HEALTH, TICK_RATE_HZ};
use physics_core::types::PlayerState;
use rand::{RngExt, SeedableRng};
use rand_chacha::ChaCha8Rng;

use crate::{GameMap, PlayerId, PlayerInput, Sim, SimConfig, SimEvent, WeaponId};

const MATCHES_PER_MODE: u64 = 6;
const TICKS: u64 = 6_000;
const REPLAY_EVERY: u64 = 500;

#[test]
fn random_matches_keep_every_rule_on_every_tick() {
    let mut seen = Seen::default();
    for mode in Mode::ALL {
        for seed in 0..MATCHES_PER_MODE {
            play(mode, seed, &mut seen);
        }
    }
    assert!(seen.kills > 500, "{seen:?}");
    assert!(seen.suicides > 100, "{seen:?}");
    assert!(seen.double_kills > 10, "{seen:?}");
    assert!(seen.leavers_shots > 10, "{seen:?}");
    assert!(seen.finished > 10, "{seen:?}");
}

#[derive(Debug, Default)]
struct Seen {
    kills: u32,
    suicides: u32,
    double_kills: u32,
    leavers_shots: u32,
    finished: u32,
}

struct Before {
    players: HashMap<u64, PlayerState>,
    frags: HashMap<u64, i32>,
    deaths: HashMap<u64, u32>,
    team_scores: [i32; 2],
    phase: Phase,
    resets: u64,
}

fn play(mode: Mode, seed: u64, seen: &mut Seen) {
    let mut rng = ChaCha8Rng::seed_from_u64(seed);
    let mut sim = crowded_sim(mode, seed);
    let mut inputs: HashMap<u64, PlayerInput> = HashMap::new();
    let mut next_id = 1;
    let mut replay: Option<Sim> = None;
    for tick in 0..TICKS {
        if replay.is_none() && tick % REPLAY_EVERY == 0 {
            let mut copy = crowded_sim(mode, seed);
            let bytes = sim.state().to_bytes();
            copy.restore(&crate::sim::SimState::from_bytes(&bytes).unwrap());
            replay = Some(copy);
        }
        let mut both: Vec<&mut Sim> = std::iter::once(&mut sim).chain(&mut replay).collect();
        change_crowd(&mut both, mode, &mut rng, &mut next_id, seen);
        for id in ids(both[0]) {
            let input = inputs.entry(id).or_default();
            change_input(input, &mut rng);
            both.iter_mut()
                .for_each(|sim| sim.drive(PlayerId(id), *input));
        }
        let before = Before::of(both[0]);
        both.iter_mut().for_each(|sim| {
            sim.advance();
        });
        if tick % REPLAY_EVERY == REPLAY_EVERY - 1 {
            assert_eq!(both[0].checksum(), both[1].checksum());
            replay = None;
        }
        let events = sim.take_events();
        check(&before, &sim, &events, seen);
    }
}

fn change_crowd(
    sims: &mut [&mut Sim],
    mode: Mode,
    rng: &mut ChaCha8Rng,
    next_id: &mut u64,
    seen: &mut Seen,
) {
    let ids = ids(sims[0]);
    if ids.len() < 2 || rng.random_ratio(1, 200) {
        let id = PlayerId(*next_id);
        *next_id += 1;
        sims.iter_mut().for_each(|sim| {
            let _ = sim.join(id, "p");
        });
    }
    if ids.len() > 2 && rng.random_ratio(1, 300) {
        let id = ids[rng.random_range(0..ids.len())];
        let owned = |sim: &Sim| {
            sim.projectiles()
                .iter()
                .filter(|p| p.owner_id == id)
                .count()
        };
        seen.leavers_shots += owned(sims[0]) as u32;
        sims.iter_mut().for_each(|sim| {
            sim.leave(PlayerId(id));
        });
    }
    for &id in &ids {
        let command = if rng.random_ratio(1, 20) {
            MatchCmd::Ready(rng.random_ratio(9, 10))
        } else if rng.random_ratio(1, 4_000) {
            recipe(mode)
        } else {
            continue;
        };
        for sim in sims.iter_mut() {
            sim.match_command(PlayerId(id), &command);
        }
    }
    if rng.random_ratio(1, 10) {
        let id = PlayerId(ids.first().copied().unwrap_or(1));
        let weapon = WeaponId::try_from(rng.random_range(0..9)).unwrap();
        if sims[0].player_state(id).is_some_and(|player| !player.dead) {
            sims.iter_mut().for_each(|sim| sim.equip(id, weapon));
        }
    }
}

fn change_input(input: &mut PlayerInput, rng: &mut ChaCha8Rng) {
    input.weapon_switch = rng.random_ratio(1, 40).then(|| rng.random_range(0..12));
    input.weapon_scroll = if rng.random_ratio(1, 60) { 1 } else { 0 };
    if !rng.random_ratio(1, 15) {
        return;
    }
    input.key_up = rng.random();
    input.key_down = rng.random_ratio(1, 4);
    input.key_left = rng.random();
    input.key_right = rng.random();
    input.mouse_down = rng.random_ratio(3, 4);
    input.facing_left = rng.random();
    input.aim_angle = rng.random_range(-3.2..3.2);
}

fn check(before: &Before, sim: &Sim, events: &[SimEvent], seen: &mut Seen) {
    let game = sim.game();
    let mut kills = Vec::new();
    for event in events {
        match *event {
            SimEvent::WeaponFired { player_id, .. } => {
                assert!(!before.players[&player_id].dead, "a dead player fired");
                assert!(!frozen(before.phase), "a frozen player fired");
            }
            SimEvent::Damage {
                attacker_id,
                target_id,
                amount,
                killed,
            } => {
                assert!(amount > 0);
                let team = |id| game.team_of(id);
                assert!(
                    attacker_id == target_id
                        || team(target_id) == 0
                        || team(attacker_id) != team(target_id),
                    "a teammate was hurt"
                );
                if killed {
                    kills.push((attacker_id, target_id));
                }
            }
            _ => {}
        }
    }
    seen.kills += kills.len() as u32;
    seen.suicides += kills.iter().filter(|(by, of)| by == of).count() as u32;
    seen.double_kills += (kills.len() > 1) as u32;
    seen.finished += (game.phase() == Phase::Ended && before.phase != Phase::Ended) as u32;

    for shot in sim.projectiles() {
        assert!(sim.contains(PlayerId(shot.owner_id)), "a shot has no owner");
        assert!(shot.active && shot.x.is_finite() && shot.y.is_finite());
    }
    for id in ids(sim) {
        check_player(sim.player_state(PlayerId(id)).unwrap());
    }
    check_match(sim);
    if sim.resets() != before.resets {
        assert!(sim.projectiles().is_empty());
        return;
    }
    for (id, was) in &before.players {
        let now = sim.player_state(PlayerId(*id)).unwrap();
        let died = kills.iter().filter(|(_, target)| target == id).count();
        assert!(died <= 1, "one life ended twice");
        assert_eq!(now.dead, died == 1 || (was.dead && now.dead));
        assert!(now.dead || died == 0, "a killed player stands");
    }
    if before.phase == Phase::Live && game.phase() == Phase::Live {
        check_scores(before, sim, &kills);
    }
}

fn check_scores(before: &Before, sim: &Sim, kills: &[(u64, u64)]) {
    let game = sim.game();
    let mut team_scores = before.team_scores;
    for entry in game.entries() {
        let died = kills.iter().filter(|(_, target)| *target == entry.id);
        assert_eq!(entry.deaths, before.deaths[&entry.id] + died.count() as u32);
        let points: i32 = kills
            .iter()
            .filter(|(by, _)| *by == entry.id)
            .map(|(by, of)| if by == of { -1 } else { 1 })
            .sum();
        assert_eq!(entry.frags, before.frags[&entry.id] + points);
        if entry.team > 0 {
            team_scores[entry.team as usize - 1] += points;
        }
    }
    if !game.rules().rounds {
        assert_eq!([game.team_score(1), game.team_score(2)], team_scores);
    }
}

fn check_player(player: &PlayerState) {
    assert_eq!(player.dead, player.health <= 0);
    assert!(player.health <= MEGA_HEALTH);
    assert!((0..=MAX_ARMOR).contains(&player.armor));
    assert!(player.x.is_finite() && player.y.is_finite());
    assert!(player.aim_angle.is_finite());
    assert!(player.spawn_protection >= 0);
    assert!(player.weapons[player.current_weapon as usize]);
    for (ammo, most) in player.ammo.iter().zip(MAX_AMMO) {
        assert!(*ammo <= 0.max(most) && *ammo >= -1, "ammo {ammo} of {most}");
    }
}

fn check_match(sim: &Sim) {
    let game = sim.game();
    assert_eq!(game.entries().len(), sim.player_count());
    assert_eq!(game.winner().is_some(), game.phase() == Phase::Ended);
    match game.winner() {
        Some(Winner::Team(_)) => assert!(game.recipe().mode.teams()),
        Some(Winner::Player(_)) => assert!(!game.recipe().mode.teams()),
        _ => {}
    }
    for id in game.eliminated() {
        assert!(sim.contains(PlayerId(*id)));
        if game.phase() == Phase::Live {
            assert!(sim.player_state(PlayerId(*id)).unwrap().dead);
        }
    }
    for entry in game.entries() {
        assert!(entry.hits <= entry.shots);
        assert_eq!(entry.team > 0, game.recipe().mode.teams());
    }
}

impl Before {
    fn of(sim: &Sim) -> Self {
        let game = sim.game();
        let by_id = |id| (id, sim.player_state(PlayerId(id)).unwrap().clone());
        Self {
            players: ids(sim).into_iter().map(by_id).collect(),
            frags: game.entries().iter().map(|e| (e.id, e.frags)).collect(),
            deaths: game.entries().iter().map(|e| (e.id, e.deaths)).collect(),
            team_scores: [game.team_score(1), game.team_score(2)],
            phase: game.phase(),
            resets: sim.resets(),
        }
    }
}

fn crowded_sim(mode: Mode, seed: u64) -> Sim {
    let maps = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../apps/client/public/maps");
    let name = if seed % 2 == 0 { "crucible" } else { "caldera" };
    let mut sim = Sim::new(
        GameMap::load(&maps, name).unwrap(),
        SimConfig {
            room_id: seed.to_string(),
            max_players: 8,
            tick_rate: TICK_RATE_HZ,
        },
    );
    sim.join(PlayerId(0), "p").unwrap();
    sim.match_command(PlayerId(0), &recipe(mode));
    sim
}

fn recipe(mode: Mode) -> MatchCmd {
    MatchCmd::Recipe {
        mode: mode.id().to_string(),
        time_limit_s: 30,
        frag_limit: 5,
    }
}

fn frozen(phase: Phase) -> bool {
    matches!(phase, Phase::Countdown | Phase::Ended)
}

fn ids(sim: &Sim) -> Vec<u64> {
    sim.player_ids().map(|id| id.0).collect()
}
