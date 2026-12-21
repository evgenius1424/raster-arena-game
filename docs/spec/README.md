# Raster Arena — Visual Overhaul Specs

Full plan: https://claude.ai/artifact/JvcnxMYiYek9J3Ckpn2djN

## Principles

- **Gameplay is theme-agnostic.** Physics, netcode and bots only know tile values, weapon ids, item ids, positions, velocities and aim angles. Everything visual or audible comes from a theme pack.
- **The grid is the source of truth.** Maps stay `.txt` grids. Polish comes from auto-tiling, rule-based decoration, an optional hand-made overlay, and baking the static map into a few textures.
- **Instant feedback loop.** `npm run play` opens straight into a local bot match. No server, no menus, no network.
- **Every visual is generated in code.** No borrowed sprites, sounds or names. The old Sarge model, skins and sounds get deleted once replacements exist.
- **Fast in the browser.** Target 144 fps with 8 players on a mid-range laptop over WebGL2.

## Phases

| #   | Phase                        | Spec                                                         | Gate                                                                                                                                                                                                             |
| --- | ---------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Instant play                 | (done in the first PR)                                       | `npm run play` opens a bot match in under 1 s with no backend                                                                                                                                                    |
| 1   | Foundation                   | [phase-1-foundation.md](phase-1-foundation.md)               | Today's game runs on the new pipeline; Sprite Lab screenshots run headless. Done: native-res canvas themes, fit-to-map camera, sprite toolkit, Lab, Foundry map, rigged soldier and 9 weapons. Next: GameSession |
| 2   | Theme system + Neon Foundry  | [phase-2-theme-fx.md](phase-2-theme-fx.md)                   | No borrowed sprites in the build                                                                                                                                                                                 |
| 3   | Light and FX                 | [phase-3-light-feel.md](phase-3-light-feel.md)               | 144 fps with 8 bots                                                                                                                                                                                              |
| 4   | Game UI (menus as overlays)  | [phase-4-game-ui.md](phase-4-game-ui.md)                     | Menu → match → menu without a reload                                                                                                                                                                             |
| 5   | Feel and multiplayer         | to write                                                     | Replay test identical on Rust and WASM                                                                                                                                                                           |
| 6   | Wizard Duel theme + sound    | [phase-6-wizard-sound.md](phase-6-wizard-sound.md)           | No borrowed sounds or names                                                                                                                                                                                      |
| 7   | Bots that play like humans   | [phase-7-bots.md](phase-7-bots.md)                           | Bots indistinguishable from humans; new hard beats old hard 80%                                                                                                                                                  |
| 8   | Positional audio             | [phase-8-audio.md](phase-8-audio.md)                         | Enemy sounds placed by side, distance and walls; every event has its own sound; Lab rating board                                                                                                                 |
| 9   | Link-sharing P2P multiplayer | [phase-9-p2p.md](phase-9-p2p.md)                             | Friends join a browser-hosted match from a link, also behind office firewalls                                                                                                                                    |
| 10  | Friends launch               | [phase-10-friends-launch.md](phase-10-friends-launch.md)     | Modes with clocks, a real match arc, menus over the live game, one link that picks server or browser host                                                                                                        |
| 11  | Visual performance baseline  | [phase-11-visual-baseline.md](phase-11-visual-baseline.md)   | Same seed gives the same particles, draw calls and sprites; baselines checked in                                                                                                                                 |
| 12  | Character grounding          | [phase-12-grounding.md](phase-12-grounding.md)               | Shadows stay on exposed surfaces in both themes, moving median within 3% and map bake within 20% of main                                                                                                         |
| 13  | Character motion             | [phase-13-character-motion.md](phase-13-character-motion.md) | Planted drift under 1 px, matching poses within 0.5 px, level gait, exact aim and player updates within 10% of main                                                                                              |
| 14  | Local lighting               | [phase-14-local-lighting.md](phase-14-local-lighting.md)     | No spill through one tile, bounded stacked fire, firing and explosions within 10% median and 15% p95 of main                                                                                                     |
| 15  | Combat effects               | [phase-15-combat-fx.md](phase-15-combat-fx.md)               | Material impacts, stable trails, splash within one tile, no higher explosion particle peak and at most +15% p95                                                                                                  |
| 16  | Maps and materials           | [phase-16-maps-materials.md](phase-16-maps-materials.md)     | Deterministic structural detail, unchanged solid mask, +20% median bake limit and final grayscale combat review                                                                                                  |

## Dev URL parameters

| Param      | Default      | Effect                                              |
| ---------- | ------------ | --------------------------------------------------- |
| `bots`     | `2`          | Number of local bots, 0–7                           |
| `mapfile`  | `crucible`   | Map file from `public/maps`                         |
| `mode`     | `practice`   | `practice`, `ffa`, `duel`, `team`, `lance`, `arena` |
| `time`     | mode preset  | Time limit in seconds                               |
| `frags`    | mode preset  | Frag limit                                          |
| `maptext`  | —            | Inline map text (used by the map editor)            |
| `theme`    | `foundry`    | Theme pack id (`foundry`, `wizard`)                 |
| `seed`     | map contents | Decoration seed                                     |
| `sound`    | —            | `legacy` plays the phase 6 synth sounds             |
| `mix`      | —            | `flat` turns off positional audio                   |
| `ambience` | on           | `0` mutes the theme's background bed                |
| `quality`  | `high`       | `low`, `high`, `ultra`                              |
| `fx`       | —            | Effects to switch, e.g. `-lights,-smoke`            |
| `bench`    | —            | Runs a benchmark scenario (see phase 11)            |

Sprite Lab: `http://localhost:8080/lab.html` (`?theme=&map=&zoom=&seed=&scene=`). `npm run lab:shots -w @game/client` writes PNGs to `apps/client/lab-shots/`.

## Character rig

`render/rig.js` builds every player from a theme's body parts (`ThemePack.character(skin, shade, density)`) and weapon art (`ThemePack.weapon(id, density)`), with proportions from `ThemePack.sizes`. Animation is continuous and procedural, not frame based.

- Bones: hip → torso → neck → head; two shoulders → upper arm → forearm; hip → thigh → shin. Parts are drawn pointing down from their pivot.
- Aim rotates the weapon around a pivot under the shoulder. Both arms use two-bone IK to reach the weapon's `rearGrip` and `frontGrip` (one-handed weapons set `frontGrip: null`).
- Legs use IK to procedural foot targets with hips spread apart: a stance/swing gait whose stride follows horizontal speed, a level upper body (no head bob), tucked poses in the air, a low wide crouch stance and a short-stride crouch walk.
- Head turns partly toward the aim, torso leans with speed, recoil kicks the weapon back on fire, death falls and fades.
- Back limbs are pre-shaded darker for depth. Facing left mirrors the whole body.
