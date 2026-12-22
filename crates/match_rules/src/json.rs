use std::fmt::Write;

use crate::{Match, Winner};

pub fn encode(game: &Match) -> String {
    let recipe = game.recipe();
    let mut out = String::with_capacity(128 + game.entries().len() * 64);
    let _ = write!(
        out,
        "{{\"v\":{},\"mode\":\"{}\",\"phase\":\"{}\",\"left\":{},\"time\":{},\"frags\":{},\"teams\":{},\"winner\":{},\"score\":[{},{}],\"players\":[",
        game.version(),
        recipe.mode.id(),
        game.phase().id(),
        optional(game.remaining_ms()),
        recipe.time_limit_ms,
        recipe.frag_limit,
        recipe.mode.teams(),
        winner(game.winner()),
        game.team_score(1),
        game.team_score(2),
    );
    for (index, entry) in game.entries().iter().enumerate() {
        if index > 0 {
            out.push(',');
        }
        let _ = write!(
            out,
            "{{\"id\":{},\"name\":\"{}\",\"team\":{},\"frags\":{},\"deaths\":{},\"rounds\":{},\"ready\":{},\"shots\":{},\"hits\":{},\"look\":{},\"color\":{}}}",
            entry.id,
            escape(&entry.name),
            entry.team,
            entry.frags,
            entry.deaths,
            entry.rounds,
            entry.ready,
            entry.shots,
            entry.hits,
            optional(entry.outfit.look),
            optional(entry.outfit.color),
        );
    }
    let rules = game.rules();
    let _ = write!(
        out,
        "],\"round\":{},\"rules\":{{\"loadout\":\"{}\",\"instakill\":{},\"pickups\":{},\"friendlyFire\":{},\"rounds\":{}}},\"eliminated\":{:?},\"drain\":{}}}",
        game.round(),
        rules.loadout.id(),
        rules.instakill,
        rules.pickups,
        rules.friendly_fire,
        rules.rounds,
        game.eliminated(),
        game.draining(),
    );
    out
}

fn optional(value: Option<impl ToString>) -> String {
    value.map_or_else(|| "null".to_string(), |v| v.to_string())
}

fn winner(value: Option<Winner>) -> String {
    match value {
        None => "null".to_string(),
        Some(Winner::Draw) => "{\"draw\":true}".to_string(),
        Some(Winner::Player(id)) => format!("{{\"player\":{id}}}"),
        Some(Winner::Team(team)) => format!("{{\"team\":{team}}}"),
    }
}

fn escape(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for ch in text.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            c if (c as u32) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", c as u32);
            }
            c => out.push(c),
        }
    }
    out
}
