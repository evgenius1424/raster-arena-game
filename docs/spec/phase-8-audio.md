# Phase 8 — Positional audio

Plan and research: https://claude.ai/artifact/QNYqbhz1UQ3rzBTg5jDaaT

Gate: you can hear where an enemy is and what they hold without looking; every game event has its own sound; the Sound Lab lets you mark each sound keep or redo.

## Engine (`audio/engine.ts`)

- One `AudioContext` → category buses (weapon, world, players, items, feedback, ambience, ui) → master → underwater low-pass → limiter at -6 dB.
- Per voice: buffer → gain (distance) → low-pass (air, walls, below) → `StereoPannerNode` → bus, plus a reverb send after the filter.
- Listener is the local player, never the camera, so scrolling maps need no change.
- Your own sounds play centred (Quake 3 style); everyone else is placed in the world. Moving sources (pain, power-up hum, projectile flight) follow their owner every frame.
- Voice budget: 32 one-shots and 16 loops. Score = audibility × priority; the lowest score is stolen with a 20 ms fade. Same sound from the same owner within 40 ms is dropped. Hit tones and UI are never stolen.
- Big explosions duck the ambience bus for 300 ms.
- Round-robin variants per sound (`catalog.ts` sets how many) and a far version (low-passed) for weapons and explosions past 14 units.

## Spatial model (`audio/spatial.ts`)

Unit = 32 px (one tile width). Crucible and Spire are 20 × 15 units.

| Term   | Rule                                                                                                                 |
| ------ | -------------------------------------------------------------------------------------------------------------------- |
| Gain   | Full inside 2 units, then (2 / d)^0.55, smooth fade to silence over the last 30% of reach                            |
| Pan    | Horizontal offset / 12 units, capped at ±0.8 (equal-power)                                                           |
| Air    | Low-pass 18 kHz / (1 + d / 10)                                                                                       |
| Below  | More than 3 units below: low-pass down to 55%                                                                        |
| Walls  | DDA ray over the tile grid: each solid tile −3 dB and ×0.45 cutoff, at most 3                                        |
| Around | Dijkstra over open tiles from the listener; if the way around is louder it wins, panned from the doorway 3 units out |
| Reverb | Send 8% + 35% × d / reach + 8% per wall                                                                              |

Reach per sound lives in `audio/catalog.ts` (weapons 40, explosions 48, BFG 60, pain 22–26, footsteps 9).

## Synthesis (`audio/synth.ts`)

Pure function, renders a `SoundPreset` to samples. Voices: sine, triangle, anti-aliased saw and square (polyBLEP), sample-and-hold or white, pink and brown noise. Per voice: pitch slide with `glide`, punch `snap`, `step`, vibrato, tremolo, FM (`[ratio, index, decay]`), swept biquad high-pass, band-pass and resonant low-pass, drive, bit-crush, cubic decay. Presets add echo, variant `spread`, `loop` (crossfaded seamless loop) and `limit`. `audio/kit.ts` holds the building blocks (thump, boom, crack, hiss, rumble, bell, metal, grunt, chimes).

Reverb is a generated stereo impulse response per theme (`ThemePack.room`): Foundry metal hall 1.3 s, Wizard stone castle 2 s.

## Sounds (`ThemePack.sound`, 66 ids)

- Weapons: fire for all 9, shotgun rack, rail hum, shaft start/loop/stop (a held loop instead of a retrigger every 60 ms), dry fire, weapon switch, ricochets.
- Projectiles: rocket, plasma and BFG flight loops that move with the projectile; grenade bounces scaled by speed; separate rocket, grenade, plasma and BFG impacts.
- Players: footsteps for other players, jump, landing scaled by fall speed, pain in 4 damage tiers, death, gib (health at −40 or less, or 60+ damage online), respawn at the spawn point.
- Items: health 5/25/50, mega, light and heavy armor, weapon, power-up pickup, power-up hum on the carrier, warning 3 s before it ends, end, boosted fire layer, item respawn (bigger for mega, heavy armor and power-up).
- Feedback: hit tone pitched by damage (higher for chip damage, lower for big hits), kill confirm, lead taken and lost, match start.
- Map elements, ready for maps that have them: teleport in/out, teleport hum, jump pad, lava loop and sizzle, splash in/out, underwater muffling, theme ambience bed.

Online, sounds come from the existing snapshot events and player ids; item pickups and respawns come from item state changes. No protocol change.

## Map emitters (for future maps)

`Sound.setEmitters([...])` with `point` (`x, y`), `line` (`x1, y1, x2, y2`, plays from the nearest point to the listener, for lava or pipes) and `zone` (`x, y, w, h`, room tone that surrounds you inside and leaks out at the edge). `Sound.teleport(from, to)`, `Sound.jumpPad(at)`, `Sound.splash(at, entering)`, `Sound.lavaTouch(at)`, `Sound.setUnderwater(on)` are the hooks for physics to call once those elements exist.

## Tools

- Sound Lab (`/lab.html`): every sound grouped by bus with its waveform. `▶ new` cycles variants, `▶ old` plays the phase 6 sound for A/B, `keep` / `redo` are saved per theme in `localStorage`, `export ratings` downloads and copies the list.
- Spatial pad in the Lab: the map grid with a listener and a source. Click places and plays, shift-click moves the listener, `loop at source` keeps a loop running; the readout shows distance, walls, gain, pan, cutoff and reverb.
- `?sound=legacy` plays the phase 6 sounds in game; `?mix=flat` turns off positioning; `?ambience=0` mutes the bed.
- `npm run sound:report -w @game/client` prints duration, peak, RMS and high-frequency share per sound and fails on silence, clipping, NaN or loop seams. `npm test -w @game/client` covers falloff, pan, walls, the path field and every preset rendering.
