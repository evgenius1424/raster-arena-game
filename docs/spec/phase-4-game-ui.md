# Phase 4 — Game UI

Split in two parts. 4a is the in-match HUD and crosshair. 4b is menus as overlays (needs the GameSession refactor from phase 1).

## 4a — In-match HUD and crosshair

All styling comes from `ThemePack.ui`:

```ts
interface UiTokens {
    font: string
    panel: number        // panel fill
    panelEdge: number    // panel outline / accent line
    text: number
    dim: number
    accent: number
    health: number
    armor: number
    danger: number
    power: number        // power-up timer
}
```

- **Crosshair** (world space, drawn at the aim point): four arc segments around a centre dot in the current weapon's `fx.muzzle` colour, with a soft additive glow. The segments push outward on each shot and settle back (~150 ms).
- **Left panel** (bottom-left): health number with a bar (turns to `danger` under 25), armor number with a bar, hidden at 0.
- **Right panel** (bottom-right): current weapon name and ammo.
- **Weapon strip** (right edge, vertical): 9 slots with the theme's weapon art, key number and ammo. The current slot is highlighted, owned weapons with no ammo are dimmed, and weapons you don't have are ghosted.
- **Power-up pill**: shows the overdrive countdown while active.
- HUD scales with `innerHeight / 1080` (clamped 0.65–1.4) and sits in the letterbox side bars when they are wide enough. Otherwise it overlays the map with translucent panels.

## 4b — Menus as overlays (later)

Menu, match and results screens rendered as overlays on top of a running scene, with no page reload. Depends on GameSession.
