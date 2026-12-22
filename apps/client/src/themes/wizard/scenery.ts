import { createRandom, type Rng } from '../../core/random'
import { radial, rgba, shade, vGradient } from '../canvas'
import type { Opening } from '../scenery'
import { W } from './palette'

type Ctx = CanvasRenderingContext2D

export function paintNightSky(ctx: Ctx, w: number, h: number, seed: number) {
    const rng = createRandom(seed ^ 0xb11)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#141a48'],
        [0.55, '#33407e'],
        [1, '#6d6aa8'],
    ])
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < (w * h) / 2600; i++) {
        ctx.fillStyle = rgba('#ffffff', 0.2 + rng() * 0.6)
        const size = rng() < 0.12 ? 1.8 : 1
        ctx.fillRect(rng() * w, rng() * h * 0.7, size, size)
    }
    paintMoon(ctx, w * 0.56, h * 0.24)
    for (const [foot, color] of [
        [0.72, '#3b4583'],
        [0.84, '#303a70'],
    ] as const)
        paintHills(ctx, w, h, h * foot, color, rng)
}

export function paintCastles(ctx: Ctx, w: number, h: number, seed: number) {
    const rng = createRandom(seed ^ 0xb12)
    for (let x = 20; x < w; x += 70 + rng() * 80) {
        const width = 26 + rng() * 26
        const top = h * (0.34 + rng() * 0.44)
        ctx.fillStyle = '#1b1c40'
        ctx.fillRect(x, top, width, h - top)
        ctx.fillRect(x - 4, top, width + 8, 7)
        const tip = top - width * (1 + rng() * 0.5)
        ctx.fill(new Path2D(`M${x - 5} ${top} L${x + width / 2} ${tip} L${x + width + 5} ${top}Z`))
        ctx.fillRect(x + width, top + 60 + rng() * 60, 90, h)
        for (let y = top + 18; y < h; y += 26) {
            if (rng() > 0.5) continue
            ctx.fillStyle = rgba(W.goldHi, 0.7)
            ctx.fillRect(x + width / 2 - 2, y, 4, 7)
        }
    }
}

export function outlineArch({ x, y, width, height }: Opening) {
    const spring = y + width * 0.52
    const middle = x + width / 2
    return new Path2D(
        `M${x} ${y + height} V${spring} Q${x} ${y + width * 0.14} ${middle} ${y}` +
            ` Q${x + width} ${y + width * 0.14} ${x + width} ${spring} V${y + height}Z`,
    )
}

export function paintArchFrame(ctx: Ctx, opening: Opening) {
    const { x, y, width, height } = opening
    const outline = outlineArch(opening)
    ctx.strokeStyle = W.wallMortar
    ctx.lineWidth = 11
    ctx.stroke(outline)
    ctx.strokeStyle = shade(W.stoneLow, -0.1)
    ctx.lineWidth = 7
    ctx.stroke(outline)
    ctx.strokeStyle = W.stoneMid
    ctx.lineWidth = 1.4
    ctx.stroke(outline)
    ctx.fillStyle = shade(W.stoneLow, -0.1)
    for (const at of [1 / 3, 2 / 3])
        ctx.fillRect(x + width * at - 2, y + width * 0.12, 4, height - width * 0.12)
}

function paintMoon(ctx: Ctx, x: number, y: number) {
    ctx.fillStyle = radial(ctx, x, y, 110, [
        [0, rgba('#d8e0ff', 0.32)],
        [1, rgba('#d8e0ff', 0)],
    ])
    ctx.fillRect(x - 110, y - 110, 220, 220)
    ctx.fillStyle = '#f0ecdf'
    ctx.beginPath()
    ctx.arc(x, y, 30, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d3cfd6'
    for (const [dx, dy, r] of [
        [-10, -8, 6],
        [8, 6, 8],
        [-6, 13, 4],
    ] as const) {
        ctx.beginPath()
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
        ctx.fill()
    }
}

function paintHills(ctx: Ctx, w: number, h: number, foot: number, color: string, rng: Rng) {
    const phase = rng() * 6
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x <= w; x += 12)
        ctx.lineTo(x, foot + 26 * Math.sin(x / 90 + phase) + 12 * Math.sin(x / 31 + phase * 2))
    ctx.lineTo(w, h)
    ctx.fill()
}
