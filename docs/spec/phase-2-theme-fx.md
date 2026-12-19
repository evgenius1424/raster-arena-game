# Phase 2 — Theme system, items, projectiles and FX

Gate: no borrowed sprites in the build. Everything a player sees comes from the active theme pack.

## Theme contract additions

```ts
type ItemId = 'health5' | 'health25' | 'health50' | 'health100' | 'armor50' | 'armor100' | 'quad'
type ProjectileKind = 'rocket' | 'plasma' | 'grenade' | 'bfg'

interface ThemePack {
    // existing: bakeMap, background, sizes, skinColor, character, weapon
    weaponName(weaponId: number): string
    item(id: ItemId, density: number): Art
    projectile(kind: ProjectileKind, density: number): Art
    fx: FxStyle
}

interface FxStyle {
    projectile: Record<
        ProjectileKind,
        { glow: number; glowSize: number; trail: 'smoke' | 'sparks' | 'none'; trailColor: number }
    >
    explosion: Record<
        ProjectileKind,
        { core: number; fire: number; edge: number; smoke: number; radius: number; sparks: number }
    >
    muzzle: Record<number, number>
    rail: { core: number; glow: number }
    shaft: { core: number; glow: number }
    impact: number
    melee: number
    item: Record<ItemId, number>
}
```

- Gameplay ids stay. A theme only maps ids to art, colours and display names.
- Item and projectile art is vector Canvas2D at the camera density, like weapons.
- Shared soft textures (glow, puff, spark, ring) are theme-agnostic, generated once in `render/fx.js` and tinted with theme colours.

## Render

- One pooled particle system (`render/fx.js`) with two layers: `fxSmoke` (normal blend) and `fxGlow` (additive). Particles have velocity, drag, gravity, scale and alpha curves, and optional stretch along velocity.
- Explosion = flash + fireball puffs + shockwave ring + sparks with gravity + lingering smoke + a short additive light on nearby walls.
- Projectiles: theme sprite + additive glow; rocket flame and smoke trail, ion sparks trail, blinking grenade light, pulsing nova orb.
- Muzzle flash at the weapon's `muzzle` socket when the rig detects a shot.
- Bullet and melee impacts are spark bursts; rail and shaft beams use additive glow in theme colours.
- Items float gently over a soft halo in their theme colour and flash when they respawn.
- HUD weapon label uses `theme.weaponName`.

## Acceptance

- `public/assets/items` deleted; no PNG sprites load at runtime.
- Lab shows items, projectiles and an explosion sequence.
- 8 bots firing rockets stay at frame rate (pooled sprites, no per-frame allocations in the hot path).
