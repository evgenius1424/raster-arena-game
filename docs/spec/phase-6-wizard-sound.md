# Phase 6 — Wizard Duel theme and synthesized sound

Gate: no borrowed sounds or names. Every sprite, sound and player-facing name comes from code in a theme pack.

## Sound

- `audio/synth.ts` renders a `SoundPreset` to samples: layered voices (sine, triangle, saw, square, pitched noise) with exponential pitch slide, pitch step, vibrato, attack/hold/release envelope, swept one-pole low-pass, high-pass, drive, bit-crush and a feedback echo. Pure function, no DOM.
- `audio/sound.ts` owns one `AudioContext` → master gain → compressor. Presets render in idle time after load, buffers are created on first play, and the context unlocks on the first pointer, key or touch.
- Each play gets a small random pitch spread (`vary`) and a per-sound voice cap (`limit`), so a machine gun never stacks into noise.
- `Sound` keeps the old call sites (`Sound.rocket()`, `Sound.pain(model, damage)`, …) and maps them to theme sound ids. A shooter hears a hit confirm when they damage someone.
- Volume lives in the Esc menu and `localStorage.volume`.

```ts
interface Voice {
    wave: 'sine' | 'triangle' | 'saw' | 'square' | 'noise'
    freq: number; to?: number; step?: [time, ratio]
    attack?: number; hold?: number; release: number; delay?: number
    volume?: number; duty?: number; vibrato?: [rate, depth]
    lowpass?: number | [from, to]; highpass?: number; drive?: number; crush?: number
}
interface SoundPreset { voices: Voice[]; gain?: number; vary?: number; echo?: [delay, feedback]; limit?: number }
ThemePack.sound: Record<SoundId, SoundPreset>
```

Sound ids: `melee meleeHit machine shotgun grenade rocket rail plasma shaft bfg explodeRocket explodeGrenade explodePlasma hit pain death jump respawn noAmmo pickupWeapon pickupHealth pickupMega pickupArmor pickupShard pickupPower matchStart matchEnd`.

## Wizard Duel (`?theme=wizard`)

| Weapon id | Name     | Look                                 |
| --------- | -------- | ------------------------------------ |
| 0         | Staff    | Short cudgel with an arcane gem      |
| 1         | Sparks   | One-handed wand with a star tip      |
| 2         | Shards   | Staff with a frost crystal cluster   |
| 3         | Flask    | Staff with a caged green potion      |
| 4         | Fireball | Gold claw holding a flame            |
| 5         | Bolt     | Forked storm staff                   |
| 6         | Orbs     | Ringed purple orb                    |
| 7         | Sunbeam  | Pale staff with a sun disc           |
| 8         | Curse    | Gnarled thorn staff with a green eye |

- Character: robed wizard in the skin colour with a bent pointed hat, gold star band, white beard, bell sleeves, split robe skirt over curled leather boots. Same rig and sizes contract as the Foundry soldier.
- Items: potions (health 5/25/50), winged phoenix heart (health 100), steel and gold wards (armor), glowing spellbook (power-up).
- Projectiles: fireball, arcane orb, spinning potion flask, curse orb.
- Map: castle brick tiles with lit cap stones, moss and flowers on floors, vines and banners under ceilings, hanging torches and candles with baked warm light, red/blue runes on team bricks, moonlit arched windows where the wall is open.
- Backdrop: night sky with stars, moon and castle silhouettes.
- UI tokens: deep violet panels, gold accent, serif font stack.

## Names and assets removed

- Deleted `public/sounds/*.wav`, `public/assets/models/sarge/*` and the `howler` dependency.
- Maps renamed `dm2 → crucible` and `t4 → spire` (client, Rust server default, protocol test).
- Removed the unused borrowed weapon name list and the old model config; README lists theme weapon names.
- Code ids (`WeaponId.RAIL`, `'bfg'`, `'quad'`) stay: they are gameplay ids, never shown to players.

## Tools

- Esc menu: Theme chips (reloads into the chosen theme, keeping bots and map) and Volume.
- Sprite Lab: a Sounds section with a waveform per sound; click to play. `LAB_THEMES=foundry,wizard npm run lab:shots -w @game/client`.

## Acceptance

- `npm run play` → bot match with synthesized sound; `?theme=wizard` shows the full Wizard Duel theme with no console errors.
- `apps/client/public` holds only map text files.
