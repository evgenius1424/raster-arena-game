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

- `Mode::rules()` in match_rules is the one source for per-mode rules: loadout (`default`, `lance`, `full`), instakill, pickups, friendly fire (always off), rounds. They go to clients in the match JSON under `rules`.
- Lance Arena: spawn with only the Lance (rail) and infinite ammo, any hit from another player kills, no pickups (items held inactive).
- Duel: FFA scoring, 10 min clock, no frag limit; the HUD shows you vs the opponent when exactly 2 players.
- Team Deathmatch: teams alternate on join (red 1, blue 2), team score = sum of frags, team kills cost a frag and deal no damage, players are recoloured with the red and blue skins, bots ignore teammates.
- Arena: full loadout and 100 armor, no pickups, one life per round. The last player standing wins the round; the frag limit is the round limit (5). Between rounds the 3 s countdown runs again with "Round N"; frags carry over, rounds count wins.
- `physics_core::PlayerState` gained `team` and `one_shot`; `game_sim::apply_damage` and the JS `Player.takeDamage` read them. The JS side reads `Match.rules`, `Match.teamOf`, `Match.canRespawn`.
- Not done: round timeout with health drain in Arena, team Arena, stronger team colours than the skin tint.

## 10.4 — Front end

> Replaced by the command palette in `ui/menu/` (cmdk). The opening screen is a live demo fight, and theme and map swap without a reload.

- Opening the game drops you straight into a Practice FFA match with 2 bots. A title strip at the bottom shows Play, Play with friends and the key hints; it goes away on Play, any movement key or Esc.
- Esc opens the Play hub over the live match: brand, the current recipe, Resume, and tiles for Play with friends, Practice and Settings. Esc goes back one screen, then closes.
- Practice: mode cards with one-line blurbs, map cards with thumbnails drawn from `/maps/<id>.txt` and recommended player counts, bots +/-, Start (restarts the local match and syncs `?mode=`, `?mapfile=`, `?bots=`).
- Play with friends: name, mode and map, "Create match and copy link". Inside a room: connection status, link box, players, mode cards for the owner, End or Leave.
- Settings: name, theme, volume, controls.
- Code: `ui/menu.ts` (screens), `ui/title.ts` (title strip), `ui/overlay.ts` (shell, scoreboard, Esc handling).

## 10.5 — Lobby and automatic transport

- The Rust server has `GET /health` (CORS open): `{ ok, open, players, maxPlayers }`. `open` is false when `GAME_SECRET` is set, because friends links carry no ticket.
- `net/lobby.js` probes it 3 times (1.5 s timeout each) and keeps the best ping. `chooseTransport(probe, preference)`:
  - `auto`: the server when it is reachable, open and answers within 150 ms, otherwise the creator's browser hosts.
  - `server`: the server when usable, otherwise the browser host. `p2p`: always the browser host.
- The Play with friends screen shows the choice under Connection (Auto with the probed result, Server with its ping or "offline", Your browser hosts) and remembers it in `localStorage` (`ra-transport`).
- Links: a server match is `/?join=CODE&via=server`, a browser-hosted match is `/?join=CODE`, so old links still work. The creator's own URL carries `mode` and `mapfile`.
- Server rooms are named `friends-CODE`. The first player in the room is the owner. When they arrive alone and the room's recipe differs from their URL, they send the recipe with `MSG_MATCH_CMD`; a refresh in a running match never resets it.
- Host handover: when a browser host leaves, each guest re-probes and, if the server is usable, rejoins `friends-CODE` on the server with the same mode and map, and the URL switches to the server link. A guest whose browser-host join fails tries the same server room. Without a usable server the guest sees "The host left the match."
- Connection status: "Connected · direct/relayed/server · N ms". The hub tile says Hosting, Joined or On server.
- Not done: bots filling empty slots (bots run only in the browser today), spectators, choosing the transport by expected player count, and moving a running match without a short reconnect.

## 10.6 — Leftovers

- Arena rounds last 90 s (`Recipe::round_ms`). After that the round goes to overtime: every alive player loses 10 health a second (armor first) until one is left; a drain death counts as a self-kill. The match itself has no clock, only the round limit. The HUD shows "Overtime" and a banner.
- Accuracy: `Entry.shots` / `Entry.hits` count only while scoring. The server and browser host count `WeaponFired` events as shots and at most one hit per attacker per tick (self-damage and drain excluded); local play does the same through `Match.recordShot` / `Match.recordHit`. The end screen has an Accuracy column and a "Sharpshooter" award (best accuracy with at least 10 shots), replacing frags-per-death.
- Slow motion: when a local match ends on a frag, the simulation runs at 25% speed for 1.2 s and eases back over 0.6 s. Online matches skip it, because the host's clock can't slow down for one player.
- Arena spectating: a player who joins mid-round is marked out and watches until the next round (the sim spawns them dead, local bots too). If a player leaves mid-round, the round is checked again, so the last one standing still takes it. Full-room spectators are not done: a joiner to a full room is still told the match is full.
- Online bots: the match owner's browser runs bot players as extra network clients (`net/botPeers.js`). Each bot has its own `NetworkClient`, predicted `Player` and `Bot` brain, so it plays exactly like a remote human and the host or server needs no bot code. In a browser-hosted match they join through an in-page link (`hostSession.addLocalPeer`); on the server each opens its own WebRTC connection. The owner sets "Bots fill empty slots: up to N players" in the friends screen (`?fill=N`); bots join or leave each second to keep the total at N as friends come and go (at most 6 bots), and they ready up on their own. Bots leave if the owner leaves.
