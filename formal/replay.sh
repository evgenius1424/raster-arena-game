#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
src=../crates/match_rules/src/lib.rs
rustc --edition 2021 --test "$src" -o "$tmp/tests"
"$tmp/tests"
rustc --edition 2021 --crate-name match_rules --crate-type rlib "$src" -o "$tmp/libmatch_rules.rlib"
rustc --edition 2021 replay.rs --extern match_rules="$tmp/libmatch_rules.rlib" -o "$tmp/replay"
"$tmp/replay"
node replay.mjs
cat scroll.rs > "$tmp/scroll.rs"
sed -n '/^fn apply_input_to_state(/,/^fn drain_players(/{ /^fn drain_players(/!p; }' ../crates/game_sim/src/sim.rs >> "$tmp/scroll.rs"
rustc --edition 2021 "$tmp/scroll.rs" -o "$tmp/scroll"
"$tmp/scroll"
