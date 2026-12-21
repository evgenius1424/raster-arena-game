# Phase 15 — Combat effects

Gate: at 1x, tell a steel strike from a masonry strike and track a rocket through a blast. See the player again before the smoke clears.

## Audit

| Effect            | Current behaviour                                                                     | Decision                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Bullet, pellet    | Radial sparks or a small glint, five pellet budget                                    | Keep budget. Fan fragments away from the exposed face.                                                                              |
| Rail, shaft       | Layered beam with drifting dots or jitter and radial endpoint sparks                  | Keep beams, thin rail dots, add a short coloured light at contact.                                                                  |
| Gauntlet          | Six rays following the tip                                                            | Keep follow and add material feedback on contact.                                                                                   |
| Muzzle            | White centre, coloured flash, sparks and local light                                  | Keep the firing cue and priority.                                                                                                   |
| Hit, death, spawn | Red flecks, team burst with rubble, rising streaks                                    | Keep distinct player cues separate from terrain.                                                                                    |
| Projectile        | Pulsing halo and body, distance samples plus two rocket particles every frame         | Keep body and halo. Replace emissions with pooled tapered strips. Keep light smoke behind rockets and grenades, spaced by distance. |
| Explosion         | Bright centre, ring, overlapping fire, sparks and long smoke                          | Shorten core, spread fragments and delay sparse residue. Keep light and original shake.                                             |
| Dust              | Landing, takeoff and every stride                                                     | Remove takeoff and steady running. Use first plant, braking and landing.                                                            |
| Aim               | Cooldown bloom and tip glow                                                           | Keep unchanged.                                                                                                                     |
| Particle renderer | Cached glow, ring, spark and puff sprites, capped emissions and low-priority shedding | Keep textures and budget. Reuse records and keep marks outside the particle pool.                                                   |

## Surfaces and timing

- Build each thin platform from one material end to end and leave walls in the base steel or stone. Painting and impacts share one lookup. Resolve the closest exposed face, using incoming direction to break ties. Leave midair hits unmarked. Clip optional marks to one tile and recycle at 64.
- Use velocity and distance since launch for short strips. A correction starts a new strip. Retire absent IDs immediately.
- Size the expanding ring from splash constants. Its brightest band sits at 82% of the texture radius. Keep fire off the centre after the first flash. Use the render clock and visual random stream only.

## Verification

- Step impacts, trails, splash and dust in both themes. Compare matched frames at 1x and check grayscale. Allow one tile of radius error.
- Test geometry at 30, 60 and 144 Hz, discontinuities and decal reset. Alternate four pairs of explosions, firing and projectiles. Require no increase in explosion particle peak and at most 15% higher p95.
