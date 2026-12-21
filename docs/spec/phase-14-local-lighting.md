# Phase 14 — Local lighting

Gate: a shotgun lights the wall beside its muzzle. The far side stays dark, even across a single tile. Baked lamps still set the ambient level.

## Surface choice

- A cached radial sprite is cheap but spills across cover. A low-resolution accumulation texture adds a pass and needs careful upsampling at thin edges. A Pixi filter would shade empty pixels and needs geometry data on the GPU.
- Use small patches along the exposed runs already found at map bake. Share a cached gradient across faces, accumulate colour on the CPU and cap the sum before drawing. This keeps work local and avoids a screen-sized buffer or resize pass.

## Sources

- Rank by visibility, distance to the local player, strength and event importance. Fade displaced contributions. Allow 16 lights on high and 24 on ultra. Low stays off unless explicitly enabled with `?quality=low&fx=+lights`, then allows six. Respect `?fx=-lights` everywhere.
- Light the back wall too. Give each flash one fan-shaped glow, cast once when it starts and cut where rays meet a wall.
- Use themed muzzle envelopes in milliseconds. Give explosions an immediate peak and a short warm tail. Leave spawn, death and beam particles out of the pool.
- Track each luminous projectile at its rendered position separately from its glow. Keep bullets and pellets dark. Catch strong light on the facing side of a rig without changing body tint, hit flash or spawn protection.
- Keep the work in presentation. Reset on map change and use the render clock for fades.

## Verification

- Check shotgun, machine gun, plasma, rocket and ceiling and thin-wall blasts in both themes at 1x. Check heavy fire in grayscale.
- Test priority, caps, eight overlapping shots, thin cover and matching elapsed times at 30, 60 and 144 Hz.
- Alternate four or more pairs against fresh main with lights on and off. Record draw calls, textures and uploads. Allow at most 10% more median and 15% more p95 frame time in firing and explosions.
