# Phase 7 — Bots that play like humans

Gate: a bot cannot be told apart from a human by how it moves, faces, aims and uses the map, and a hard bot beats the current hard bot in at least 80% of duels. Bots get no ability a human does not have.

## What is wrong today

| Problem                                                        | Where                                                | Effect                                                                                                                                                                   |
| -------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bots run backwards                                             | `bot.js` `applyAiming`: `facingLeft = dx < 0`        | Facing is set from the target position on every tick, independent of the movement keys. A bot runs right while facing and shooting left. A human pressing D turns right. |
| Facing flips without the aim mirror                            | same                                                 | Humans flip through `updateFacingDirection`, which mirrors `aimAngle` (`π − aim`). Bots snap the angle instead, so the gun jumps on a turn.                              |
| Aim is written directly                                        | `bot.js:424`, `applyAiming`                          | Aim moves a fraction of the error per tick with no speed cap, and fire jitters the angle for one shot then restores it. No human input can do either.                    |
| Floor triggers jumps, stuck counter tracks motion not progress | `bot.js` pre-jump probe, `checkStuck`                | Repeated hops in place, failed crawlspaces, shelves never reached (from the headless probe report, revision `19a1d2f`).                                                  |
| Crouch only near "drop" waypoints                              | `shouldDropDown`                                     | Bots never crawl under low ceilings.                                                                                                                                     |
| No double jump, no speed-jump chain                            | `applyMovement` fixed `JUMP_COOLDOWN_FRAMES` lockout | The lockout throws away the landing window where the kernel grants a double jump (countdown 5–10) and breaks speed-jump chains.                                          |
| Online `autobot` is a different controller                     | `main.js` autobot adapter                            | Runs at frame cadence with no navigation context. Must share one controller with offline bots.                                                                           |

## Rule zero: the bot is a keyboard

The bot never writes player state. Each tick it emits one `InputFrame`, the same structure the human input path produces, and the same function applies it.

```ts
interface InputFrame {
    left: boolean
    right: boolean
    up: boolean
    down: boolean
    aimLeft: boolean
    aimRight: boolean
    aimDelta: number
    fire: boolean
    weaponSwitch: number
    weaponScroll: number
}
```

- `applyInputFrame(player, frame)` is extracted from `main.js` (`processAimInput`, `updateFacingDirection`, `processFiring`, weapon switch) and used by humans, offline bots and `autobot`.
- Facing comes only from `updateFacingDirection`. Bots hold `aimLeft`/`aimRight` only when no horizontal movement key is held, or when it agrees with the movement key. Result: a moving bot always faces where it runs. To shoot behind, it must stop, turn, or reverse, exactly like a human.
- `aimDelta` per tick is capped at the human limit (`KEY_AIM_SPEED`, or the measured p99 mouse speed from human traces, whichever the humanizer is modelling).
- A test asserts that no code under `bot/` assigns `facingLeft`, `aimAngle`, `x`, `y`, `velocity*`, `ammo` or `currentWeapon`.

## Architecture

```
Perception ──► Brain (goal + combat intent) ──► Planner (nav graph route) ──► Executor (edge input scripts)
                                                                                       │
                                     Combat (aim target, fire, weapon) ────────────────┤
                                                                                       ▼
                                                                  Humanizer ──► InputFrame ──► applyInputFrame
```

- **Perception.** The whole 640×480 map is always on screen, so seeing every player is fair. Bots get positions as the renderer shows them (snapshot-interpolated online), health only for themselves, item state only as drawn. Reaction delay is applied here: the brain sees the world as it was `reactionTicks` ago.
- **Brain.** Picks a goal each think: engage at a chosen range, chase, take an item, retreat to health, hold a sightline. Utility scores with weights from `BotParams` (tuned below).
- **Planner.** Dijkstra over a per-map traversal graph (below). Commits to a route until it is superseded, expires, or the executor reports failure.
- **Executor.** Owns movement keys. Plays the certified input script for the current edge, tracks progress against the predicted path, replans on divergence.
- **Combat.** Owns aim, fire and weapon choice. It can request a stop or a turn from the executor when the best shot is behind.
- **Humanizer.** Shapes the final frame: key press durations, aim curves with overshoot and correction, reaction jitter, occasional hesitation. All parameters come from recorded human play.

## Traversal graph (built once per map)

1. **Nodes.** Standing spans and crouch spans found by stepping the real kernel (`physics_core` through WASM) over every tile column.
2. **Edges.** For each pair of nearby spans, try a library of input scripts from each span's entry points with a few start speeds: walk, brake, walk off, crouch-walk, jump, jump with air steer, double jump (land, then press W when the countdown is in 5–10), speed-jump chain (repeat same-direction jumps, up to 6), crouch slide under a lip. Keep a script if it lands on the target span in every perturbed replay (start x ±4 px, start vx ±0.5).
3. **Edge record.** Input script, ticks, required start state (speed range, grounded, countdown), landing span, landing tick window.
4. **Cache** by hash of map bricks + physics version. Built in a Web Worker; bots fall back to today's heuristics for the first few hundred ms.

Needed in the kernel: `WasmPlayerState.export_full` / `import_full` including `last_was_jump`, `speed_jump_dir` and the caches, so rollouts start from the exact live state. Today's export omits them, which is why the probe had to replay the input prefix.

## Hill climbing

Three layers, each a plain hill climber with restarts. Everything runs headless and deterministic (seeded RNG per bot, fixed 20 ms tick).

### 1. Edge timing (offline, per map)

- State: an edge's input script as a list of `(tick, key, down)` events.
- Neighbours: shift one event ±1/2/4 ticks, lengthen or shorten a hold, add or drop one air-steer tap, swap jump for double jump.
- Score, compared lexicographically: lands in every perturbed replay → landing margin (px from span edges) → fewer ticks.
- Accept strictly better moves, allow up to 8 sideways moves on plateaus with a visited set, 6 random restarts from the library scripts, budget 2,000 rollouts per edge.
- Output is baked into the graph cache. Live play only replays certified scripts, so the per-tick cost is a table lookup.

### 2. Live repair (online, small)

When the executor diverges (knockback, a blocked landing), run at most 24 rollouts spread over a few ticks from the exact live state: mutate the current script's next events, keep the best that reattaches to the route. If none does, mark the edge bad for 120 ticks and replan.

### 3. Behaviour tuning (offline, the big loop)

- State: a `BotParams` vector of about 40 numbers. Utility weights, preferred engagement range per weapon, retreat health, item greed, strafe and dodge timing, aim lead, humanizer distributions.
- Neighbours: perturb 1–3 parameters by a Gaussian step scaled to each parameter's range. Step size adapts (1/5 success rule).
- Fitness, evaluated on 64 seeded matches per candidate:
    - **Skill:** win rate in 2-minute duels against the current champion and a frozen pool of past champions (avoids cycles), on `crucible`, `spire` and a pickup test map.
    - **Traversal:** pursuit success and time on the fixture suite (flat, crawl, shelf, gap, one-way drop, sealed divider).
    - **Humanness penalty:** distance between bot and human feature distributions (next section).
    - Fitness = skill + traversal − λ · humanness, with hard rejects for any repeated-hop loop or any rule-zero violation.
- Accept a candidate only if it beats the champion with 95% confidence (sequential test, stop early on clear losses). Restart from the best three champions when 50 candidates in a row fail.
- Holdout: seeds 2000–2031 and mirrored maps stay sealed until a champion is chosen.
- Difficulty is not a separate search. Easy, medium and hard are the same champion with humanizer and reaction settings moved along the human skill range (slower reaction, wider aim error, worse item timing). Same routes, same moves, same rules.

## Human likeness

- **Recorder.** `?record=1` records every player's keys, fire, pitch and state per tick; F9 saves `raster-record-<map>-<time>.json`. `node botlab/human.mjs <file or folder> [map]` compares the human streams with a fresh bot match. Ask Evgenii (and anyone else) for 20–30 minutes of matches against bots on both maps.
- **Features per 1 s window:** key press durations, presses per second, time between direction reversals, facing flips per second, aim angular speed and acceleration profile, overshoot on target acquisition, reaction time from target appearing to first aim move, jump usage (single/double/chain ratio), crouch use, fire burst lengths, weapon switch rate, distance kept per weapon, time standing still.
- **Distance:** per-feature two-sample KS statistic, averaged. Target ≤ 0.1.
- **Discriminator gate:** a logistic regression trained on 70% of windows, tested on 30%. Gate: AUC ≤ 0.60 (close to a coin flip) for each difficulty against human windows of similar skill.
- **Blind test:** Evgenii plays 10 rounds where an opponent is either a bot through `autobot` or a recorded human replay and guesses which. Gate: no better than 60% correct.

## Combat that uses the whole game

- Weapon choice from expected damage per second at the current range, ammo, splash risk to self, and time to switch.
- Projectile leading from the target's observed velocity; grenade and rocket aimed at the floor near grounded targets.
- Turning to shoot obeys rule zero: stop-and-turn, back-pedal by releasing keys, or jump-turn in the air (air steering allows facing changes while drifting).
- Rocket jump only as a certified edge, only with health margin ≥ 40 after self damage and a verified landing.
- Dodging: side-step or jump when an incoming projectile's predicted path crosses the bot within its reaction window.
- Item timing: remembers when it saw an item taken and returns near respawn time.

## Slices

| Slice | Build                                                                                                             | Gate                                                                                                                   |
| ----- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 7.1   | `InputFrame` + shared `applyInputFrame`; bots emit frames; facing follows movement; aim speed capped              | Rule-zero test passes. In 1,000 ticks of bot play, 0 ticks with a horizontal key held opposite to facing               |
| 7.2   | Headless bot lab (`tools/botlab`): fixtures, seeded matches, trace replay, `?record=1` recorder                   | Fixture results reproduce byte for byte on two runs                                                                    |
| 7.3   | Kernel full state export/import; traversal graph builder with the script library; executor with progress watchdog | Flat, crawl, shelf, gap, drop all reached 98% within 10 s; sealed divider switches to patrol in 90 ticks, no hop loops |
| 7.4   | Edge timing hill climb; double jump and speed-jump chains in the library; live repair                             | Shelf and multi-step climbs p95 ≤ 1.75× the best human witness; double jump used where it saves time                   |
| 7.5   | Brain, combat and humanizer on `BotParams`; behaviour hill climb with champion pool                               | New hard beats old hard ≥ 80%; humanness KS ≤ 0.1                                                                      |
| 7.6   | Same controller drives online `autobot`; tick-indexed inputs; 1, 4, 8 bot profiling                               | 8 bots ≤ 1 ms p95 per tick; discriminator AUC ≤ 0.60; blind test ≤ 60%                                                 |

## Status (implementation in PR 31)

Done:

- Rule zero everywhere: facing comes only from left/right movement keys for humans, bots and the server (`room.rs` `facing_from_keys`, aim mirrored into the facing half-plane). Arrow Left/Right no longer aim. Up/Down only pitch.
- `InputFrame` in `game/input.js`, one `World.applyInput` + `World.fire` path for the local player, bots and prediction.
- Kernel `rollout()` in WASM (5 floats per tick) used by the graph builder, the executor's live verify/repair and the evasion search.
- Route graph: standable nodes, walk edges, air edges from a script library (single, double, speed-jump chains, mid-air switch, crouch landings), certified under position/velocity noise, trap nodes marked. Baked per map with `npm run bots:bake` into `public/maps/<map>.nav.json` after an edge-timing hill climb (crucible improved 370 of 624 jumps). Restore takes ~15 ms vs ~900 ms to build.
- Executor: brakes by coasting like a player instead of tapping the opposite key (that dither caused ~18 facing flips per second; now ~1 per second), live repair by shifting key changes, hop chains.
- Brain/combat/humanizer on `BotParams` (`bot/params.js`, difficulty overrides, `bot/tuned.json`), reaction delay through a perception buffer, minimum-jerk aim motor, lead errors, held fire on spray weapons, splash shots around cover, projectile evasion via rollouts.
- Item spawns on crucible and spire; a step brick in spire's bottom-right pocket (it trapped players).
- Headless lab (`apps/client/botlab`): `bots:pursuit` fixtures (all reachable fixtures 8/8, 0 failures, 0 loops), `bots:duel`, `bots:tune` (behaviour hill climb vs a champion pool with fresh seeds each round and held-out validation), `human.mjs` report.
- Online `autobot` steps once per simulation tick instead of once per rendered frame.
- Cost: 8 bots ≈ 0.09 ms mean, ≤ 0.4 ms p99 per tick headless.

Open:

- Humanness gates need Evgenii's recordings (`?record=1`, F9). Until then features are only compared bot vs bot.
- Rocket jumps are not used: self damage kills at current constants.
- Bots never crouch outside crawl spaces; real recordings will show whether humans do.
