import type { Rng } from '../../core/random'
import { createArt, disc, fill, glow, rect, rgba, vGradient } from '../canvas'
import type { LiveMap, MapGrid } from '../types'
import { paintWaves } from '../waves'
import { line, type Ctx } from './draw'
import { fbm } from './noise'
import { paintSky } from './sky'
import { paintHeadland, pine } from './town'
import { paintVolcano } from './volcano'

const HORIZON = 0.585
const ROOFS = 48
const DEEP = '#1b2c50'
const HAZE = '#5b3340'

export function paintBay(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const size = Math.min(h, 700, w * 0.85)
    const top = Math.round(h * HORIZON)
    const moon = { x: w * 0.705, y: h * 0.2, r: size * 0.05 }
    const peak = { x: w * 0.44, y: top - size * 0.345, size: size * 0.6 }
    paintSky(ctx, w, top + 2, moon, peak, rng)
    paintVolcano(ctx, peak.x, top + 2, size * 0.62, Math.min(1.6, ctx.getTransform().a))
    farCoast(ctx, w, top, size, rng)
    const land = paintLand(ctx, w, top, size, rng)
    ctx.drawImage(land, 0, 0, w, top + size * 0.08)
    const shore = live?.scenery ? h : h - map.tileH - ROOFS
    paintSea(ctx, w, shore, top, depth, moon.x / w, peak.x / w, rng, live)
    ctx.drawImage(land, 0, 0, w, top + size * 0.08)
    for (const [at, down, scale] of [
        [0.42, 0.05, 0.6],
        [0.6, 0.026, 0.42],
        [0.53, 0.12, 1],
        [0.74, 0.085, 0.8],
    ] as const)
        boat(ctx, w * at, top + size * down, size * 0.02 * scale, rng)
}

function paintLand(ctx: Ctx, w: number, top: number, size: number, rng: Rng) {
    const { canvas, ctx: c } = createArt(w, top + size * 0.08, ctx.getTransform().a)
    paintHeadland(
        c,
        { from: -w * 0.1, to: w * 0.36, foot: top + size * 0.035, peak: size * 0.33 },
        rng,
    )
    paintHeadland(
        c,
        { from: w * 1.12, to: w * 0.76, foot: top + size * 0.03, peak: size * 0.2 },
        rng,
    )
    pine(c, w * 0.93, top - size * 0.12, size * 0.24)
    pine(c, w * 0.985, top - size * 0.13, size * 0.19)
    return canvas
}

function farCoast(ctx: Ctx, w: number, top: number, size: number, rng: Rng) {
    let path = `M0 ${top + 2}`
    for (let x = 0; x <= w; x += 4) {
        const rise = 0.008 + fbm(x / size / 0.2, 5, 4) * 0.045 * (0.5 + 0.5 * Math.cos((x / w) * 9))
        path += `L${x} ${top - rise * size}`
    }
    fill(ctx, '#33202f', `${path}L${w} ${top + 2}Z`)
    for (let i = 0; i < w / 5; i++) {
        const x = rng() * w
        const y = top - rng() ** 2 * size * 0.022
        const warm = rng() < 0.8
        disc(ctx, rgba(warm ? '#ffc27a' : '#ffe9cf', 0.35 + rng() * 0.5), x, y, 0.35 + rng() * 0.3)
    }
}

function paintSea(
    ctx: Ctx,
    w: number,
    h: number,
    top: number,
    depth: number,
    moon: number,
    fire: number,
    rng: Rng,
    live?: LiveMap,
) {
    const mirror = reflect(ctx, w, h, top, moon, fire)
    const waves = createWaves(rng, live)
    if (live && waves) {
        ctx.clearRect(0, top, w, h - top)
        live.sea = {
            x: 0,
            y: top,
            width: w,
            height: h - top,
            depth,
            mirror,
            waves,
            moon,
            fire,
            deep: channels(DEEP),
            haze: channels(HAZE),
        }
        return
    }
    ctx.drawImage(mirror, 0, top, w, h - top)
    for (let i = 0; i < w / 3; i++) {
        const near = rng()
        const y = top + 2 + near ** 1.6 * (h - top)
        const x = rng() * w
        const lit = Math.exp(-(((x / w - moon) / (0.03 + near * 0.12)) ** 2))
        rect(
            ctx,
            rgba('#ffe2b0', 0.05 + lit * 0.45),
            x,
            y,
            3 + rng() * 18 * (0.3 + near),
            0.5 + near * 0.5,
        )
    }
}

function createWaves(rng: Rng, live?: LiveMap) {
    return live ? paintWaves(rng) : null
}

function reflect(ctx: Ctx, w: number, h: number, top: number, moon: number, fire: number) {
    const deep = h - top
    const density = ctx.getTransform().a
    const { canvas, ctx: c } = createArt(w, deep, 0.75)
    c.save()
    c.scale(1, -1)
    c.drawImage(ctx.canvas, 0, 0, w * density, top * density, 0, -top * 1.25, w, top * 1.25)
    c.restore()
    c.fillStyle = vGradient(c, 0, deep, [
        [0, rgba('#28345e', 0.32)],
        [0.35, rgba('#23325c', 0.6)],
        [1, rgba(DEEP, 0.88)],
    ])
    c.fillRect(0, 0, w, deep)
    for (const [at, color, wide, level] of [
        [moon, '#ffdca4', 0.07, 0.34],
        [fire, '#ff8a48', 0.05, 0.2],
    ] as const) {
        c.save()
        c.translate(at * w, 0)
        c.scale((wide * w) / 60, deep / 60)
        glow(c, 0, 6, 60, color, level)
        c.restore()
    }
    return canvas
}

function boat(ctx: Ctx, x: number, y: number, size: number, rng: Rng) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size * (rng() < 0.5 ? -1 : 1), size)
    fill(ctx, rgba('#0a0f1f', 0.55), 'M-2.1 .5Q0 1.25 2.3 .5L1.6 .3H-1.6Z')
    const hull = 'M-2 -.34Q-1.3 -.12 0 -.12T2.25 -.62Q1.9 .28 1.45 .5H-1.35Q-1.8 .2 -2 -.34Z'
    fill(ctx, '#7f3a34', hull)
    fill(ctx, '#d9b48c', 'M-2 -.34Q-1.3 -.12 0 -.12T2.25 -.62L2.17 -.38Q1 .06 0 .06T-1.9 -.1Z')
    line(ctx, '#2b1a24', 'M-.5 -.1V-1.7M-.5 -1.62L.9 -.2', 0.07)
    const level = 0.5 + rng() * 0.2
    glow(ctx, -0.5, -1.2, 2.6, '#ffb765', level)
    disc(ctx, '#ffe6b0', -0.5, -1.2, 0.2)
    for (let i = 0; i < 5; i++)
        rect(
            ctx,
            rgba('#ffb765', 0.4 - i * 0.07),
            -0.75 + (i % 2) * 0.16,
            0.75 + i * 0.36,
            0.5,
            0.12,
        )
    ctx.restore()
}

function channels(hex: string): [number, number, number] {
    const n = parseInt(hex.slice(1), 16)
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
