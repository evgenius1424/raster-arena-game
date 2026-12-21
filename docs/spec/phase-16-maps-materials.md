# Phase 16 — Maps and materials

Gate: read the landing edge of any span at 1x, even in grayscale under overlapping fire. Keep all support work behind the playable silhouette.

## Structure

- Classify thin runs by length and end support. Reserve low passages for play. Find clear rectangles above floors for recessed service bays and stone niches.
- Give long spans shallow trusses or stone corbels. Fix cables to the underside and concentrate weathering at joints and floor contact. Seed each new variation independently.
- Keep one material per span through `materialAt`. Preserve the top lip, team colour and strip source. Separate surfaces by grain, reflection, wear and contact shade.
- `recalcCamera` fits and centres the entire grid. Only shake displaces it during play. Skip parallax.

## Hierarchy

Check local player and aim, enemies, threats, pickups, feedback, terrain, environment light, background and decoration in that order. Step eight actors in colour and grayscale. Keep lamp cones unchanged. Admit motion only if it stays quiet and bounded. Compare flagged relief on metal, stone, armour and weapon under local light at 1x before shipping it.

## Verification

- Compare solid masks and repeat pixel hashes on both themes, both shipped grids and a seeded generated grid.
- Allow +20% median synchronous bake time per map and theme over main across at least 20 fresh grids. This retains phase 12's load-time allowance for geometry analysis and extra paths. Keep one RGBA8 map at exactly width × height × density² × 4 bytes, with no auxiliary texture.
- Alternate four high-profile pairs against main. Compare median and p95 frame time to a fresh phase 11 run (+10% and +15%). Expect unchanged play draws and textures.

## 1x decision

The side-by-side firing frames in the PR compare baked shading with a temporary opt-in software pass. Generate bevel heights for steel and stone and use the sprite alpha and local coordinates for torso armour and weapon relief. Difference neighbouring heights and light the resulting normals with phase 14 slot positions, colours, power, falloff and visibility. At 1x the highlights shift along a few seams and hardly change the weapon or player silhouette. Keep the baked shading and omit the prototype. This is a visual decision, with no GPU speed claim.

Keep motion to three small pooled accents at visible Wizard flames, disabled with lights. Leave Foundry still. Extra sparks would compete with impact feedback.
