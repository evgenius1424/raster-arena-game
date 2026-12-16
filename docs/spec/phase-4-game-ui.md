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

- **Crosshair** (world space, drawn at the aim point, hidden for the melee weapon): four small arc segments around a centre dot in the current weapon's `fx.muzzle` colour, with a soft additive glow. The segments push outward on each shot and settle back (~150 ms).
- **Left panel** (bottom-left): health number with a bar (turns to `danger` under 25), armor number with a bar, hidden at 0.
- **Right panel** (bottom-right): current weapon name and ammo.
- No weapon strip: weapon keys 1–9 will be taught by a tutorial later (user decision).
- **Power-up pill**: shows the overdrive countdown while active.
- HUD scales with `innerHeight / 1080` (clamped 0.65–1.4) and sits in the letterbox side bars when they are wide enough. Otherwise it overlays the map with translucent panels.

## 4b — Match flow and in-game menus

DOM overlays (`ui/overlay.ts`) on top of the running scene, styled from `ThemePack.ui` tokens. No page reloads.

- `game/match.js` owns names, frags and deaths. Bots get short names (Vex, Rook, Nyx...), the local player is "You". A suicide costs one frag.
- Kill feed, top right: attacker, themed weapon name coloured from `fx.muzzle`, victim. Five entries max, each fades after 4.5 s. Lines involving the local player are highlighted.
- Hold Tab for the scoreboard (rank, player, frags, deaths).
- Esc, or losing pointer lock, opens the menu. In a local match it pauses the simulation and offers bots −/+ (0–7), map (dm2, t4), restart match, and a controls list. Online it only shows resume and controls.
- Bots and map changes are written back to the URL (`?bots=`, `?mapfile=`) so a reload keeps them.

Later: a results screen at a frag limit, and the GameSession refactor when online lobbies come back.
