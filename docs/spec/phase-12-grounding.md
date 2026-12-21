# Phase 12 — Character grounding and contact shading

Gate: a shadow stays on the nearest exposed floor under the feet, including on a single tile, at a ledge and over stacked platforms.

## Characters

- Build a floor index when baking the map. Scan down from the rendered feet, stop at the first receiving row and intersect each ellipse with one continuous floor run. Walls break runs.
- Reuse two gradient textures and a pair of sprites per rig behind the actors. Widen the footprint for crouch and stride. Use the existing landing impact for a short, darker squash.
- With height, spread and fade the ambient shadow and lose the core first. Dead and hidden actors leave nothing behind.
- Read the live shadows flag each frame. Low uses one grounded blob, high and ultra use both layers. `?fx=-shadows` disables the character layer in all three.
- Keep physics, maps, networking, rig motion and the level upper body unchanged.

## Map

Both themes share exposed floor, ceiling, underside, wall, corner and open-space analysis. Bake soft contact gradients into the background at exposed faces and inside corners. Pick lip highlights from the material palette. No filters or additional render passes.

## Verification

- Use `/lab.html?scene=shadows` in both themes. Slow down, pause with `p` and step with `.` through takeoff and landing. Check the edges at gameplay scale and compare the platform silhouettes in grayscale.
- Test gaps, walls, stacks and clipping on small grids. Repeat high-quality moving and churn on the same machine and require identical counters between repeats.
- Allow at most 3% more median moving frame time and 20% more median synchronous map bake time. Time the bake separately from the delay until the map appears.
