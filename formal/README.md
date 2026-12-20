# Match lifecycle model

`Match.tla` is a bounded TLA+ model of the match rules in `crates/match_rules`: three players, FFA and Arena, two points to win, warmup, countdown, overtime, rematch votes and simultaneous Arena drain deaths.

It checks that scores stay in range and only the ended phase has a winner (`Safety`), that a round is only credited to a survivor (`FairAward`), that the match never stays stuck in countdown or on the end screen (`Progress`), and that no ready vote survives into the end screen (`Ballot`).

Run `./formal/check.sh` with Java 11 or newer. The first run downloads and verifies tla2tools.jar v1.7.4, or set `TLA_JAR` to an existing copy.

The model is a hand-written abstraction with no refinement proof. The regression tests for the bugs it found live next to the code in `crates/match_rules`, `crates/game_sim`, `packages/server` and `apps/server`.
