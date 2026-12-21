# Phase 11 — Visual performance baseline and quality profiles

Gate: every later visual phase can be measured against committed numbers and switched on and off from the URL.

## Benchmark

`/?bench=<scenario>&seed=1` replaces the game with a scripted scene, then prints the result as JSON (on the page, in the console and in `window.__benchResult`). It lives in `src/bench/` and loads only when the parameter is present.

| Scenario      | Scene                                                                  | Frames |
| ------------- | ---------------------------------------------------------------------- | ------ |
| `empty`       | One idle player, so the HUD and camera have a subject                  | 600    |
| `moving`      | 8 players running, jumping and crouching                               | 900    |
| `firing`      | 8 players, each holding the trigger on a different weapon              | 900    |
| `projectiles` | 8 players on launchers, topped up to 48 live projectiles               | 900    |
| `explosions`  | 6 explosions at once, every half second                                | 900    |
| `combat`      | 8 seeded bots fighting for 60 simulated seconds                        | 3600   |
| `churn`       | 21 map loads, alternating Spire and Crucible, everyone respawning each | 630    |

- Each frame advances the game by exactly 1/60 s whatever the display does, so frame N is the same scene on every machine. A 120 Hz display plays the scene at double speed.
- Render code reads time from `render/clock.js` and randomness from `render/random.js`. Visual randomness has its own stream and never touches the simulation's.
- `counters` (particles, draw calls, sprites) must be identical between two runs of the same seed. `npm run bench` fails if they are not.
- The first 60 frames warm up and are not measured.
- `&frames=` shortens a run, `&view=1` plays the scene without measuring.

## What the times mean

- `frameMs` is all the work for one frame, end to end: simulation is excluded, then `players` (rigs), `effects`, `camera`, `hud`, `draw` (Pixi building and submitting) and `gpuWait`.
- `gpuWait` reads one pixel back, which blocks until the GPU has finished. In a real match the CPU and GPU overlap and nothing is read back, so `frameMs` is an upper bound to compare runs with, not a predicted frame rate.
- `longFrames` counts frames whose `frameMs` is over 8.3 ms and 16.7 ms.
- `intervalMs` is the time between displayed frames and is capped by the display's refresh rate.
- `mapReadyMs` runs from the start of a map bake until the frame after the new map is drawn.
- `allocatedKB` is JS memory allocated per frame by simulation and rendering together.
- Heap readings need the bench script, which forces a full collection first.

## Running it

```sh
npm run bench -w @game/client                       # headless, software rendering
npm run bench -w @game/client -- --hardware         # opens a window, uses the GPU
npm run bench -w @game/client -- --hardware --compare bench/baseline.hardware.json
```

It builds the client and serves the production build. Other options: `--scenarios a,b`, `--query "theme=wizard&fx=-lights"`, `--channel chrome`, `--out file.json`. Needs Playwright, like `lab:shots`. Software and hardware numbers are never comparable with each other, and hardware numbers only with the same machine, viewport and pixel ratio.

## Quality

`render/quality.js` is the one place that parses quality settings. Render code reads the live `quality` object: `quality.fx.lights`, `quality.maxParticles`.

- `?quality=low|high|ultra`, default `high`. The dev panel's Quality row switches live and is saved; the URL wins over the saved choice.
- `?fx=-lights,-smoke` turns single effects off, `?fx=lights` turns them on over the profile.
- `high` looks exactly like the game did before this phase. `low` drops the light glows and halves the particle cap. `ultra` equals `high` until a later phase gives it something.
- A later phase adds its flag to every profile in `PROFILES` and checks it where the effect is made.

## Lab

- Speed slider (0.1x–1x), pause (`p`) and frame step (`.`, 1/60 s) drive the character strip and the scene together.
- The scene picker plays any benchmark scenario under the header with a fixed seed. `?scene=firing&seed=7` links to one.
- In slow motion a scene shows the same frames for longer. Trails and beams are emitted per frame, so rendering extra in-between frames would change how they look.
