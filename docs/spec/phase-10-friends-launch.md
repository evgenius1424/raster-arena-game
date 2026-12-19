# Phase 10 — Friends launch: modes, match flow, menus, HUD

Research and full UX plan: https://claude.ai/artifact/Tt2nWgs6CNyzZpqrBJxUtE

Product decisions (2026-12-19): friends launch first, no accounts, 2 bots for a solo player, the VPS can run an always-on server. Public quick match is out of scope for now.

## 10.1 — Match core

- `crates/match_rules`: one rules engine with no dependencies. `Recipe` (mode + time limit + frag limit + phase lengths) and `Match` (phases, scores, teams, winner). Modes: `practice`, `ffa`, `duel`, `team`, `lance`, `arena`.
- Phases: warmup (20 s once 2+ players, or everyone ready) → countdown (3 s, inputs frozen) → live → overtime on a tied clock (next frag wins, 2 min cap, then a draw) → ended (15 s, inputs frozen) → warmup again. Practice is always live with no clock.
- Scoring only counts in live and overtime. A suicide costs the victim a frag; a team kill costs the attacker a frag.
- `game_sim::Sim` owns a `Match`, counts kills from its own damage events, freezes inputs while frozen, respawns everyone when a match goes live. It sends `MSG_MATCH` (0x8a + JSON) whenever the state changes and once a second (the server path drops unreliable packets).
- The local bot game uses the same engine through `WasmMatch` in `@game/wasm`; `game/match.js` is a thin adapter for both local and online.
- Defaults: FFA 8 min / 25 frags, Duel 10 min, Team 10 min / 50, Lance 5 min / 30, Arena 15 min / 5.
- URL: `?mode=ffa&time=40&frags=4` sets the mode and overrides limits (seconds, frags) for the local match and for a hosted P2P match. `?bots=` now defaults to 2.

Gate: FFA ends at the frag limit locally, in a browser-hosted match and on the server; host and guest show the same clock.

## 10.2 — Match flow and HUD

## 10.3 — Modes

## 10.4 — Front end

## 10.5 — Lobby and automatic transport
