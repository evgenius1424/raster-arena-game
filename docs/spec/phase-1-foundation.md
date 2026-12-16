# Phase 1 — Foundation

Goal: replace the rendering and boot plumbing with the structure every later phase plugs into, while the game still looks and plays exactly like today. No new art yet beyond what is needed to prove the pipeline.

## 1. GameSession

Replace the top-level-await script in `app/main.js` with a class that can start and stop cleanly.

```ts
interface GameConfig {
    mode: 'local' | 'online'
    bots: number
    map: string
    theme: string
    roomId?: string
}

interface GameSession {
    start(container: HTMLElement, config: GameConfig): Promise<void>
    stop(): void
    pause(paused: boolean): void
    on(event: 'ready' | 'match-end', fn: () => void): () => void
}
```

- Move module-level state in `main.js`, `render/*`, `bot/manager.js` and `net/client.js` into objects owned by the session.
- `stop()` cancels the RAF loop, removes input listeners, destroys the Pixi app and textures it created, and closes the socket.
- `window.__GAME_*` globals are removed; `Game.tsx` builds `GameConfig` from URL params.
- Acceptance: in dev, calling `session.stop()` then `session.start()` 20 times leaves no growth in listeners, WebGL contexts or heap (checked in the Lab perf panel).

## 2. Render pipeline

```
stage
├── worldTarget (RenderTexture, low-res)      ← world drawn here at 1 world unit = 1 px
│   └── world (camera transform, whole-pixel snapped)
│       ├── background   parallax layers
│       ├── mapBaked     static map chunks (phase 2 fills it)
│       ├── items
│       ├── projectiles
│       ├── entities     players
│       ├── fx
│       └── foreground
├── present (Sprite of worldTarget, integer scale, sub-pixel offset)
├── light/post passes (phase 3)
└── hud (screen space, native resolution)
```

- `worldTarget` size: pick the largest integer scale `s` such that `ceil(screenW / s) >= 480`; target is `ceil(screenW / s) + 2` × `ceil(screenH / s) + 2` (the +2 border hides sub-pixel shifts). Texture filtering `nearest`.
- Camera computes a float position, then splits it into `floor()` (applied to `world`) and the fraction (applied to `present` as `-frac * s` screen pixels). Sprites never shimmer and scrolling stays smooth.
- Camera follows the local player with critically damped smoothing (half-life ~60 ms) plus aim look-ahead up to 48 px. Maps smaller than the view are centred.
- A `renderMode: 'pixel' | 'smooth'` switch: `smooth` renders `world` directly at native resolution (for future high-res themes).
- Pixi init: one path, WebGL2 only, keep the WebGPU guard; delete diagnostic logging.
- Acceptance: at 1280×720 and 2560×1440, a 1 px checker test sprite renders with no blurred or doubled pixels while the camera pans (Lab test scene).

## 3. Theme pack contract (skeleton only)

Themes live in `apps/client/src/themes/<id>` for now (they depend on client-only code); split into `packages/themes` once a second consumer exists. Create the interface and a `classic` theme that wraps today's textures, so the new pipeline renders the current look.

```ts
interface ThemePack {
    id: string
    renderMode: 'pixel' | 'smooth'
    palette: Palette
    load(ctx: ThemeContext): Promise<void>
    tiles: TileStyle
    character: CharacterStyle
    weapons: Record<WeaponId, WeaponStyle>
    items: Record<ItemId, ItemStyle>
    world: WorldStyle
    ui: UiTokens
}
```

Phase 1 only implements what `classic` needs (one tile texture, current player frames, current weapon and item icons, background). The full contract (auto-tiling, skeleton parts, FX, audio) is specified in phase 2.

## 4. Sprite toolkit (`packages/sprites`)

Pure functions, usable in the browser and in Node.

- `palette(def)`: named colours → indexed palette with ramps (`steel.0..4`).
- `grid(text, legend)`: parse a pixel grid where each character maps to a palette index (`.` transparent). Supports mirroring and layering.
- `canvas(w, h, draw)`: drawing helpers on an indexed buffer: `px`, `line`, `rect`, `ellipse`, `fill`, `outline(colour)`, `rimLight(dir, colour)`, `dither(pattern)`, `noise(seed)`.
- `toImageData(buffer, palette)` and `toTexture(...)` for Pixi; `toPng(...)` for Node.
- `packAtlas(sprites)`: shelf packer → one texture + frame map, 1 px padding with edge extrusion.
- Seeded RNG (`mulberry32`) everywhere; same seed gives identical pixels.
- Acceptance: unit tests for grid parsing, outline, atlas packing and determinism (`npm test -w @game/sprites`).

## 5. Sprite Lab

A second Vite entry, `lab.html`, served at `/lab.html`.

- Left panel: list of sprite sets from the active theme. Centre: each sprite at 1×, 4× and on top of each theme background. Animated sets play with a frame scrubber.
- Controls: theme, palette variant, seed, zoom, background, show grid, show pivot and sockets.
- Test scenes: pixel checker pan test, 8-player stress scene with FPS and draw-call counter.
- `npm run lab:shots`: Playwright opens each Lab page headless and writes `lab-shots/<theme>/<set>.png` for review by Claude or Codex.

## 6. Cleanup

- Delete unused `v2/` renderer, `pixi-test.html`, Pixi diagnostics (done partly in phase 0).
- Remove `apps/server` from `npm run dev` until online play returns in phase 5.

## Done when

- `npm run play` opens the bot match through `GameSession` and the new pipeline, looking the same as before.
- Pixel checker test passes at two resolutions.
- `npm run lab:shots` writes PNGs headless.
- Sprite toolkit tests pass.
