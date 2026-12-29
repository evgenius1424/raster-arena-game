import type { Rng } from '../../core/random'
import { disc, fill, glow, hGradient, rect, rgba, shade, vGradient } from '../canvas'
import { line, type Ctx } from './draw'
import { fbm, smooth } from './noise'

export interface Headland {
    from: number
    to: number
    foot: number
    peak: number
}

const WALLS = ['#8a6257', '#7d5550', '#93705e', '#74494a', '#86604f', '#6c4a50', '#99786a']
const ROCK = '#2c1f2d'
const LAMP = '#ffb868'

export function paintHeadland(ctx: Ctx, { from, to, foot, peak }: Headland, rng: Rng) {
    const long = Math.abs(to - from)
    const way = Math.sign(to - from)
    const unit = peak / 100
    const rise = (x: number) => {
        const t = ((x - from) * way) / long
        return peak * smooth(1, 0.12, t) ** 0.8 * (0.86 + fbm(x / peak / 0.22, 3, 3) * 0.28)
    }
    const [left, right] = [Math.min(from, to), Math.max(from, to)]
    let ridge = `M${left} ${foot}`
    for (let x = left; x <= right; x += 3) ridge += `L${x} ${foot - rise(x) - unit * 7}`
    ridge += `L${right} ${foot}Z`
    ctx.fillStyle = vGradient(ctx, foot - peak, foot, [
        [0, '#2b2734'],
        [0.7, ROCK],
        [1, '#1a1523'],
    ])
    ctx.fill(new Path2D(ridge))
    ctx.save()
    ctx.clip(new Path2D(ridge))
    for (let i = 0; i < long / 2.4; i++) {
        const x = left + rng() * long
        const y = foot - rng() * rise(x) * 1.05
        disc(ctx, ['#27322f', '#33403a', '#1e2629'][i % 3]!, x, y, unit * (2 + rng() * 3))
        disc(ctx, rgba('#6d7a62', 0.25), x + unit, y - unit * 1.4, unit * (0.8 + rng()))
    }
    ctx.restore()
    const rows = 9
    for (let row = 0; row < rows; row++) {
        const up = 1 - row / (rows - 1)
        for (let x = left + rng() * 9 * unit; x < right;) {
            const wide = unit * (8 + rng() * 8)
            const mid = x + wide / 2
            const ground = foot - rise(mid) * (0.05 + up * 0.88)
            const room = ((to - mid) * way) / long
            if (rise(mid) > peak * 0.1 + unit * 6 && rng() < 0.86 - up * 0.2 && room > 0.03)
                house(ctx, x, ground, wide, unit * (8 + rng() * 8), unit, row / rows, rng)
            else if (rng() < 0.6) cypress(ctx, mid, ground, unit * (8 + rng() * 9))
            x += wide * (0.86 + rng() * 0.45)
        }
        if (row === 4)
            duomo(
                ctx,
                from + way * long * 0.52,
                foot - rise(from + way * long * 0.52) * 0.44,
                unit * 13,
            )
        if (row === 6) strings(ctx, left, right, foot, rise, unit)
    }
    shore(ctx, left, right, foot, unit, rise, rng)
}

export function pine(ctx: Ctx, x: number, y: number, size: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    line(
        ctx,
        '#1b131c',
        'M0 .2Q.03 -.4 -.02 -.76M-.01 -.52Q-.1 -.64 -.27 -.76M0 -.56Q.1 -.66 .28 -.78M-.12 -.66Q-.16 -.74 -.14 -.82M.1 -.65Q.14 -.74 .12 -.82',
        0.028,
    )
    for (let i = 0; i < 74; i++) {
        const across = (((i * 0.618) % 1) * 2 - 1) * 0.42
        const lift = (1 - (across / 0.46) ** 2) * 0.13
        const layer = i / 74
        ctx.fillStyle = layer < 0.45 ? '#161c20' : layer < 0.8 ? '#232d2b' : '#36433a'
        ctx.beginPath()
        ctx.ellipse(
            across,
            -0.78 - lift * (0.1 + layer),
            0.056 + ((i * 7) % 5) * 0.008,
            0.032 + ((i * 3) % 4) * 0.004,
            0,
            0,
            Math.PI * 2,
        )
        ctx.fill()
    }
    ctx.restore()
}

function house(
    ctx: Ctx,
    x: number,
    y: number,
    w: number,
    h: number,
    unit: number,
    near: number,
    rng: Rng,
) {
    const wall = shade(WALLS[Math.floor(rng() * WALLS.length)]!, -0.42 + near * 0.26 + rng() * 0.08)
    const top = y - h
    ctx.fillStyle = hGradient(ctx, x, x + w, [
        [0, shade(wall, -0.26)],
        [0.35, shade(wall, -0.1)],
        [1, shade(wall, 0.12)],
    ])
    ctx.fillRect(x, top, w, h * 1.5)
    ctx.fillStyle = vGradient(ctx, top, y + h * 0.5, [
        [0, rgba('#1a1220', 0)],
        [1, rgba('#1a1220', 0.55)],
    ])
    ctx.fillRect(x, top, w, h * 1.5)
    const roof = rng()
    if (roof < 0.42) {
        fill(
            ctx,
            '#5d3030',
            `M${x - unit * 0.6} ${top + unit * 0.3}L${x + w * 0.2} ${top - unit * 2.4}H${x + w * 0.8}L${x + w + unit * 0.6} ${top + unit * 0.3}Z`,
        )
        line(
            ctx,
            '#8d5548',
            `M${x + w * 0.2} ${top - unit * 2.4}H${x + w * 0.8}L${x + w + unit * 0.6} ${top}`,
            unit * 0.4,
        )
    } else if (roof < 0.56) {
        fill(
            ctx,
            shade(wall, 0.02),
            `M${x + w * 0.16} ${top}Q${x + w * 0.2} ${top - w * 0.36} ${x + w / 2} ${top - w * 0.38}Q${x + w * 0.8} ${top - w * 0.36} ${x + w * 0.84} ${top}Z`,
        )
        line(
            ctx,
            shade(wall, 0.3),
            `M${x + w * 0.52} ${top - w * 0.37}Q${x + w * 0.8} ${top - w * 0.34} ${x + w * 0.83} ${top}`,
            unit * 0.4,
        )
    } else {
        rect(ctx, shade(wall, 0.26), x - unit * 0.4, top - unit * 0.6, w + unit * 0.8, unit * 0.8)
        if (roof > 0.84) {
            line(
                ctx,
                '#1d1720',
                `M${x + w * 0.2} ${top}V${top - unit * 3.4}H${x + w * 0.8}V${top}`,
                unit * 0.35,
            )
            for (let i = 0; i < 6; i++)
                disc(
                    ctx,
                    i % 3 ? '#2f3f33' : '#7f4358',
                    x + w * (0.2 + i * 0.12),
                    top - unit * (3.2 + (i % 2)),
                    unit * 1.05,
                )
        }
    }
    const step = unit * 3.6
    for (let wy = top + unit * 2.4; wy < y - unit * 1.5; wy += unit * 5)
        for (let wx = x + unit * 1.7; wx < x + w - unit * 2.4; wx += step)
            window(ctx, wx, wy, unit, wall, rng)
}

function window(ctx: Ctx, x: number, y: number, unit: number, wall: string, rng: Rng) {
    const [w, h] = [unit * 1.35, unit * 2.5]
    const lit = rng() < 0.27
    const arch = `M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`
    if (lit) glow(ctx, x + w / 2, y + h / 2, unit * 4, LAMP, 0.3)
    fill(ctx, lit ? '#ffc37a' : shade(wall, -0.42), arch)
    if (lit) rect(ctx, '#fff0c0', x + w * 0.2, y + h * 0.4, w * 0.6, h * 0.3)
    rect(ctx, shade(wall, 0.24), x - unit * 0.3, y + h, w + unit * 0.6, unit * 0.35)
}

function duomo(ctx: Ctx, x: number, y: number, r: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r, r)
    ctx.fillStyle = hGradient(ctx, -1, 1.7, [
        [0, '#4f3a42'],
        [1, '#8b6a60'],
    ])
    ctx.fillRect(-1, -1.25, 2, 1.9)
    ctx.fillRect(-0.7, -1.7, 1.4, 0.5)
    for (let i = 0; i < 5; i++) {
        fill(
            ctx,
            i % 2 ? '#ffc37a' : '#2b2030',
            `M${-0.58 + i * 0.26} -1.27V-1.52Q${-0.52 + i * 0.26} -1.62 ${-0.46 + i * 0.26} -1.52V-1.27Z`,
        )
        line(
            ctx,
            '#2b2030',
            `M${-0.8 + i * 0.4} -.1V-.75A.1 .1 0 0 1 ${-0.6 + i * 0.4} -.75V-.1`,
            0.05,
        )
    }
    const dome = 'M-.76 -1.7Q-.76 -2.62 0 -2.74Q.76 -2.62 .76 -1.7Z'
    ctx.fillStyle = hGradient(ctx, -0.76, 0.76, [
        [0, '#23404a'],
        [0.6, '#3f6a68'],
        [0.86, '#7fa08c'],
        [1, '#4a7068'],
    ])
    ctx.fill(new Path2D(dome))
    ctx.save()
    ctx.clip(new Path2D(dome))
    for (let row = 0; row < 7; row++)
        for (let i = 0; i < 9; i++)
            disc(
                ctx,
                rgba(row % 2 ? '#d3a95c' : '#17303a', 0.5),
                -0.76 + i * 0.19 + (row % 2) * 0.09,
                -1.76 - row * 0.15,
                0.04,
            )
    ctx.restore()
    rect(ctx, '#9b7a68', -0.11, -3, 0.22, 0.3)
    line(ctx, '#e6c08a', 'M0 -3V-3.36M-.1 -3.22H.1', 0.05)
    rect(ctx, '#6a4d4c', 1.12, -2.8, 0.56, 3.4)
    rect(ctx, '#8b6a60', 1.42, -2.8, 0.26, 3.4)
    for (const up of [-2.5, -1.8])
        fill(
            ctx,
            '#ffc37a',
            `M1.29 ${up + 0.42}V${up + 0.12}A.11 .11 0 0 1 1.51 ${up + 0.12}V${up + 0.42}Z`,
        )
    fill(ctx, '#7c3f36', 'M1.04 -2.8L1.4 -3.5L1.76 -2.8Z')
    glow(ctx, 0.3, -1, 2.4, LAMP, 0.16)
    ctx.restore()
}

function cypress(ctx: Ctx, x: number, y: number, h: number) {
    fill(
        ctx,
        '#18201f',
        `M${x - h * 0.13} ${y + h * 0.1}Q${x - h * 0.17} ${y - h * 0.5} ${x} ${y - h}Q${x + h * 0.17} ${y - h * 0.5} ${x + h * 0.13} ${y + h * 0.1}Z`,
    )
    line(
        ctx,
        '#3d4a3d',
        `M${x + h * 0.03} ${y - h * 0.86}Q${x + h * 0.13} ${y - h * 0.5} ${x + h * 0.09} ${y - h * 0.1}`,
        h * 0.05,
    )
}

function strings(
    ctx: Ctx,
    left: number,
    right: number,
    foot: number,
    rise: (x: number) => number,
    unit: number,
) {
    for (let x = left; x < right - unit * 30; x += unit * 26) {
        const at = (px: number) => foot - rise(px) * 0.36
        const span = unit * 24
        for (let i = 0; i <= 9; i++) {
            const t = i / 9
            const [px, py] = [
                x + t * span,
                at(x) + (at(x + span) - at(x)) * t + Math.sin(t * Math.PI) * unit * 4,
            ]
            if (rise(px) < unit * 22) continue
            glow(ctx, px, py, unit * 2.4, LAMP, 0.45)
            disc(ctx, '#fff0c4', px, py, unit * 0.5)
        }
    }
}

function shore(
    ctx: Ctx,
    left: number,
    right: number,
    foot: number,
    unit: number,
    rise: (x: number) => number,
    rng: Rng,
) {
    for (let x = left; x < right; x += unit * 3) {
        const r = unit * (2 + rng() * 2.6) * smooth(0, unit * 12, rise(x) + unit * 3)
        fill(
            ctx,
            rng() < 0.5 ? '#1d1825' : '#2a2230',
            `M${x - r} ${foot + unit * 2}L${x - r * 0.7} ${foot - r * 0.7}L${x + r * 0.2} ${foot - r}L${x + r} ${foot + unit * 2}Z`,
        )
        line(
            ctx,
            rgba('#a98a86', 0.35),
            `M${x - r * 0.5} ${foot - r * 0.74}L${x + r * 0.2} ${foot - r}`,
            unit * 0.3,
        )
    }
}
