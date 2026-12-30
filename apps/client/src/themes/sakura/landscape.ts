import type { Rng } from '../../core/random'
import { disc, fill, radial, rect, rgba, shade, vGradient } from '../canvas'
import { cut, type Cuts } from './wind'

type Ctx = CanvasRenderingContext2D
type Tones = [string, string, string]

export const WATERLINE = 0.77
const FAR_BLOSSOM: Tones = ['#cf96b4', '#e6b3c8', '#f6d3dc']

export function paintSky(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#7f98c9'],
        [0.2, '#a9aed3'],
        [0.42, '#dbb9cd'],
        [0.6, '#f6cdbd'],
        [0.76, '#fee3bd'],
        [1, '#f7d9c0'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintSun(ctx, w * 0.69, h * 0.31, Math.min(w, h) * 0.082)
    for (let i = 0; i < 5; i++)
        paintMist(ctx, w * (0.05 + rng() * 0.9), h * (0.09 + i * 0.075), w * 0.24, 0.34, rng)
    paintMountain(ctx, w * 0.36, h * 0.27, h * 0.8, w * 0.62)
    for (let i = 0; i < 6; i++)
        paintMist(ctx, w * (i / 5), h * (0.55 + rng() * 0.12), w * 0.3, 0.5, rng)
}

export function paintShore(ctx: Ctx, w: number, h: number, rng: Rng, cuts?: Cuts) {
    const water = h * WATERLINE
    paintHills(ctx, w, water, h * 0.15, '#93a0c4', rng)
    paintHills(ctx, w, water, h * 0.09, '#7c8cb4', rng)
    paintPagoda(ctx, w * 0.8, water - h * 0.05, h * 0.27)
    paintGrove(ctx, w * 0.7, w * 1.02, water + 2, h * 0.055, FAR_BLOSSOM, rng)
    paintGrove(ctx, -w * 0.02, w * 0.16, water + 2, h * 0.05, FAR_BLOSSOM, rng)
    paintLake(ctx, w, h, water, rng, cuts)
    paintGate(ctx, w * 0.4, h * 0.9, h * 0.17, cuts)
    for (let i = 0; i < 4; i++)
        paintMist(ctx, w * (0.1 + i * 0.28), h * (0.8 + rng() * 0.06), w * 0.24, 0.42, rng)
}

export function blossom(
    ctx: Ctx,
    x: number,
    y: number,
    rx: number,
    ry: number,
    tones: Tones,
    rng: Rng,
) {
    const size = Math.min(rx, ry)
    for (const [layer, color] of tones.entries()) {
        const count = 14 + layer * 8
        for (let i = 0; i < count; i++) {
            const angle = rng() * Math.PI * 2
            const reach = Math.sqrt(rng()) * (1 - layer * 0.12)
            disc(
                ctx,
                color,
                x + Math.cos(angle) * rx * reach - layer * size * 0.06,
                y + Math.sin(angle) * ry * reach - layer * size * 0.17,
                size * (0.36 - layer * 0.11) * (0.7 + rng() * 0.6),
            )
        }
    }
}

function paintSun(ctx: Ctx, x: number, y: number, r: number) {
    const reach = r * 4
    ctx.fillStyle = radial(ctx, x, y, reach, [
        [0, '#fff4d4c0'],
        [0.3, '#ffeccb70'],
        [1, '#ffe6c800'],
    ])
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    disc(ctx, '#fff3d6', x, y, r)
}

function paintMountain(ctx: Ctx, x: number, top: number, foot: number, spread: number) {
    const rise = foot - top
    const crater = spread * 0.045
    const side = (k: number) =>
        `C${x + k * crater * 2.1} ${top + rise * 0.2} ${x + k * spread * 0.3} ${foot - rise * 0.3} ${x + k * spread} ${foot}`
    const body = `M${x - spread} ${foot} C${x - spread * 0.3} ${foot - rise * 0.3} ${x - crater * 2.1} ${top + rise * 0.2} ${x - crater} ${top} Q${x - crater * 0.3} ${top + 3} ${x} ${top + 1} T${x + crater} ${top} ${side(1)}Z`
    ctx.save()
    ctx.fillStyle = vGradient(ctx, top, foot, [
        [0, '#7585b5'],
        [0.45, '#8f9cc6'],
        [1, '#d9c2d0'],
    ])
    ctx.fill(new Path2D(body))
    ctx.clip(new Path2D(body))
    paintGullies(ctx, x, top, rise, spread)
    const snow = [
        [-1.4, 0.3],
        [-1.02, 0.2],
        [-0.84, 0.3],
        [-0.68, 0.19],
        [-0.52, 0.34],
        [-0.36, 0.18],
        [-0.22, 0.27],
        [-0.08, 0.17],
        [0.08, 0.31],
        [0.22, 0.18],
        [0.38, 0.35],
        [0.54, 0.2],
        [0.7, 0.29],
        [0.88, 0.2],
        [1.06, 0.32],
        [1.4, 0.24],
    ] as const
    const reach = spread * 0.21
    const edge = snow.map(([a, b]) => `L${x + a * reach} ${top + b * rise}`).join(' ')
    fill(ctx, '#f8f3f4', `M${x - reach * 1.4} ${top - 4} ${edge} L${x + reach * 1.4} ${top - 4}Z`)
    ctx.globalAlpha = 0.24
    fill(
        ctx,
        '#7480b4',
        `M${x + crater * 0.3} ${top - 4} L${x + spread * 0.05} ${top + rise * 0.24} L${x + spread * 0.03} ${top + rise * 0.5} L${x + spread * 0.12} ${foot} H${x + spread} V${top - 4}Z`,
    )
    ctx.restore()
}

function paintGullies(ctx: Ctx, x: number, top: number, rise: number, spread: number) {
    for (let i = -6; i <= 6; i++) {
        const reach = (i / 6) * spread * 0.62
        ctx.strokeStyle = i % 2 ? '#5f70a83a' : '#c9cdec40'
        ctx.lineWidth = spread * (i % 2 ? 0.011 : 0.007)
        ctx.stroke(
            new Path2D(
                `M${x + reach * 0.12} ${top + rise * 0.1} Q${x + reach * 0.36} ${top + rise * (0.5 + (i % 3) * 0.04)} ${x + reach} ${top + rise * (0.86 - Math.abs(i % 3) * 0.08)}`,
            ),
        )
    }
}

function paintMist(ctx: Ctx, x: number, y: number, width: number, alpha: number, rng: Rng) {
    ctx.fillStyle = rgba('#fff3e6', alpha)
    ctx.beginPath()
    const thick = width * 0.026
    for (let i = 0; i < 3; i++) {
        const length = width * (0.5 + rng() * 0.5)
        const left = x - length / 2 + (rng() - 0.5) * width * 0.4
        ctx.roundRect(left, y + i * thick * 0.96, length, thick, thick / 2)
    }
    ctx.fill()
}

function paintHills(ctx: Ctx, w: number, foot: number, rise: number, color: string, rng: Rng) {
    const a = rng() * 6
    const b = rng() * 6
    const at = (x: number) =>
        foot -
        rise * (0.52 + 0.3 * Math.sin(x / (w * 0.13) + a) + 0.16 * Math.sin(x / (w * 0.05) + b))
    let path = `M0 ${foot + 4}`
    for (let x = 0; x <= w + 6; x += 6) path += ` L${x} ${at(x)}`
    ctx.fillStyle = vGradient(ctx, foot - rise, foot, [
        [0, color],
        [1, shade(color, 0.45)],
    ])
    ctx.fill(new Path2D(`${path} V${foot + 4}Z`))
    for (let x = rng() * 12; x < w; x += 7 + rng() * 26)
        paintPine(ctx, x, at(x) + 2, rise * 0.24, color)
}

function paintPine(ctx: Ctx, x: number, y: number, size: number, color: string) {
    rect(ctx, color, x - size * 0.05, y - size, size * 0.1, size)
    ctx.fillStyle = color
    ctx.beginPath()
    for (const [dx, dy, r] of [
        [-0.16, 0.5, 0.42],
        [0.2, 0.7, 0.38],
        [0, 1, 0.32],
    ] as const) {
        ctx.moveTo(x + (dx + r) * size, y - dy * size)
        ctx.ellipse(x + dx * size, y - dy * size, r * size, size * 0.13, 0, 0, Math.PI * 2)
    }
    ctx.fill()
}

function paintPagoda(ctx: Ctx, x: number, foot: number, height: number) {
    const wall = '#a98294'
    const roof = '#5f6a94'
    const lit = '#ffe2ac'
    const storey = height * 0.155
    rect(ctx, '#8d8aa8', x - height * 0.24, foot - 4, height * 0.48, 9)
    for (let i = 0; i < 5; i++) {
        const y = foot - 4 - i * storey
        const half = height * (0.155 - i * 0.017)
        const eave = half * 1.72
        rect(ctx, wall, x - half, y - storey, half * 2, storey)
        for (let k = -1; k <= 1; k++)
            rect(
                ctx,
                k ? '#cfaeb0' : lit,
                x + k * half * 0.6 - half * 0.17,
                y - storey * 0.52,
                half * 0.34,
                storey * 0.42,
            )
        const top = y - storey * 1.02
        fill(
            ctx,
            roof,
            `M${x - eave} ${top + storey * 0.26} Q${x - half * 0.9} ${top + storey * 0.16} ${x - half * 0.7} ${top - storey * 0.18} H${x + half * 0.7} Q${x + half * 0.9} ${top + storey * 0.16} ${x + eave} ${top + storey * 0.26} L${x + eave * 0.9} ${top + storey * 0.38} H${x - eave * 0.9}Z`,
        )
        rect(ctx, '#8f98bd', x - eave * 0.82, top + storey * 0.3, eave * 1.64, 0.8)
    }
    const peak = foot - 4 - 5 * storey - storey * 0.18
    rect(ctx, roof, x - 0.7, peak - height * 0.17, 1.4, height * 0.17)
    for (let i = 0; i < 5; i++)
        rect(ctx, roof, x - 2.6 + i * 0.3, peak - 3 - i * 2.6, 5.2 - i * 0.6, 1.1)
}

function paintLake(ctx: Ctx, w: number, h: number, top: number, rng: Rng, cuts?: Cuts) {
    ctx.fillStyle = vGradient(ctx, top, h, [
        [0, '#f6d9c4'],
        [0.3, '#d5bccf'],
        [1, '#8fa2ca'],
    ])
    ctx.fillRect(0, top, w, h - top)
    for (let i = 0; i < w / 5; i++) {
        const depth = rng()
        const length = (6 + rng() * 26) * (0.5 + depth)
        rect(
            ctx,
            rng() < 0.6 ? '#fff4e288' : '#7f8fbe55',
            rng() * w,
            top + 2 + depth * depth * (h - top),
            length,
            0.7 + depth * 0.7,
        )
    }
    for (let i = 0; i < 16; i++) {
        const width = w * (0.11 - i * 0.004) * (0.6 + rng() * 0.5)
        reflection(
            ctx,
            cuts,
            '#fff3d6b0',
            w * 0.69 - width / 2,
            top + 2 + i * (h - top) * 0.035,
            width,
            1.2,
        )
    }
}

function reflection(
    ctx: Ctx,
    cuts: Cuts | undefined,
    color: string,
    x: number,
    y: number,
    w: number,
    h: number,
) {
    // On single-layer maps keep strokes that would slide over a roof under its tiles.
    const grid = cuts?.foreground
    if (grid) {
        for (let col = Math.floor((x - 3) / grid.tileW); col * grid.tileW < x + w + 3; col++) {
            if (
                grid.solid(col, Math.floor(y / grid.tileH)) ||
                grid.solid(col, Math.floor((y + h) / grid.tileH))
            )
                return rect(ctx, color, x, y, w, h)
        }
    }
    const stroke = cut(ctx, cuts, 'reflection', x + w / 2, y + h / 2, Math.ceil(w) + 2, 4)
    rect(stroke, color, x, y, w, h)
}

function paintGate(ctx: Ctx, x: number, foot: number, height: number, cuts?: Cuts) {
    const red = '#c86a5c'
    const dark = '#8f4b58'
    const half = height * 0.42
    const post = height * 0.075
    ctx.save()
    ctx.globalAlpha = 0.3
    for (const side of [-1, 1])
        for (let i = 0; i < 7; i++)
            reflection(
                ctx,
                cuts,
                dark,
                x + side * half * 0.92 - post / 2 + Math.sin(i * 2) * 1.4,
                foot + i * 3,
                post,
                1.7,
            )
    ctx.restore()
    for (const side of [-1, 1]) {
        const base = x + side * half * 0.96
        const top = x + side * half * 0.84
        fill(
            ctx,
            red,
            `M${base - post / 2} ${foot} L${top - post / 2} ${foot - height * 0.9} H${top + post / 2} L${base + post / 2} ${foot}Z`,
        )
        fill(
            ctx,
            '#e0907a',
            `M${base + post * 0.2} ${foot} L${top + post * 0.2} ${foot - height * 0.9} H${top + post / 2} L${base + post / 2} ${foot}Z`,
        )
        rect(ctx, dark, base - post * 0.7, foot - height * 0.07, post * 1.4, height * 0.07)
    }
    rect(ctx, red, x - half * 1.12, foot - height * 0.68, half * 2.24, height * 0.065)
    rect(ctx, dark, x - half * 1.12, foot - height * 0.63, half * 2.24, height * 0.018)
    rect(ctx, red, x - post * 0.4, foot - height * 0.84, post * 0.8, height * 0.18)
    const beam = foot - height * 0.88
    const lift = height * 0.055
    const end = half * 1.42
    fill(
        ctx,
        red,
        `M${x - end * 0.95} ${beam - lift * 0.6} Q${x} ${beam + lift * 0.5} ${x + end * 0.95} ${beam - lift * 0.6} V${beam + lift * 0.7} Q${x} ${beam + lift * 1.5} ${x - end * 0.95} ${beam + lift * 0.7}Z`,
    )
    fill(
        ctx,
        '#5c5273',
        `M${x - end} ${beam - lift * 1.9} Q${x} ${beam - lift * 0.4} ${x + end} ${beam - lift * 1.9} L${x + end * 0.96} ${beam - lift * 0.5} Q${x} ${beam + lift * 0.7} ${x - end * 0.96} ${beam - lift * 0.5}Z`,
    )
}

function paintGrove(
    ctx: Ctx,
    from: number,
    to: number,
    foot: number,
    size: number,
    tones: Tones,
    rng: Rng,
) {
    const trunk = shade(tones[0], -0.45)
    for (let x = from; x < to; x += size * (0.9 + rng() * 0.6)) {
        const y = foot - size * (0.75 + rng() * 0.35)
        ctx.strokeStyle = trunk
        ctx.lineWidth = size * 0.11
        ctx.stroke(
            new Path2D(
                `M${x} ${foot} Q${x + size * 0.1} ${y + size * 0.5} ${x - size * 0.04} ${y} M${x + size * 0.04} ${y + size * 0.4} L${x + size * 0.42} ${y}`,
            ),
        )
        blossom(ctx, x, y, size * 0.85, size * 0.52, tones, rng)
    }
}
