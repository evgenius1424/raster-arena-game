import type { Rng } from '../../core/random'
import { disc, fill, glow, rect, stroke, vGradient } from '../canvas'

type Ctx = CanvasRenderingContext2D

const HORIZON = 0.6

export function paintNight(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, 0, h * HORIZON, [
        [0, '#122036'],
        [0.5, '#1c3a4b'],
        [1, '#34595a'],
    ])
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
        const y = rng() ** 1.5 * h * 0.44
        disc(ctx, rng() < 0.2 ? '#ffe9c08c' : '#d5e8f078', rng() * w, y, 0.3 + rng() * 0.55)
    }
    const moon = Math.min(w, h) * 0.022
    glow(ctx, w * 0.78, h * 0.13, moon * 5, '#e8f0dc', 0.16)
    const [mx, my] = [w * 0.78, h * 0.13]
    fill(
        ctx,
        '#dfe6d2b0',
        `M${mx - moon * 0.3} ${my - moon}A${moon} ${moon} 0 1 1 ${mx - moon} ${my + moon * 0.3}A${moon * 0.86} ${moon * 0.86} 0 0 0 ${mx - moon * 0.3} ${my - moon}Z`,
    )
    hills(ctx, w, h * (HORIZON - 0.08), h * 0.05, '#25484c', rng)
    hills(ctx, w, h * (HORIZON - 0.03), h * 0.035, '#1f4144', rng)
    for (let x = -10; x < w + 20; x += 16 + rng() * 16)
        paintTree(ctx, x, h * (HORIZON + 0.012), h * (0.05 + rng() * 0.06), rng)
}

export function paintParty(ctx: Ctx, w: number, h: number, rng: Rng) {
    const ground = h * HORIZON
    ctx.fillStyle = vGradient(ctx, ground, h, [
        [0, '#234b45'],
        [0.3, '#1a3b39'],
        [1, '#102527'],
    ])
    ctx.fillRect(0, ground, w, h - ground)
    for (let i = 0; i < w * 0.7; i++) {
        const t = rng()
        const y = ground + t * (h - ground)
        stroke(ctx, `M${rng() * w} ${y}m0 0q.6 ${-2 - t * 3} 1.6 ${-3 - t * 4}`, '#3f6d5a30', 0.7)
    }
    const size = Math.min(w, h * 1.3)
    paintAisle(ctx, w / 2, ground, h)
    paintMarquee(ctx, w / 2, ground + 6, size * 0.36)
    paintTables(ctx, w, ground, h)
    for (const side of [-1, 1]) {
        paintLights(ctx, w / 2 + side * w * 0.56, h * 0.2, w / 2, ground - size * 0.14, h * 0.08)
        paintLights(
            ctx,
            w / 2 + side * w * 0.56,
            h * 0.42,
            w / 2 + side * size * 0.2,
            ground - size * 0.07,
            h * 0.04,
        )
    }
}

function hills(ctx: Ctx, w: number, y: number, rise: number, color: string, rng: Rng) {
    let path = `M0 ${y}`
    for (let x = 0; x < w; x += w / 4)
        path += `Q${x + w / 8} ${y - rise * (0.4 + rng() * 1.2)} ${x + w / 4} ${y + (rng() - 0.5) * rise * 0.4}`
    fill(ctx, color, `${path}V${y + rise * 5}H0Z`)
}

function paintTree(ctx: Ctx, x: number, y: number, size: number, rng: Rng) {
    const color = ['#1c3b3d', '#204244', '#19373a'][Math.floor(rng() * 3)]!
    rect(ctx, '#142c30', x - size * 0.04, y - size * 0.5, size * 0.08, size * 0.5)
    for (let i = 0; i < 9; i++) {
        const a = rng() * Math.PI * 2
        disc(
            ctx,
            color,
            x + Math.cos(a) * size * 0.26,
            y - size * 0.72 + Math.sin(a) * size * 0.24,
            size * (0.17 + rng() * 0.1),
        )
    }
    for (let i = 0; i < 7; i++)
        disc(
            ctx,
            '#3b645a38',
            x + (rng() - 0.6) * size * 0.5,
            y - size * (0.7 + rng() * 0.3),
            size * 0.05,
        )
}

function paintMarquee(ctx: Ctx, x: number, y: number, width: number) {
    const half = width / 2
    const eave = y - width * 0.18
    const peak = y - width * 0.42
    const top = (px: number, tall: number) => eave - (eave - peak) * tall * (1 - Math.abs(px) * 0.1)
    ctx.save()
    ctx.globalAlpha = 0.42
    glow(ctx, x, y - width * 0.12, width * 0.74, '#ffc27a', 0.36)
    ctx.fillStyle = vGradient(ctx, eave, y, [
        [0, '#e9c48e'],
        [1, '#b98f64'],
    ])
    ctx.fillRect(x - half * 0.94, eave, half * 1.88, y - eave)
    for (let i = 0; i < 13; i++) {
        const gx = x - half * 0.84 + i * half * 0.14
        const s = width * 0.015
        const lift = i % 3 === 1 ? s : 0
        disc(ctx, '#6f5547', gx, y - s * 3.5 - lift, s * 0.72)
        fill(
            ctx,
            '#6f5547',
            `M${gx - s} ${y}V${y - s * 1.8 - lift}Q${gx} ${y - s * 3.4 - lift} ${gx + s} ${y - s * 1.8 - lift}V${y}Z`,
        )
    }
    const roof = `M${x - half} ${eave}Q${x - half * 0.72} ${eave - width * 0.05} ${x - half * 0.5} ${top(-0.5, 0.72)}Q${x - half * 0.3} ${eave - width * 0.08} ${x} ${top(0, 1)}Q${x + half * 0.3} ${eave - width * 0.08} ${x + half * 0.5} ${top(0.5, 0.72)}Q${x + half * 0.72} ${eave - width * 0.05} ${x + half} ${eave}Z`
    ctx.fillStyle = vGradient(ctx, peak, eave, [
        [0, '#c9bfae'],
        [1, '#eadcc2'],
    ])
    ctx.fill(new Path2D(roof))
    for (const k of [-0.5, 0, 0.5]) {
        const px = x + half * k
        const py = top(k, k ? 0.72 : 1)
        stroke(
            ctx,
            `M${px} ${py}Q${px - half * 0.06} ${(py + eave) / 2} ${px - half * 0.2} ${eave}M${px} ${py}Q${px + half * 0.06} ${(py + eave) / 2} ${px + half * 0.2} ${eave}`,
            '#a89d90',
            0.9,
        )
        stroke(ctx, `M${px} ${py}v-9`, '#c9a566', 1)
        fill(ctx, '#d99aa6', `M${px} ${py - 9}l8 2.4l-8 2.4Z`)
    }
    const step = half / 10
    for (let i = 0; i < 20; i++)
        fill(
            ctx,
            i % 2 ? '#eadcc2' : '#d3b3aa',
            `M${x - half + i * step} ${eave}h${step}q0 ${step * 0.7} ${-step / 2} ${step * 0.7}q${-step / 2} 0 ${-step / 2} ${-step * 0.7}Z`,
        )
    ctx.restore()
}

function paintAisle(ctx: Ctx, x: number, ground: number, h: number) {
    ctx.save()
    ctx.fillStyle = vGradient(ctx, ground, h, [
        [0, '#d8c9b43a'],
        [1, '#d8c9b412'],
    ])
    ctx.fill(
        new Path2D(
            `M${x - 9} ${ground + 4}H${x + 9}L${x + (h - ground) * 0.3} ${h}H${x - (h - ground) * 0.3}Z`,
        ),
    )
    for (let i = 0; i < 6; i++) {
        const y = ground + 14 + (h - ground) * (i / 6) ** 1.4
        const edge = 13 + (y - ground) * 0.36
        for (const side of [-1, 1]) {
            glow(ctx, x + side * edge, y, 8 + i * 2, '#ffc87e', 0.2)
            disc(ctx, '#ffe2aa90', x + side * edge, y, 0.9 + i * 0.16)
        }
    }
    ctx.restore()
}

function paintTables(ctx: Ctx, w: number, ground: number, h: number) {
    ctx.save()
    for (let i = 0, y = ground + 26; y < h; i++) {
        const r = 11 + i * 4.4
        ctx.globalAlpha = Math.max(0.14, 0.34 - i * 0.05)
        const first = 46 + (y - ground) * 0.62 + (i % 2) * r
        for (const side of [-1, 1])
            for (let x = w / 2 + side * first; x > -r && x < w + r; x += side * r * 4.2)
                paintTable(ctx, x, y, r)
        y += r * 2.5
    }
    ctx.restore()
}

function paintTable(ctx: Ctx, x: number, y: number, r: number) {
    for (const side of [-1, 1])
        stroke(
            ctx,
            `M${x + side * r * 1.5} ${y + r * 0.3}V${y - r * 0.85}M${x + side * r * 1.5} ${y - r * 0.24}H${x + side * r * 1.05}`,
            '#8f9a8c',
            r * 0.09,
        )
    fill(
        ctx,
        '#6f837c',
        `M${x - r} ${y - r * 0.5}L${x - r * 1.12} ${y + r * 0.4}Q${x} ${y + r * 0.62} ${x + r * 1.12} ${y + r * 0.4}L${x + r} ${y - r * 0.5}Z`,
    )
    ctx.fillStyle = '#93a498'
    ctx.beginPath()
    ctx.ellipse(x, y - r * 0.5, r, r * 0.2, 0, 0, Math.PI * 2)
    ctx.fill()
    for (const [dx, lift] of [
        [-0.2, 0.12],
        [0.2, 0.12],
        [0, 0.26],
    ] as const)
        disc(ctx, '#b9848f', x + dx * r, y - r * (0.62 + lift), r * 0.15)
}

function paintLights(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, sag: number) {
    const cx = (x1 + x2) / 2
    const cy = (y1 + y2) / 2 + sag * 2
    stroke(ctx, `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, '#7d9a8a60', 0.7)
    const count = Math.round(Math.hypot(x2 - x1, y2 - y1) / 17)
    for (let i = 1; i < count; i++) {
        const t = i / count
        const x = (1 - t) ** 2 * x1 + 2 * t * (1 - t) * cx + t * t * x2
        const y = (1 - t) ** 2 * y1 + 2 * t * (1 - t) * cy + t * t * y2
        glow(ctx, x, y + 1.6, 6, '#ffd088', 0.22)
        disc(ctx, '#ffe4aab8', x, y + 1.6, 1)
    }
}
