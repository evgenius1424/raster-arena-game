import * as PIXI from 'pixi.js'
import { theme, world, shadows, entities } from './app'
import { Map } from '../game/map'
import { now } from './clock'
import { FX } from './fx'
const rain = new PIXI.Container(), gloss = new PIXI.Container(), drops = [], streaks = []
let seed = 5
const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const SL = 0.16, W = 32, H = 16
let last = 0
export function weather(players) {
    if (theme.id !== 'noir' || !Map.getCols()) return
    if (!drops.length) {
        world.addChildAt(rain, world.getChildIndex(shadows)); world.addChildAt(gloss, world.getChildIndex(shadows))
        for (let i = 0; i < 230; i++) { const s = new PIXI.Sprite(FX.strip); s.anchor.set(1, .5); s.tint = 0xe6f1fb; s.rotation = Math.atan2(1, -SL); rain.addChild(s); const p = new PIXI.Sprite(FX.glow); p.anchor.set(.5); p.tint = 0xe6f1fb; rain.addChild(p); drops.push({ s, p, t: 1e9 }) ; reset(drops[i], true) }
        for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) { const s = new PIXI.Sprite(FX.strip); s.anchor.set(1, .5); s.rotation = -Math.PI / 2; gloss.addChild(s); streaks.push(s) }
    }
    const t = now(), dt = last ? Math.min(50, t - last) / 1000 : 0; last = t
    for (const d of drops) {
        d.y += d.v * dt; d.x -= d.v * SL * dt
        if (d.y < d.land) { d.s.visible = true; d.p.visible = false; d.s.position.set(d.x, d.y) }
        else { d.s.visible = false; d.age += dt; d.p.visible = true; d.p.position.set(d.lx, d.land); const k = d.age / .16; d.p.scale.set((3 + 9 * k) / 128, (3 + 1 * k) / 128); d.p.alpha = .9 * (1 - k); if (k >= 1) reset(d) }
    }
    players.forEach((p, i) => { for (let k = 0; k < 5; k++) { const s = streaks[i * 5 + k]; if (!s) return
        const c = Math.floor(p.x / W); let r = Math.floor(p.y / H); while (r < Map.getRows() && !Map.isBrick(c, r)) r++
        const dy = r * H - p.y; s.visible = !p.dead && dy < 60 && (wet(c) === r || r === Map.getRows() - 1); s.position.set(p.x + (k - 2) * 3.4 + Math.sin(t / 130 + k * 2 + i) * .8, r * H + 1); s.width = 13 - Math.abs(k - 2) * 2; s.height = 2.6; s.tint = parseInt(theme.skinColor(p.skin ?? p.skinId ?? 'b').slice(1), 16) || 0xffffff; s.alpha = .6 * (1 - Math.max(0, dy - 24) / 40) } })
}
function wet(c) { let r = 0; while (Map.isBrick(c, r)) r++; while (r < Map.getRows() && !Map.isBrick(c, r)) r++; return r }
function reset(d, any) {
    const cols = Map.getCols(), rows = Map.getRows()
    d.x = R() * cols * W; let r = 0; while (r < rows && Map.isBrick(Math.floor(d.x / W), r)) r++
    d.y = r * H; d.v = 620 + R() * 260; d.age = 0
    let x = d.x, y = d.y; while (y < rows * H && !Map.isBrick(Math.floor(x / W), Math.floor(y / H))) { y += 2; x -= 2 * SL }
    d.land = Math.round(y / H) * H; d.lx = x; if (Math.abs(d.land-y)>4) d.land = y
    if (any) { const k = R(); d.x -= (d.land - d.y) * k * SL; d.y += (d.land - d.y) * k }
    d.s.scale.set((9 + R() * 9) / 64, 1.0 / 16); d.s.alpha = .3 + R() * .3
}
