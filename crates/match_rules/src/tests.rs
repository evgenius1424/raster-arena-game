use super::*;

fn ffa(time_s: u32, frags: u32) -> Match {
    let mut game = Match::new(Recipe::preset(Mode::Ffa).with_limits(time_s, frags), 0);
    game.add_player(1, "Ana");
    game.add_player(2, "Bo");
    game
}

fn go_live(game: &mut Match) -> u64 {
    let warmup = game.recipe().warmup_ms;
    let countdown = game.recipe().countdown_ms;
    game.step(0);
    game.step(warmup);
    assert_eq!(game.phase(), Phase::Countdown);
    game.step(warmup + countdown);
    assert_eq!(game.phase(), Phase::Live);
    warmup + countdown
}

#[test]
fn practice_scores_forever() {
    let mut game = Match::new(Recipe::preset(Mode::Practice), 0);
    game.add_player(1, "You");
    game.add_player(2, "Vex");
    assert_eq!(game.phase(), Phase::Live);
    assert!(game.record_kill(2, Some(1)));
    assert_eq!(game.entries()[0].frags, 1);
    game.step(10_000_000);
    assert_eq!(game.phase(), Phase::Live);
    assert_eq!(game.remaining_ms(), None);
}

#[test]
fn warmup_waits_for_two_players() {
    let mut game = Match::new(Recipe::preset(Mode::Ffa), 0);
    game.add_player(1, "Ana");
    game.step(100_000);
    assert_eq!(game.phase(), Phase::Warmup);
    assert_eq!(game.remaining_ms(), None);
    game.add_player(2, "Bo");
    game.step(100_000);
    assert_eq!(game.remaining_ms(), Some(game.recipe().warmup_ms));
}

#[test]
fn everyone_ready_skips_the_warmup_clock() {
    let mut game = ffa(60, 5);
    game.set_ready(1, true);
    game.set_ready(2, true);
    game.step(10);
    assert_eq!(game.phase(), Phase::Countdown);
}

#[test]
fn warmup_kills_do_not_score() {
    let mut game = ffa(60, 5);
    assert!(!game.record_kill(2, Some(1)));
    assert_eq!(game.entries()[0].frags, 0);
}

#[test]
fn going_live_resets_players() {
    let mut game = ffa(60, 5);
    game.take_reset();
    go_live(&mut game);
    assert!(game.take_reset());
    assert!(!game.take_reset());
}

#[test]
fn frag_limit_ends_the_match() {
    let mut game = ffa(600, 3);
    go_live(&mut game);
    for _ in 0..3 {
        game.record_kill(2, Some(1));
    }
    assert_eq!(game.phase(), Phase::Ended);
    assert_eq!(game.winner(), Some(Winner::Player(1)));
}

#[test]
fn suicide_costs_a_frag() {
    let mut game = ffa(600, 3);
    go_live(&mut game);
    game.record_kill(1, None);
    game.record_kill(2, Some(2));
    assert_eq!(game.entries()[0].frags, -1);
    assert_eq!(game.entries()[1].frags, -1);
    assert_eq!(game.entries()[0].deaths, 1);
}

#[test]
fn time_limit_with_a_leader_ends_the_match() {
    let mut game = ffa(60, 0);
    let start = go_live(&mut game);
    game.record_kill(1, Some(2));
    game.step(start + 60_000);
    assert_eq!(game.phase(), Phase::Ended);
    assert_eq!(game.winner(), Some(Winner::Player(2)));
}

#[test]
fn tied_time_limit_goes_to_sudden_death() {
    let mut game = ffa(60, 0);
    let start = go_live(&mut game);
    game.step(start + 60_000);
    assert_eq!(game.phase(), Phase::Overtime);
    game.record_kill(2, Some(1));
    assert_eq!(game.phase(), Phase::Ended);
    assert_eq!(game.winner(), Some(Winner::Player(1)));
}

#[test]
fn overtime_cap_is_a_draw() {
    let mut game = ffa(60, 0);
    let start = go_live(&mut game);
    game.step(start + 60_000);
    game.step(start + 60_000 + game.recipe().overtime_cap_ms);
    assert_eq!(game.winner(), Some(Winner::Draw));
}

#[test]
fn end_screen_returns_to_warmup_with_zero_scores() {
    let mut game = ffa(600, 1);
    let start = go_live(&mut game);
    game.record_kill(2, Some(1));
    game.step(start + game.recipe().end_ms);
    assert_eq!(game.phase(), Phase::Warmup);
    assert!(game.entries().iter().all(|entry| entry.frags == 0));
    assert_eq!(game.winner(), None);
}

#[test]
fn losing_a_player_mid_match_returns_to_warmup() {
    let mut game = ffa(600, 10);
    let start = go_live(&mut game);
    game.remove_player(2);
    game.step(start + 10);
    assert_eq!(game.phase(), Phase::Warmup);
}

#[test]
fn teams_balance_and_team_kills_cost_a_frag() {
    let mut game = Match::new(Recipe::preset(Mode::Team).with_limits(600, 2), 0);
    for id in 1..=4 {
        game.add_player(id, "p");
    }
    let teams: Vec<u8> = game.entries().iter().map(|entry| entry.team).collect();
    assert_eq!(teams, vec![1, 2, 1, 2]);
    go_live(&mut game);
    game.record_kill(3, Some(1));
    assert_eq!(game.team_score(1), -1);
    game.record_kill(1, Some(2));
    game.record_kill(3, Some(4));
    assert_eq!(game.winner(), Some(Winner::Team(2)));
}

#[test]
fn json_escapes_names() {
    let mut game = Match::new(Recipe::preset(Mode::Practice), 0);
    game.add_player(7, "a\"b\\c");
    let json = game.to_json();
    assert!(json.contains("\"name\":\"a\\\"b\\\\c\""));
    assert!(json.contains("\"mode\":\"practice\""));
    assert!(json.contains("\"left\":null"));
}

#[test]
fn everyone_voting_rematch_skips_to_the_countdown() {
    let mut game = ffa(600, 1);
    let start = go_live(&mut game);
    game.record_kill(2, Some(1));
    game.set_ready(1, true);
    game.set_ready(2, true);
    game.step(start + 100);
    assert_eq!(game.phase(), Phase::Countdown);
    assert!(game
        .entries()
        .iter()
        .all(|entry| entry.frags == 0 && !entry.ready));
}

#[test]
fn warmup_ready_votes_do_not_carry_into_the_end_screen() {
    let mut game = ffa(600, 1);
    game.set_ready(1, true);
    game.set_ready(2, true);
    game.step(10);
    game.step(10 + game.recipe().countdown_ms);
    assert_eq!(game.phase(), Phase::Live);
    game.record_kill(2, Some(1));
    game.step(20 + game.recipe().countdown_ms);
    assert_eq!(game.phase(), Phase::Ended);
}
