# Phase 3 — Light, feel FX and performance

Gate: 144 fps with 8 bots on a mid-range laptop. The game should feel punchy: every hit, landing, spawn and death has a visible reaction.

## Dynamic light

- A `fxLight` layer sits between the map and the players. Light sprites are large soft glows, additively blended at low alpha, so walls and floors near a source brighten.
- Sources: explosions (big, short), muzzle flashes (small, very short), projectiles in flight (follow the projectile), item halos, rail and shaft beams (lights along the beam).
- Colours come from the theme `fx` table, so a wizard theme gets its own light colours for free.

## Player feel FX

Detected in the rig from state changes, so they work for the local player, bots and remote players alike:

| Event   | Detection                           | Effect                                                                 |
| ------- | ----------------------------------- | ---------------------------------------------------------------------- |
| Hit     | health drops                        | body flashes white for ~80 ms, small spark burst in theme `hit` colour |
| Death   | `dead` becomes true                 | spark and debris burst, smoke puff, short light                        |
| Spawn   | `spawnProtection` jumps up          | vertical beam, ring and light in the skin colour                       |
| Landing | airborne → grounded with fall speed | dust puffs left and right, scaled by fall speed                        |
| Running | grounded and fast                   | dust puff every few steps                                              |
| Jump    | grounded → airborne going up        | small dust puff under the feet                                         |

New theme `fx` fields: `dust`, `hit`, `debris`.

## Screen shake

Explosions shake the world container by up to 4 px, falling off with distance to the local player and decaying in ~250 ms. `?shake=0` turns it off.

## Performance

- `?fps=1` shows an FPS and particle-count overlay.
- Particle cap of 1500; past it, new low-priority particles (dust, trails) are dropped first.
- Acceptance: 8 bots with rockets, frame time stays under 7 ms on a mid-range laptop (checked with the overlay).
