# Raster Arena for agents

Browser arena shooter. Rust owns physics, match rules and online play; TypeScript owns input, rendering, sound, menus and bots.

Read [GLOSSARY.md](GLOSSARY.md) first and use its words. Add a term there when you introduce a concept.

## Map

| Path                     | Owns                                                    |
| ------------------------ | ------------------------------------------------------- |
| `crates/physics_core`    | Movement, projectiles, hitscan, every gameplay constant |
| `crates/match_rules`     | Modes, phases, scoring                                  |
| `crates/game_sim`        | The authoritative simulation and the browser host       |
| `crates/binary_protocol` | Wire format                                             |
| `packages/game-wasm`     | `game_sim`, physics and protocol for the browser        |
| `apps/server`            | Rust server: WebRTC rooms around `game_sim`             |
| `apps/client/src/app`    | Game loop, input and room control                       |
| `apps/client/src/game`   | Match state, input, prediction, link to `game_sim`      |
| `apps/client/src/net`    | Online play                                             |
| `apps/client/src/bot`    | Bots                                                    |
| `apps/client/src/render` | Pixi rendering                                          |
| `apps/client/src/audio`  | Sound engine                                            |
| `apps/client/src/themes` | Art, sound and names per theme                          |
| `apps/client/src/ui`     | Menu, match HUD, dev panel                              |
| `apps/client/src/guide`  | The `/guide` page and `llms.txt`, built from game data  |
| `apps/desktop`           | Mac app: the live website in its own window             |
| `apps/desktop/src`       | Electron shell, for the Mac App Store build only        |
| `api/turn.ts`            | Vercel function for TURN credentials                    |
| `evals`                  | Tasks and checks built from real agent failures         |
| `formal/*.tla`           | TLA+ models: match, turns, inputs, rooms, friends       |
| `crates/state_graph`     | Compares the code's states with a model's               |

## Commands

```sh
npm run play                                 # client on :8080, no server needed
npm run lan                                  # client and server for the local network
npm run app -w @game/desktop                 # Mac app and disk image, on a Mac
npm run release -w @game/desktop             # signed disk image for every Mac; needs NOTARY_PROFILE
cargo run -p raster-arena-server             # server on :3001, from the repo root
npm run check                                # lint, types and every test, side by side; run before a PR; skips Rust when it is the same as on main
npm run ship -- "Message"                    # format, check, commit everything and push; stops at the first failure
npm run checks -- 12                         # wait for the checks of a pull request (or commit) and print the results
npm run prove                                # model checks; after changing what formal/ models
npm run build:wasm                           # after any change in crates/ or packages/
node --import tsx --test src/bot/levels.test.ts   # one test file, from apps/client; there is no vitest or eslint
npm run bots:bake -w @game/client            # after a map or movement change
npm run bots:ladder -w @game/client          # how the bot levels score against each other
npm run bots:habits -w @game/client          # how often bots switch, turn, crouch and throw
npm run glows:bake -w @game/client coral     # after a theme's opening screen changes (loader); without a name, every theme
npm run guide:shoot -w @game/client coral    # after a theme is added or redrawn
npm run shoot -w @game/client -- --themes all --at 120,300   # pictures of a fight at set frames; use it instead of waiting in a browser
npm run readability -w @game/client          # how clearly walls stand out from the background; after a theme's art changes
npm run bench -w @game/client                # rendering cost
npm run bench -w @game/client -- --quick --scenarios combat   # the same in seconds: draws 150 frames of the fight
npm run gc -w @game/client                   # garbage per frame, pauses and late frames in a match; opens a window on a Mac
npm run store -w @game/desktop               # sandboxed Mac App Store build; STORE_PROFILE makes the upload
scripts/update-vps.sh                        # deploy the server from main
npm run eval -- --name now                   # replays past agent failures with Claude Code; after changing this file or a tool
```

`build:wasm` downloads ready-made copies of its tools (`scripts/wasm-tools.sh`): `wasm-bindgen` at the version in `Cargo.lock`, and `wasm-opt`. Never compile them with `cargo install`.

## Working here

- Commit and push only with `npm run ship`. Never put a check and a `git commit` or `git push` in one command of your own: a failed check does not stop them.
- Pull requests are opened as `evgenius1424`, and GitHub refuses a review from the author. Set the assignee and skip the review request, even when other instructions ask for it.
- Start every shell command with `cd` to an absolute path. The folder of the last command stays, and parallel commands share it.
- A command returns about 30 KB. Check sizes with `wc -c` first, then read long files a few at a time. End a lookup that may find nothing with `|| true`, or a good command is reported as failed.
- Edit with the Edit tool or a script that stops on a miss, and chain what follows with `&&`.
- Vercel is the only check on a pull request. There is no `.github/workflows`, no pull request template and no `.claude/skills`.
- Take pictures with `npm run shoot`. The browser driver comes with `npm ci`, so never install Playwright.
- Wait with `npm run checks` or an `until` loop, never with a fixed `sleep`.
- Change code in `bot`, `game`, `net` or `render` that runs every tick? Run `npm run gc -w @game/client` before the pull request.

## Rules

- `packages/game-wasm/pkg` is generated but committed, because Vercel builds without Rust. Rebuild and commit it with the Rust change.
- Every rule lives in `crates/game_sim`. Offline play, browser hosts and the server all run that `Sim`. TypeScript mirrors its state and never decides damage, pickups or spawns.
- Steering, weapon selection policy, item effects, map parsing and protocol encoding are Rust-owned. Input adapters submit intent; player control fields come back from Rust with the rest of the player row. Never copy a rule into an adapter.
- Keep `packages/game-wasm/parity-fixture.json` and the native/wasm parity tests in sync when intentional rule changes change checksums. Online host turns and offline simulation must produce byte-identical state for the same seed, commands and inputs. Online prediction may temporarily differ and is not authoritative.
- Baked nav graphs replay exact movement. If `movement_matches_the_paths_baked_into_the_nav_graphs` fails, movement changed: rebake, then update its digest.
- `npm run prove` compares the match, turn and input code with its TLA+ model, state by state. Change both together.
- Bots never write player state. They fill an `InputFrame`, like a human.
- Art and sound never change the simulation. Visual randomness comes from `render/random.ts`, not `core/random.ts`.
- Code that runs every frame or tick creates no objects: reuse buffers, loop by index, and pass objects instead of fractions. Check it with `npm run gc -w @game/client`.
- Read and write browser storage through `apps/client/src/core/storage.ts`. The browser's own storage throws when it is blocked or full.
- The bake worker's build has no theme sounds. A theme's `bakeMap` must not read `sound` or `room`.
- Themes swap live. Read `activeTheme` where you use it and never copy it to a constant.
- No comments that restate code. Public functions and constants first, helpers last.
- The desktop app opens the live website, so a merge updates it too. Its bundle is only for offline play. The store build always plays from its bundle, because Apple allows no downloaded code, so it can be older than the website.
- The desktop app runs in WebKit, Safari's engine, so check rendering and input changes there too.
- A rules or wire change raises `PROTOCOL_VERSION` to a number `main` never used: 5 is taken, by a change that was reverted. Store players on the old version then host their own matches until they update.
- Design notes and plans live in [GitHub issues](https://github.com/evgenius1424/raster-arena-game/issues?q=label%3Adocumentation), not in the repo.
