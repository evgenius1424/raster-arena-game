use super::*;
use crate::recipe::Loadout;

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

fn arena(players: u64, rounds: u32) -> Match {
    let mut game = Match::new(Recipe::preset(Mode::Arena).with_limits(600, rounds), 0);
    for id in 1..=players {
        game.add_player(id, "p");
    }
    game
}

#[test]
fn rail_rules_are_one_hit_rail_only_without_pickups() {
    let rules = Mode::Rail.rules();
    assert_eq!(rules.loadout, Loadout::Rail);
    assert!(rules.instakill && !rules.pickups && !rules.rounds);
    assert!(Mode::Ffa.rules().pickups);
}

#[test]
fn arena_round_goes_to_the_last_player_standing() {
    let mut game = arena(3, 2);
    let start = go_live(&mut game);
    assert_eq!(game.round(), 1);
    game.record_kill(2, Some(1));
    assert!(!game.can_respawn(2));
    assert!(game.can_respawn(1));
    game.step(start);
    assert_eq!(game.phase(), Phase::Live);
    game.record_kill(3, Some(1));
    game.step(start);
    assert_eq!(game.phase(), Phase::Countdown);
    assert_eq!(game.entries()[0].rounds, 1);
    assert_eq!(game.entries()[0].frags, 2);
    game.take_reset();
    game.step(start + game.recipe().countdown_ms);
    assert_eq!(game.phase(), Phase::Live);
    assert_eq!(game.round(), 2);
    assert!(game.take_reset());
    assert!(game.can_respawn(2));
    assert_eq!(game.entries()[0].frags, 2);
}

#[test]
fn arena_match_ends_at_the_round_limit() {
    let mut game = arena(2, 2);
    let mut now = go_live(&mut game);
    game.record_kill(2, Some(1));
    game.step(now);
    now += game.recipe().countdown_ms;
    game.step(now);
    game.record_kill(2, Some(1));
    game.step(now);
    assert_eq!(game.phase(), Phase::Ended);
    assert_eq!(game.winner(), Some(Winner::Player(1)));
}

#[test]
fn only_team_mode_assigns_teams() {
    let mut game = Match::new(Recipe::preset(Mode::Arena).with_limits(600, 3), 0);
    let mut team = Match::new(Recipe::preset(Mode::Team), 0);
    team.add_player(9, "x");
    assert_eq!(team.team_of(9), 1);
    for id in 1..=2 {
        game.add_player(id, "p");
    }
    go_live(&mut game);
    assert_eq!(game.team_of(1), 0);
}

#[test]
fn json_carries_rules_and_rounds() {
    let mut game = arena(2, 3);
    let live = go_live(&mut game);
    game.record_kill(2, Some(1));
    game.step(live);
    let json = game.to_json();
    assert!(json.contains("\"loadout\":\"full\""));
    assert!(json.contains("\"rounds\":1"));
    assert!(json.contains("\"round\":1"));
}

#[test]
fn arena_round_drains_after_the_round_clock_and_never_ends_the_match_on_time() {
    let mut game = arena(2, 3);
    let live = go_live(&mut game);
    let round = game.recipe().round_ms;
    game.step(live + round - 1);
    assert!(!game.draining());
    assert_eq!(game.remaining_ms(), Some(1));
    game.step(live + round);
    assert!(game.draining());
    assert!(game.to_json().contains("\"drain\":true"));
    game.step(live + 20 * round);
    assert_eq!(game.phase(), Phase::Live);
    game.record_kill(1, Some(1));
    game.step(live + 20 * round);
    assert_eq!(game.phase(), Phase::Countdown);
    assert!(!game.draining());
}

#[test]
fn accuracy_counts_only_live_shots_and_never_exceeds_shots() {
    let mut game = ffa(600, 10);
    game.record_shot(1);
    assert_eq!(game.entries()[0].shots, 0);
    go_live(&mut game);
    game.record_shot(1);
    game.record_shot(1);
    game.record_hit(1);
    game.record_hit(1);
    game.record_hit(1);
    assert_eq!((game.entries()[0].shots, game.entries()[0].hits), (2, 2));
    assert!(game.to_json().contains("\"shots\":2,\"hits\":2"));
}

#[test]
fn arena_late_joiners_watch_until_the_next_round() {
    let mut game = arena(2, 3);
    let live = go_live(&mut game);
    game.add_player(9, "late");
    assert!(!game.can_respawn(9));
    assert_eq!(game.phase(), Phase::Live);
    game.record_kill(2, Some(1));
    game.step(live);
    assert_eq!(game.phase(), Phase::Countdown);
    let now = game.recipe().warmup_ms + 2 * game.recipe().countdown_ms + 10;
    game.step(now);
    assert_eq!(game.phase(), Phase::Live);
    assert!(game.can_respawn(9));
}

#[test]
fn arena_round_ends_when_the_last_opponent_leaves() {
    let mut game = arena(2, 3);
    let live = go_live(&mut game);
    game.add_player(3, "third");
    game.remove_player(2);
    game.step(live);
    assert_eq!(game.phase(), Phase::Countdown);
    assert_eq!(game.entries()[0].rounds, 1);
}

#[test]
fn arena_deaths_on_the_same_tick_are_a_drawn_round_in_either_order() {
    for (first, second) in [(1, 2), (2, 1)] {
        let mut game = arena(2, 1);
        let live = go_live(&mut game);
        game.record_kill(first, Some(first));
        game.record_kill(second, Some(second));
        game.step(live);
        assert_eq!(game.phase(), Phase::Countdown);
        assert!(game.entries().iter().all(|entry| entry.rounds == 0));
        assert_eq!(game.winner(), None);
    }
}

#[test]
fn ready_votes_are_ignored_while_the_match_is_live() {
    let mut game = ffa(600, 1);
    let start = go_live(&mut game);
    game.set_ready(1, true);
    game.set_ready(2, true);
    assert!(game.entries().iter().all(|entry| !entry.ready));
    game.record_kill(2, Some(1));
    game.step(start + 16);
    assert_eq!(game.phase(), Phase::Ended);
}

#[test]
fn team_match_without_an_opponent_returns_to_warmup_and_rebalances() {
    let mut game = Match::new(Recipe::preset(Mode::Team).with_limits(600, 10), 0);
    for id in 1..=3 {
        game.add_player(id, "p");
    }
    let live = go_live(&mut game);
    game.remove_player(2);
    game.step(live + 16);
    assert_eq!(game.phase(), Phase::Warmup);
    game.step(live + 32);
    assert_ne!(game.team_of(1), game.team_of(3));
}

#[test]
fn json_carries_the_outfit_and_drops_unknown_values() {
    let mut game = Match::new(Recipe::preset(Mode::Practice), 0);
    game.add_player(1, "a");
    assert!(game.to_json().contains("\"look\":null,\"color\":null"));
    let version = game.version();
    game.set_outfit(1, Outfit::new(Some(3), Some(5)));
    assert!(game.version() > version);
    assert!(game.to_json().contains("\"look\":3,\"color\":5"));
    game.set_outfit(1, Outfit::new(Some(8), Some(6)));
    assert_eq!(game.entries()[0].outfit, Outfit::default());
}

#[test]
fn arena_starts_over_when_the_last_opponent_leaves_between_rounds() {
    let mut game = arena(2, 3);
    let live = go_live(&mut game);
    game.record_kill(2, Some(1));
    game.step(live);
    assert_eq!(game.phase(), Phase::Countdown);
    game.remove_player(2);
    game.step(live);
    assert_eq!(game.phase(), Phase::Warmup);
    assert_eq!((game.round(), game.entries()[0].rounds), (0, 0));
}

#[test]
fn the_leader_wins_overtime_when_the_last_rival_leaves() {
    let mut game = ffa(60, 0);
    game.add_player(3, "Cy");
    let start = go_live(&mut game);
    game.record_kill(3, Some(1));
    game.record_kill(3, Some(2));
    game.step(start + 60_000);
    assert_eq!(game.phase(), Phase::Overtime);
    game.remove_player(2);
    game.step(start + 60_020);
    assert_eq!(game.winner(), Some(Winner::Player(1)));
}

#[test]
fn a_team_keeps_the_frags_of_a_player_who_leaves() {
    let mut game = Match::new(Recipe::preset(Mode::Team), 0);
    for id in 1..=4 {
        game.add_player(id, "p");
    }
    go_live(&mut game);
    game.record_kill(2, Some(1));
    game.remove_player(1);
    assert_eq!(game.team_score(1), 1);
}

#[test]
fn a_kill_by_someone_who_left_costs_the_victim_nothing() {
    let mut game = ffa(600, 3);
    game.add_player(3, "Cy");
    go_live(&mut game);
    game.remove_player(1);
    game.record_kill(2, Some(1));
    assert_eq!((game.entries()[0].frags, game.entries()[0].deaths), (0, 1));
}

#[test]
fn arena_always_has_a_round_limit() {
    assert_eq!(Recipe::parse("arena", 300, 0).frag_limit, 5);
    assert_eq!(Recipe::parse("ffa", 300, 0).frag_limit, 0);
}

#[test]
fn a_player_in_an_unknown_team_is_not_sound() {
    let mut game = ffa(600, 3);
    assert!(game.is_sound());
    game.entries[0].team = 3;
    assert!(!game.is_sound());
}
