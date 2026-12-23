import type { Rng } from '../../core/random'
import { disc, fill, hGradient, radial, rect, vGradient } from '../canvas'

type Ctx = CanvasRenderingContext2D

const TIERS = [0.2, 0.36, 0.52]
const PIPES = 31
const STALLS_TOP = 0.7

export function paintStage(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#26111f'],
        [0.34, '#421c2b'],
        [0.62, '#341524'],
        [1, '#1c0b14'],
    ])
    ctx.fillRect(0, 0, w, h)
    const x = w / 2
    const size = Math.min(w, h * 1.3)
    glow(ctx, x, h * 0.36, size * 0.52, '#e0924a', 0x3c)
    paintCeiling(ctx, x, h, size)
    paintOrgan(ctx, x, h * 0.62, size)
    paintChandelier(ctx, x, h * 0.15, size * 0.075)
    for (let i = 0; i < 60; i++)
        disc(ctx, '#ffd9942e', rng() * w, rng() * h * 0.7, 0.3 + rng() * 0.6)
}

export function paintHouse(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (const side of [1, -1]) {
        ctx.save()
        if (side < 0) {
            ctx.translate(w, 0)
            ctx.scale(-1, 1)
        }
        for (const [i, at] of TIERS.entries())
            paintTier(ctx, w * (0.31 - i * 0.03), h * at, h * 0.16, rng)
        ctx.restore()
    }
    paintStalls(ctx, w, h, rng)
}

function paintCeiling(ctx: Ctx, x: number, h: number, size: number) {
    ctx.save()
    ctx.globalAlpha = 0.24
    for (let i = 0; i < 4; i++) {
        const rx = size * (0.3 + i * 0.12)
        stroke(
            ctx,
            `M${x - rx} ${h * 0.62}V${h * (0.3 - i * 0.02)}A${rx} ${h * (0.24 + i * 0.03)} 0 0 1 ${x + rx} ${h * (0.3 - i * 0.02)}V${h * 0.62}`,
            i ? '#8a4c3a' : '#b97b4a',
            i ? 2 : 3,
        )
    }
    for (let i = 1; i < 12; i++) {
        const a = Math.PI + (i * Math.PI) / 12
        const c = Math.cos(a),
            s = Math.sin(a)
        stroke(
            ctx,
            `M${x + c * size * 0.3} ${h * 0.3 + s * h * 0.24}L${x + c * size * 0.66} ${h * 0.24 + s * h * 0.33}`,
            '#7c4436',
            1.2,
        )
        disc(ctx, '#c48a52', x + c * size * 0.42, h * 0.28 + s * h * 0.27, 2)
    }
    ctx.restore()
}

function paintOrgan(ctx: Ctx, x: number, foot: number, size: number) {
    const pitch = size * 0.0115
    const half = (PIPES * pitch) / 2
    const tall = size * 0.2
    ctx.save()
    ctx.globalAlpha = 0.46
    for (const side of [-1, 1]) {
        const at = x + side * half * 0.72
        const top = foot - tall * 1.14
        fill(
            ctx,
            '#3a1822',
            `M${at - half * 0.34} ${foot}V${top}Q${at} ${top - tall * 0.2} ${at + half * 0.34} ${top}V${foot}Z`,
        )
        stroke(
            ctx,
            `M${at - half * 0.34} ${top}Q${at} ${top - tall * 0.2} ${at + half * 0.34} ${top}`,
            '#a5693f',
            1.4,
        )
    }
    fill(
        ctx,
        '#3a1822',
        `M${x - half * 0.44} ${foot}V${foot - tall * 1.04}Q${x} ${foot - tall * 1.34} ${x + half * 0.44} ${foot - tall * 1.04}V${foot}Z`,
    )
    stroke(
        ctx,
        `M${x - half * 0.44} ${foot - tall * 1.04}Q${x} ${foot - tall * 1.34} ${x + half * 0.44} ${foot - tall * 1.04}`,
        '#a5693f',
        1.4,
    )
    for (let i = 0; i < PIPES; i++) {
        const k = i - (PIPES - 1) / 2
        const group = Math.abs(k) < 5.5 ? Math.abs(k) : Math.abs(Math.abs(k) - 10.5)
        const height = tall * (1 - group * 0.075)
        const left = x + k * pitch - pitch * 0.42
        ctx.fillStyle = hGradient(ctx, left, left + pitch * 0.84, [
            [0, '#74432f'],
            [0.4, '#c48c52'],
            [1, '#74432f'],
        ])
        ctx.beginPath()
        ctx.roundRect(left, foot - height, pitch * 0.84, height, [pitch * 0.4, pitch * 0.4, 0, 0])
        ctx.fill()
        const mouth = foot - tall * 0.16 - group * 1.6
        fill(
            ctx,
            '#2c121a',
            `M${left + pitch * 0.14} ${mouth}L${left + pitch * 0.42} ${mouth - pitch * 0.7}L${left + pitch * 0.7} ${mouth}Z`,
        )
    }
    rect(ctx, '#7e4a34', x - half * 1.14, foot, half * 2.28, 5)
    rect(ctx, '#c08a50', x - half * 1.14, foot, half * 2.28, 1.2)
    rect(ctx, '#46202a', x - half * 1.06, foot + 5, half * 2.12, size * 0.05)
    for (let i = 0; i < 11; i++)
        disc(ctx, '#a5693f', x + (i - 5) * half * 0.19, foot + 5 + size * 0.025, 1.6)
    ctx.restore()
}

function paintChandelier(ctx: Ctx, x: number, y: number, r: number) {
    glow(ctx, x, y, r * 2.4, '#ffce86', 0x40)
    ctx.save()
    ctx.globalAlpha = 0.52
    stroke(ctx, `M${x} 0V${y - r * 0.5}`, '#8f6238', 1)
    for (const [k, dy] of [
        [1, 0],
        [0.62, -r * 0.34],
        [0.28, -r * 0.6],
    ] as const) {
        stroke(
            ctx,
            `M${x - r * k} ${y + dy}Q${x} ${y + dy + r * 0.36 * k} ${x + r * k} ${y + dy}`,
            '#c99250',
            1.4,
        )
        const count = Math.round(4 + k * 7)
        for (let i = 0; i <= count; i++) {
            const t = (i / count) * 2 - 1
            const cy = y + dy + (1 - t * t) * r * 0.18 * k
            disc(ctx, '#ffe9bd', x + t * r * k, cy - 2.4, 1.2)
            stroke(ctx, `M${x + t * r * k} ${cy + 1}v${2.4 + (1 - t * t) * 3}`, '#f0cf96a0', 0.6)
        }
    }
    ctx.restore()
}

function paintTier(ctx: Ctx, reach: number, y: number, depth: number, rng: Rng) {
    const edge = (dy: number, lift: number) =>
        `M-6 ${y + dy}Q${reach * 0.66} ${y + dy + 3} ${reach} ${y + dy - lift}`
    const lift = depth * 0.17
    const back = (from: number, to: number) =>
        `${edge(from, lift)}V${y + to - lift}Q${reach * 0.66} ${y + to + 3} -6 ${y + to}Z`
    ctx.save()
    ctx.globalAlpha = 0.6
    fill(ctx, '#200c15', back(-depth * 0.72, 0))
    for (let i = 0; i < 3; i++) {
        const x = reach * (0.16 + i * 0.3)
        glow(ctx, x, y - depth * 0.42, depth * 0.36, '#e39a56', 0x3a)
        stroke(ctx, `M${x} ${y - depth * 0.62}v4`, '#b57c46', 0.8)
        disc(ctx, '#ffdfa6', x, y - depth * 0.42 - 5, 1.3)
    }
    for (let x = 6; x < reach - 6; x += 9 + rng() * 6) {
        const seat = y - 1 - (x > reach * 0.66 ? ((x / reach - 0.66) / 0.34) * lift * 0.8 : 0)
        const s = 0.85 + rng() * 0.3
        disc(ctx, '#4a2530', x, seat - 7.4 * s, 2.7 * s)
        fill(
            ctx,
            '#4a2530',
            `M${x - 5 * s} ${seat + 2}Q${x - 4 * s} ${seat - 4.6 * s} ${x} ${seat - 4.8 * s}Q${x + 4 * s} ${seat - 4.6 * s} ${x + 5 * s} ${seat + 2}Z`,
        )
    }
    ctx.fillStyle = vGradient(ctx, y - lift, y + depth * 0.2, [
        [0, '#8a4c3a'],
        [1, '#4c222a'],
    ])
    ctx.fill(new Path2D(back(0, depth * 0.17)))
    stroke(ctx, edge(0, lift), '#c78f56', 1.3)
    stroke(ctx, edge(depth * 0.17, lift), '#94593c', 0.9)
    for (let x = 8; x < reach - 6; x += 15) {
        const k = x > reach * 0.5 ? ((x / reach - 0.5) / 0.5) ** 2 * lift : 0
        const at = y + depth * 0.09 - k + 1
        stroke(
            ctx,
            `M${x - 5} ${at - 1.6}Q${x} ${at + 4} ${x + 5} ${at - 1.6}M${x} ${at - 2.4}v2`,
            '#bd8350',
            0.8,
        )
    }
    ctx.restore()
}

function paintStalls(ctx: Ctx, w: number, h: number, rng: Rng) {
    const top = h * STALLS_TOP
    ctx.fillStyle = vGradient(ctx, top - h * 0.06, h, [
        [0, '#1c0b1400'],
        [0.24, '#1f0d16d0'],
        [1, '#170810'],
    ])
    ctx.fillRect(0, top - h * 0.06, w, h)
    for (let y = top, i = 0; y < h; i++) {
        const size = 9 + i * 2.2
        ctx.save()
        ctx.globalAlpha = 0.5 - i * 0.045 > 0.12 ? 0.5 - i * 0.045 : 0.12
        for (let x = -size + (i % 2) * size * 0.55; x < w + size; x += size * 1.14) {
            fill(
                ctx,
                '#4e1b2a',
                `M${x} ${y + size}V${y + size * 0.3}Q${x + size / 2} ${y - size * 0.2} ${x + size} ${y + size * 0.3}V${y + size}Z`,
            )
            stroke(
                ctx,
                `M${x + 1} ${y + size * 0.3}Q${x + size / 2} ${y - size * 0.14} ${x + size - 1} ${y + size * 0.3}`,
                '#87404a',
                0.7,
            )
            if (rng() < 0.12) disc(ctx, '#34121e', x + size / 2, y - size * 0.12, size * 0.26)
        }
        ctx.restore()
        y += size * 0.92
    }
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
    ctx.fillStyle = radial(ctx, x, y, r, [
        [0, color + alpha.toString(16).padStart(2, '0')],
        [
            0.5,
            color +
                Math.round(alpha * 0.36)
                    .toString(16)
                    .padStart(2, '0'),
        ],
        [1, color + '00'],
    ])
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

function stroke(ctx: Ctx, path: string, color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}
