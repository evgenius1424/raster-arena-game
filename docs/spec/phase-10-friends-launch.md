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

- `ui/matchHud.ts`: top-centre module, centre banners, an event line under the crosshair and the end screen. All DOM over the canvas, styled from `ThemePack.ui`.
- Top module per state: warmup (starts-in clock, ready count, "Press R when ready"), FFA and Lance (clock, rank, your frags vs leader or your lead, frag limit), Duel (you vs opponent either side of the clock), Team (red and blue scores with bars towards the limit), sudden death. Hidden in Practice, the countdown and the end screen.
- Clock turns amber under 60 s and red with a pulse under 10 s; "1 minute left" banner and a tick every second for the last 10 s.
- Countdown 3-2-1 then "Fight"; "Sudden death · Next frag wins"; lead taken / lost and "You fragged X" on the event line.
- End screen: winner, up to 3 awards from the scores (Top fragger, Untouchable, Sharpest), the table, rematch vote count and next-match clock. Everyone voting R skips straight to the countdown; ready votes clear when a match goes live.
- `MSG_MATCH_CMD` (0x05) client → host/server: ready (any player) and recipe (only the first player still in the match). Local bots are always ready.
- New theme sounds: `countdownTick`, `fight`, `clockWarn`, `readyUp`.
- Not done: slow motion on the final frag and a camera move to the winner; awards that need shot stats (accuracy, longest Lance hit).

## 10.3 — Modes

## 10.4 — Front end

## 10.5 — Lobby and automatic transport
