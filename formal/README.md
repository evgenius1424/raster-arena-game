# Raster Arena multiplayer verification

Baseline [a9bdd90](https://github.com/evgenius1424/raster-arena-game/tree/a9bdd9075215f4a9d89f7794f091c5b7781944b4). No production changes.

## Reproduce

From the repository root run `./formal/run.sh`. This requires Bash, Java 21, rustc 1.85, Node 24, curl and shasum. The first run downloads and verifies TLC. Generated logs and the cached jar are ignored by Git. A successful audit includes expected counterexamples.

To run the checks separately, use [tla2tools.jar v1.7.4](https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar) (tested SHA256 936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88).

    TLA_JAR=/absolute/path/to/tla2tools.jar ./formal/check.sh
    ./formal/replay.sh

The second command uses Rust 1.85 rustc and Node 24. It compiles the original match_rules crate directly, runs its tests, exercises the lobby store in memory and extracts the Rust input helper into a two-weapon fixture. No external servers. See traces/replay.log. These are characterization tests. They expect the observed defects and should be inverted as fixes land. check.sh expects clean Base runs and specific violations for deliberately isolated variants. A green run means the audit reproduced. It cannot certify a new build. Each log records the TLC seed, state counts and any counterexample.

## Product rules and evidence

Assumptions for review: retrying an operation preserves accepted state, one session has one active lobby, a team game requires opponents, same-tick drain is simultaneous, and rematch consent begins on the end screen. Changing those policies changes the verdicts.

| Priority and variant | Short trace and evidence | Suggested fix and acceptance test |
|---|---|---|
| High · Match Batch | Two final survivors die on one drain tick. Rust replay with one round to win gives player 2 for deaths 1,2 and player 1 for 2,1. game_sim/src/sim.rs drain_players and record_kills collect then dispatch deaths individually. match_rules/src/lib.rs record_kill calls check_round_end immediately. | Commit all eliminations before adjudicating. Both orders must count both deaths, award no point and replay the round. |
| High · Lobby Replace | Host creates A, guest joins, host repeats create with A. Guest disappears. apps/server/src/store.ts createRoom overwrites the entry. Replayed in Node. | Return the existing room on matching retries. Reject conflicting creates without mutating membership or status. |
| High · Lobby Double | Same session creates two rooms and remains in both. Node replay. joinRoom already enforces exclusivity for new joins. | Check membership on create too. Verify leave and subsequent creation. |
| High · Session Repeat | A second JoinRoom for the same room queues leave before join. A fresh entry can erase scores and move ownership to the next member. packages/server/src/room_manager.rs 108–144, room.rs 227–260 and game_sim/src/sim.rs 131,188–246. | Short-circuit same-room retries and resend state. Keep two players present and assert score, owner and spawn survive. |
| High · Session Prune | Full outbound queue drops actor membership while directory and socket retain it. room.rs 289–323, main.rs 371–397. If the socket survives, inputs go to a missing slot. | Notify the session and clean up the matching room generation. Saturate a channel and check population, routing and reconnection. |
| Medium · Session Reject | Join A then attempt full B. Directory forgets A and main.rs 579–601 leaves current_room pointing at A. Cross-room reachability depends on ticket binding. | Reserve the destination before switching or explicitly clear every reference and notify the client. |
| Medium · Teams Count | Three players red, blue, red. Blue leaves. Rust step keeps Live with two reds. match_rules/src/lib.rs step uses total count. | Pause for rebalance or resolve a forfeit. Require opposition before restarting. |
| Medium · Match Vote | Both players vote during Live. One wins and the next step enters Countdown. Rust replay. set_ready accepts any phase. UI reachability untested. | Accept votes only in warmup or ended. Clear votes on finish and test delayed commands across rounds. |
| Medium · Input Hold and Equal | One scroll applied twice cycles 0→1→0 in the extracted helper. sim.rs 247–254, 348–360, 528–553 retains input and accepts equal sequence numbers. Client main.js 408–428 clears its delta. Duplicate delivery is modeled separately. | Consume deltas once, keep held keys, suppress duplicate sequence numbers while allowing a first packet numbered zero. Test gaps, duplication and reordering. |
| Medium · Lobby Retry | Existing member retries join after the room fills and gets Room is full. Node replay. store.ts 80–90. | Recognize existing membership before capacity validation. Still reject a new player. |

## Boundaries

Each Base model expresses an intended contract. Each variant relaxes one decision to mirror a source path. These are hand-written abstractions, without a refinement proof. Session cases are source-reviewed only. Match replay supplies the lethal events directly. No WebRTC or full simulation integration was run.

- Lobby has two rooms, three sessions and two seats each. It checks exclusivity, unique members, capacity and a host for started rooms. First member inherits host. Rejected requests that leave state unchanged are generally implicit.
- Session has one tracked player and two destinations. Checks agreement at completed operations and score preservation on retries. Other traffic is a full flag. Does not enumerate Tokio queue schedules.
- Match has three players, FFA and Arena, two points to win, abstract clock expiries, positive frags, late joins, votes, reset, overtime and rematch. Weak clock fairness checks eventual exit from countdown and ended. The clock abstracts warmup timeout, so readiness timing is not proven. The Arena model focuses on drain, omitting disconnect adjudication and ordinary projectile order. It does not prove every live match finishes.
- Teams checks four players with smaller-team assignment. Input checks three sequence numbers and at-most-once use, without a delivery guarantee.
- Further work includes actual room actor integration, cross-service lobby/host agreement, peer migration, snapshot ordering, rollback convergence, physics, pickups, negative scoring, practice, duel and lance specifics. No production traffic or deployed version was examined.
