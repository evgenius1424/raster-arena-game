import { createRandom, type Rng } from '../../core/random'
import { radial, rgba, vGradient } from '../canvas'
import type { Opening } from '../scenery'
import { C } from './palette'

type Ctx = CanvasRenderingContext2D

const FRAME = '#2b3549'
const LIT = ['#ffb347', '#ff8f2e', '#45f3ff']

export function paintFurnaceSky(ctx: Ctx, w: number, h: number, seed: number) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#0b1326'],
        [0.5, '#232a48'],
        [0.8, '#5a3040'],
        [1, '#a34a28'],
    ])
    ctx.fillRect(0, 0, w, h)
    const rng = createRandom(seed ^ 0xa11)
    for (let i = 0; i < 4; i++) {
        const x = (0.12 + i * 0.26 + rng() * 0.06) * w
        ctx.fillStyle = radial(ctx, x, h, 190, [
            [0, rgba('#ffb060', 0.4)],
            [1, rgba('#ff7a30', 0)],
        ])
        ctx.fillRect(x - 190, h - 190, 380, 190)
    }
    skyline(ctx, w, h, rng, { color: '#1c2440', low: 0.2, high: 0.5, width: 54 })
}

export function paintMills(ctx: Ctx, w: number, h: number, seed: number) {
    const rng = createRandom(seed ^ 0xa12)
    skyline(ctx, w, h, rng, { color: '#10172a', low: 0.45, high: 0.8, width: 78 })
    for (const at of [0.22, 0.62]) gantry(ctx, w * at, h * (at + 0.1), 230)
}

export function outlineBay({ x, y, width, height }: Opening) {
    const cut = 22
    return new Path2D(
        `M${x + cut} ${y} H${x + width - cut} L${x + width} ${y + cut} V${y + height} H${x} V${y + cut}Z`,
    )
}

export function paintBayFrame(ctx: Ctx, opening: Opening) {
    const { x, y, width, height } = opening
    const outline = outlineBay(opening)
    ctx.strokeStyle = C.wallSeam
    ctx.lineWidth = 9
    ctx.stroke(outline)
    ctx.strokeStyle = FRAME
    ctx.lineWidth = 5
    ctx.stroke(outline)
    ctx.fillStyle = FRAME
    for (const at of [1 / 3, 2 / 3]) ctx.fillRect(x + width * at - 1.5, y, 3, height)
    ctx.fillRect(x, y + height * 0.52, width, 3)
}

function skyline(
    ctx: Ctx,
    w: number,
    h: number,
    rng: Rng,
    { color, low, high, width }: { color: string; low: number; high: number; width: number },
) {
    for (let x = -20; x < w; ) {
        const across = width * (0.6 + rng() * 0.9)
        const top = h * (low + rng() * (high - low))
        ctx.fillStyle = color
        ctx.fillRect(x, top, across, h - top)
        const roof = rng()
        if (roof < 0.4) chimney(ctx, x + across * 0.3, top, 50 + rng() * 70)
        else if (roof < 0.7) {
            ctx.beginPath()
            ctx.arc(x + across / 2, top, across * 0.36, Math.PI, 0)
            ctx.fill()
        } else ctx.fillRect(x + across * 0.2, top - 14, across * 0.5, 14)
        for (let y = top + 14; y < h; y += 19)
            for (let lx = x + 8; lx < x + across - 8; lx += 13) {
                if (rng() > 0.13) continue
                ctx.fillStyle = rgba(LIT[Math.floor(rng() * LIT.length)]!, 0.55)
                ctx.fillRect(lx, y, 5, 3)
            }
        x += across + rng() * 26
    }
}

function chimney(ctx: Ctx, x: number, foot: number, height: number) {
    ctx.fill(
        new Path2D(`M${x - 9} ${foot} L${x - 6} ${foot - height} H${x + 6} L${x + 9} ${foot}Z`),
    )
    const color = ctx.fillStyle
    ctx.fillStyle = rgba('#ff4d5e', 0.8)
    ctx.fillRect(x - 1.5, foot - height - 3, 3, 3)
    ctx.fillStyle = color
}

function gantry(ctx: Ctx, x: number, y: number, length: number) {
    ctx.strokeStyle = '#0c1220'
    ctx.lineWidth = 3
    ctx.strokeRect(x, y, length, 16)
    ctx.lineWidth = 1.6
    ctx.beginPath()
    for (let i = 0; i < length; i += 16) {
        ctx.moveTo(x + i, y + 16)
        ctx.lineTo(x + i + 8, y)
        ctx.lineTo(x + i + 16, y + 16)
    }
    ctx.moveTo(x + length * 0.7, y + 16)
    ctx.lineTo(x + length * 0.7, y + 70)
    ctx.stroke()
    ctx.fillStyle = '#0c1220'
    ctx.fillRect(x + length * 0.7 - 9, y + 70, 18, 14)
}
