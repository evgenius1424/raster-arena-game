use state_graph::{flag, record, set, tuple, StateGraph};

use super::*;

const PLAYERS: [u64; 3] = [1, 2, 3];
const GONE: u64 = 9;
const LIMIT: i32 = 2;
const FLOOR: i32 = -1;
const LATE_MS: u64 = 1000;
const MODES: [Mode; 4] = [Mode::Practice, Mode::Ffa, Mode::Team, Mode::Arena];

#[test]
fn every_state_of_a_match_is_the_one_in_the_tla_model() {
    let starts = MODES.map(|mode| settled(Match::new(recipe(mode), 0)));
    let graph = StateGraph::explore(starts.into(), next_states, show);
    assert_eq!(
        graph.size(),
        (19_922, 209_042),
        "update formal/Match.tla, then run formal/check.sh"
    );
    if let Ok(path) = std::env::var("MATCH_GRAPH") {
        graph.assert_same_as_tlc(&std::fs::read_to_string(path).unwrap());
    }
}

fn next_states(game: &Match) -> Vec<Match> {
    let mut next = Vec::new();
    let mut act = |action: &dyn Fn(&mut Match)| {
        let mut copy = game.clone();
        action(&mut copy);
        next.push(copy);
    };
    act(&|game| game.step(0));
    act(&|game| game.step(LATE_MS));
    act(&|game| game.restart(0));
    for mode in MODES {
        act(&|game| game.set_recipe(recipe(mode), 0));
    }
    for id in PLAYERS {
        match game.entry(id) {
            None => act(&|game| game.add_player(id, "p")),
            Some(entry) => {
                act(&|game| game.remove_player(id));
                act(&|game| game.set_ready(id, !entry.ready));
            }
        }
    }
    let present = game.entries.iter().map(|entry| entry.id);
    let attackers: Vec<u64> = present.clone().chain([GONE]).collect();
    for victim in present.filter(|id| !game.eliminated.contains(id)) {
        for &attacker in &attackers {
            act(&|game| {
                game.record_kill(victim, Some(attacker));
            });
        }
    }
    next.into_iter().filter(bounded).map(settled).collect()
}

fn recipe(mode: Mode) -> Recipe {
    Recipe {
        mode,
        time_limit_ms: LATE_MS,
        frag_limit: LIMIT as u32,
        warmup_ms: LATE_MS,
        countdown_ms: LATE_MS,
        end_ms: LATE_MS,
        overtime_cap_ms: LATE_MS,
        round_ms: LATE_MS,
    }
}

fn bounded(game: &Match) -> bool {
    let inside = |score| (FLOOR..=LIMIT).contains(&score);
    let scores = game.entries.iter().map(|entry| game.score_of(entry));
    match game.recipe.mode {
        Mode::Team => game.team_scores.into_iter().all(inside),
        _ => scores.into_iter().all(inside),
    }
}

fn settled(mut game: Match) -> Match {
    let counts_frags = !game.recipe.mode.teams() && !game.rules().rounds;
    game.now_ms = 0;
    game.phase_started_ms = 0;
    game.warmup_since_ms = game.warmup_since_ms.map(|_| 0);
    game.version = 0;
    game.reset_pending = false;
    game.round = game.round.min(1);
    game.eliminated.sort_unstable();
    if !game.recipe.mode.teams() {
        game.team_scores = [0; 3];
    }
    for entry in &mut game.entries {
        entry.deaths = 0;
        if !counts_frags {
            entry.frags = 0;
        }
    }
    game
}

fn show(game: &Match) -> String {
    let per_player =
        |value: &dyn Fn(&Entry) -> i32| tuple(PLAYERS.map(|id| game.entry(id).map_or(0, value)));
    let ready = game.entries.iter().filter(|entry| entry.ready);
    let (kind, who) = match game.winner {
        None => ("none", 0),
        Some(Winner::Draw) => ("draw", 0),
        Some(Winner::Player(id)) => ("player", id),
        Some(Winner::Team(team)) => ("team", team as u64),
    };
    record([
        ("mode", format!("{:?}", game.recipe.mode.id())),
        ("phase", format!("{:?}", game.phase.id())),
        ("roster", tuple(game.entries.iter().map(|entry| entry.id))),
        ("team", per_player(&|entry| entry.team as i32)),
        ("score", per_player(&|entry| game.score_of(entry))),
        ("side", tuple(&game.team_scores[1..])),
        ("ready", set(ready.map(|entry| entry.id))),
        ("out", set(&game.eliminated)),
        ("started", flag(game.round > 0)),
        ("warm", flag(game.warmup_since_ms.is_some())),
        ("check", flag(game.check_pending)),
        ("winner", tuple([format!("{kind:?}"), who.to_string()])),
    ])
}
