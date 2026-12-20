# Weapon balance audit — December 2026

Baseline: `cde5fb2` (50 Hz simulation, 100 spawn HP, no spawn armor in ordinary modes). This is a first balance pass, not a claim of perfect balance. The goal is a playable starting weapon, a reason to move, distinct range/aim roles, and scarce power weapons. Values below are virtual game mechanics, not real-world weapon specifications.

## Reference games and design decisions

| Reference                                                                                                                                             | Observed design                                                                                                                    | Raster Arena decision                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Quake III Arena manual, Weapons](https://files.replacementdocs.com/Quake_III_-_Manual_-_PC.pdf#page=11)                                              | Small standard kit on every life; find the other weapons and ammunition in the arena.                                              | Gauntlet + Machine on every normal spawn. A death resets the inventory, encouraging acquisition and re-entry.                                     |
| [Xonotic's official beginner guide](https://xonotic.org/guide/)                                                                                       | The blaster has unlimited ammunition, the shotgun is a second spawn tool, and other weapons have different movement/aim tradeoffs. | Retain an unlimited melee fallback plus a usable tracking weapon. Do not copy damage numbers from a 3D game.                                      |
| [Halo Infinite ranked update, February 2023](https://support.halowaypoint.com/hc/en-us/articles/13170516947860-Halo-Infinite-Update-February-15-2023) | Developers explicitly reduced excess map power by changing weapon availability and ammo/respawn rules.                             | Nova/BFG is a limited power pickup rather than a standard spawn weapon; cap ammunition to avoid indefinite stockpiles.                            |
| [Soldat 2 weapon wiki](https://wiki.soldat2.com/index.php?title=Weapons)                                                                              | 2D counterexample: players select a primary and secondary on respawn; range and playstyle determine suitability.                   | Keep an equal full-kit mode (Arena) for immediate fights, not as the ordinary deathmatch economy. No single shooter model is universally correct. |

## Baseline quantitative audit

Theoretical damage per second is nominal damage per shot divided by the fire interval (ticks × 20 ms). It assumes perfect hits, no armor, no movement, no projectile travel, no quad, and no reload beyond cooldown. It is not expected damage per second or measured combat TTK. The shotgun is particularly deceptive: each of its 11 pellets receives `min(120, floor(5000 / distance))` additional damage, where distance is to the impact point, not the target center. A perfect point-blank volley can total 1,397 damage; even a few pellets can kill. It also has an 800 px range on a 640 px wide map. In practice the local JS path applies rocket/grenade/BFG direct damage **and** explosion damage, while authoritative Rust uses splash only. The old explosion curve could jump at boundaries and retain damage at the radius edge.

| Weapon (Foundry)   | Role                          | Before: hit / interval | Before: nominal DPS | After: hit / interval | After: nominal DPS |
| ------------------ | ----------------------------- | ---------------------: | ------------------: | --------------------: | -----------------: |
| Breaker (Gauntlet) | Emergency melee               |              50 / 0.4s |                 125 |             unchanged |                125 |
| Stinger (Machine)  | Reliable tracking, starter    |               7 / 0.1s |                  70 |             unchanged |                 70 |
| Scatter (Shotgun)  | Close burst                   |           77–1397 / 1s |             77–1397 |           77–110 / 1s |             77–110 |
| Lobber (Grenade)   | Indirect area denial          |       up to 100 / 0.8s |                 125 |        unchanged peak |                125 |
| Hornet (Rocket)    | Projectile prediction, splash |       up to 100 / 0.8s |                 125 |        unchanged peak |                125 |
| Lance (Rail)       | Long sightlines / aim         |             100 / 1.5s |                66.7 |             90 / 1.5s |                 60 |
| Ion (Plasma)       | Projectile tracking           |              20 / 0.1s |                 200 |             unchanged |                200 |
| Arc (Shaft)        | Short tracking                |              8 / 0.06s |               133.3 |             unchanged |              133.3 |
| Nova (BFG)         | Rare power / splash           |       up to 100 / 0.2s |                 500 |      up to 110 / 0.9s |              122.2 |

Plasma splash can add up to 10 on top of a direct hit if the impact is sufficiently close. Splash numbers are peaks, not damage guaranteed on contact. The projectile collision AABB can trigger an explosion outside the inner damage radius. A second shot is now needed for a fresh unarmored target with Lance; dedicated Lance mode still has instakill by rule. Scatter can still kill with all pellets at very close range, but no longer with a few pellets at medium range; spread 0.15 → 0.22 rad, range 800 → 320 px. Nova gains a modestly larger radius (50 → 65 px) but fires slowly and has only two charges. Both paths use the same Rust splash curve: full damage in the inner third, linear then zero at the outer edge. Explosion knockback is unchanged.

## Access and economy

| Weapon  | Normal spawn | Full Arena | Pickup |       Cap | Respawn |
| ------- | -----------: | ---------: | -----: | --------: | ------: |
| Breaker |    unlimited |  unlimited |      — | unlimited |       — |
| Stinger |          100 |        100 |     50 |       150 |      8s |
| Scatter |            — |         10 |     10 |        20 |      8s |
| Lobber  |            — |          5 |      5 |        10 |      8s |
| Hornet  |            — |         20 |      5 |        20 |      8s |
| Lance   |            — |         10 |      5 |        10 |      8s |
| Ion     |            — |         30 |     30 |        60 |      8s |
| Arc     |            — |         50 |     50 |       100 |      8s |
| Nova    |            — |          2 |      2 |         2 |     30s |

Practice, FFA, Duel and Team use the starter kit. Arena retains all nine weapons and 100 armor, with the reduced Nova budget; Lance retains infinite rail only with no pickups. Original maps only had M/T/3/4 weapon tiles; both stock maps now provide one of each pickup, including L/P/S/B. Nova starts unavailable for 15 seconds at map/match reset and respawns after 30 seconds; ordinary weapons return after eight seconds (previously 12) to keep re-entry possible. Full ammo no longer consumes a weapon pickup. The HUD shows owned, usable weapon slots. Switch with 1–9 or scroll. Health/armor/quad timings are unchanged.

## Verification

- Native Rust regression tests: starter ownership and ammo, join/death reset, mode loadouts, denying an unowned weapon, pickup unlocks, cap/no consumption, Nova delay and respawn, all stock-map pickup types, bounded monotone burst falloff, shotgun max and per-weapon ammo bounds.
- Both production WASM packages regenerated with Cargo, wasm-bindgen 0.2.108 and wasm-opt; Vercel uses committed WASM artifacts, so source-only changes would not be sufficient.
- Before/after existing headless bot lab (two medium bots, seeds 1–3, 3000 ticks = 60 seconds; counts include self-kills; no human input). Command: `npm run bots:duel -w @game/client -- crucible 3000 medium medium 1` (repeat seeds and maps). Baseline / patch deaths: Crucible 19/10, 26/7, 20/6; Spire 18/8, 17/7, 13/5. Total 113 → 43 (-62%); damage callback counts 182 → 700 (not equal to shots or health damage). This strongly suggests less burst-dominated combat under this bot policy but not that human matches are optimally balanced. The existing bot weapon scoring models base damage and ignores actual splash and shotgun bonus; results are directional rather than a weapon pick-rate measurement.
- Browser client production build and existing client tests (Node import hook) passed.

## Follow-up measurement plan (not shipped)

Collect match/mode/map/player count, equipped weapon, attempts, hits, actual HP and armor damage, kill attribution by damage source (not currently equipped weapon), power pickup time and inventory lifetime; no personal identifiers needed. Compare kills per minute, damage share vs time equipped, damage-weighted accuracy, median first-weapon time after respawn, deaths within five seconds after spawning, and score distribution. Segment 2/4/8 players and novice/experienced players. Initial playtest targets: a first normal pickup within 3–8s for most players; a full-health encounter long enough for a reaction (roughly 0.8–2s for most ordinary engagements); no standard weapon dominating both medium-range and short-range outcomes. Treat targets as hypotheses. Do not tune every weapon to equal DPS: the weapons serve different roles.

Dedicated playtest risks: pickup density vs population, routes and fair spawn placement (Spire currently has just one declared respawn), starter ammo exhaustion, full-kit Arena pacing, ability to attack during spawn protection, 18s quad duration on a 24s respawn cycle, through-wall splash, finite ammo refill rates vs camping, existing local/network hit-order and knockback differences. Fixing every one of these simultaneously would make cause and effect harder to distinguish. Validate maps with real 4–8 player sessions; tune spawn/armor/quad and map-control next based on that evidence.
