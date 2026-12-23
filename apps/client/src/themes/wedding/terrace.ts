import type { Rng } from '../../core/random'
import { disc, fill, glow, rect, stroke, vGradient } from '../canvas'

type Ctx = CanvasRenderingContext2D

const HORIZON = 0.54
const TERRACE = 0.64

export function paintDusk(ctx: Ctx, w: number, h: number, rng: Rng) {
    const sea = h * HORIZON
    ctx.fillStyle = vGradient(ctx, 0, sea, [
        [0, '#1d1b38'],
        [0.42, '#3b2d4d'],
        [0.78, '#684458'],
        [1, '#8d5a59'],
    ])
    ctx.fillRect(0, 0, w, sea)
    glow(ctx, w * 0.3, sea, h * 0.42, '#e8956a', 0.2)
    for (let i = 0; i < 70; i++)
        disc(ctx, '#f0dce878', rng() * w, rng() ** 1.6 * h * 0.32, 0.3 + rng() * 0.5)
    for (let i = 0; i < 7; i++) paintCloud(ctx, rng() * w, h * (0.3 + rng() * 0.18), h, rng)
    ctx.fillStyle = vGradient(ctx, sea, h * (TERRACE + 0.04), [
        [0, '#6d4a5b'],
        [0.4, '#443654'],
        [1, '#2f2a47'],
    ])
    ctx.fillRect(0, sea, w, h - sea)
    for (let i = 0; i < 46; i++) {
        const t = rng()
        const reach = 3 + t * 12
        rect(
            ctx,
            '#e9a98a26',
            w * 0.3 + (rng() - 0.5) * w * (0.16 + t * 0.4),
            sea + 1 + t * h * 0.09,
            reach,
            0.8,
        )
    }
    paintIsland(ctx, w * 0.04, sea, w * 0.17, h * 0.035, '#5d4359')
    paintIsland(ctx, w * 0.33, sea, w * 0.12, h * 0.02, '#66485b')
    paintVillage(ctx, w, sea, h, rng)
}

export function paintTerrace(ctx: Ctx, w: number, h: number, rng: Rng) {
    const ground = h * TERRACE
    const size = Math.min(w, h * 1.3)
    for (const side of [-1, 1])
        for (let i = 0; i < 4; i++)
            paintCypress(
                ctx,
                w / 2 + side * (size * 0.27 + i * w * 0.062 + rng() * 6),
                ground + 3,
                h * (0.13 + rng() * 0.08),
            )
    ctx.fillStyle = vGradient(ctx, ground, h, [
        [0, '#41334c'],
        [0.35, '#2d253b'],
        [1, '#1b1728'],
    ])
    ctx.fillRect(0, ground, w, h - ground)
    paintPaving(ctx, w, ground, h)
    paintPool(ctx, w / 2, ground, h)
    paintPavilion(ctx, w / 2, ground + 5, size * 0.36)
    const roof = ground - size * 0.094
    for (const side of [-1, 1]) {
        const [edge, corner] = [w / 2 + side * w * 0.54, w / 2 + side * size * 0.19]
        paintTable(ctx, w / 2, side, ground, h)
        paintFestoon(ctx, edge, h * 0.24, corner, roof)
        paintFestoon(ctx, edge, h * 0.42, corner, roof)
    }
}

function paintCloud(ctx: Ctx, x: number, y: number, h: number, rng: Rng) {
    const reach = h * (0.1 + rng() * 0.14)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, 0.05)
    glow(ctx, 0, 0, reach, '#d98f86', 0.26)
    ctx.restore()
}

function paintIsland(ctx: Ctx, x: number, sea: number, w: number, h: number, color: string) {
    fill(
        ctx,
        color,
        `M${x} ${sea + 0.6}Q${x + w * 0.2} ${sea - h * 0.5} ${x + w * 0.34} ${sea - h}Q${x + w * 0.46} ${sea - h * 1.1} ${x + w * 0.6} ${sea - h * 0.5}Q${x + w * 0.8} ${sea - h * 0.5} ${x + w} ${sea + 0.6}Z`,
    )
}

function paintVillage(ctx: Ctx, w: number, sea: number, h: number, rng: Rng) {
    const at = (t: number) => sea - h * 0.1 * Math.max(0, t) ** 0.8 + h * 0.03
    const from = w * 0.64
    let path = `M${from - 20} ${h * TERRACE + 6}`
    for (let i = 0; i <= 12; i++) path += `L${from + (w - from) * (i / 12)} ${at(i / 12)}`
    fill(ctx, '#4c3a50', `${path}V${h * TERRACE + 6}Z`)
    const unit = h * 0.014
    for (let row = 5; row >= 0; row--)
        for (let x = from + rng() * unit * 2; x < w; x += unit * (1.5 + rng() * 1.6)) {
            const y = at((x - from) / (w - from)) + (6 - row) * unit * 1.1
            if (y > h * TERRACE || rng() < 0.24) continue
            paintHouse(ctx, x, y, unit * (0.9 + rng() * 0.6), rng)
        }
}

function paintHouse(ctx: Ctx, x: number, y: number, size: number, rng: Rng) {
    rect(ctx, rng() < 0.5 ? '#76596a' : '#6a5365', x, y - size, size * 1.2, size * 1.05)
    rect(ctx, '#554358', x + size * 0.86, y - size, size * 0.34, size * 1.05)
    if (rng() < 0.16) {
        disc(ctx, '#575a80', x + size * 0.5, y - size, size * 0.42)
        rect(ctx, '#76596a', x, y - size, size, size * 0.6)
    }
    if (rng() < 0.55)
        rect(ctx, '#f2bd83b0', x + size * 0.26, y - size * 0.6, size * 0.2, size * 0.28)
}

function paintCypress(ctx: Ctx, x: number, y: number, size: number) {
    const half = size * 0.09
    fill(
        ctx,
        '#2c2b3f',
        `M${x} ${y - size}Q${x + half * 1.3} ${y - size * 0.4} ${x + half} ${y - size * 0.08}L${x} ${y}L${x - half} ${y - size * 0.08}Q${x - half * 1.3} ${y - size * 0.4} ${x} ${y - size}Z`,
    )
    stroke(
        ctx,
        `M${x - half * 0.3} ${y - size * 0.8}Q${x - half} ${y - size * 0.4} ${x - half * 0.5} ${y - size * 0.1}`,
        '#4a4157',
        0.9,
    )
}

function paintPaving(ctx: Ctx, w: number, ground: number, h: number) {
    for (let i = -14; i <= 14; i++)
        stroke(
            ctx,
            `M${w / 2 + i * w * 0.05} ${ground}L${w / 2 + i * w * 0.17} ${h}`,
            '#8c74901c',
            0.8,
        )
    for (let i = 1; i < 9; i++)
        rect(ctx, '#8c74901c', 0, ground + (h - ground) * (i / 9) ** 1.7, w, 0.8)
    rect(ctx, '#b8908f50', 0, ground, w, 1)
}

function paintPool(ctx: Ctx, x: number, ground: number, h: number) {
    const top = ground + (h - ground) * 0.16
    const [near, far] = [(h - ground) * 0.5, (h - ground) * 0.17]
    const edge = (grow: number) =>
        `M${x - far - grow} ${top - grow * 0.4}H${x + far + grow}L${x + near + grow} ${h}H${x - near - grow}Z`
    fill(ctx, '#7a647c50', edge(5))
    ctx.save()
    ctx.fillStyle = vGradient(ctx, top, h, [
        [0, '#4f8a92'],
        [0.5, '#2d5a6b'],
        [1, '#20394f'],
    ])
    ctx.globalAlpha = 0.5
    ctx.fill(new Path2D(edge(0)))
    ctx.clip(new Path2D(edge(0)))
    for (let i = 0; i < 9; i++) {
        const y = top + (h - top) * (i / 9) ** 1.3 + 3
        stroke(
            ctx,
            `M${x - near} ${y}q${near / 4} -2.4 ${near / 2} 0t${near / 2} 0t${near / 2} 0t${near / 2} 0`,
            '#a6dcd63c',
            0.9,
        )
    }
    ctx.restore()
}

function paintPavilion(ctx: Ctx, x: number, y: number, width: number) {
    const half = width / 2
    const roof = y - width * 0.27
    ctx.save()
    ctx.globalAlpha = 0.5
    glow(ctx, x, y - width * 0.12, width * 0.72, '#ffae78', 0.34)
    ctx.fillStyle = vGradient(ctx, roof, y, [
        [0, '#e3a271'],
        [1, '#8f5a5c'],
    ])
    ctx.fillRect(x - half * 0.92, roof, half * 1.84, y - roof)
    paintDancers(ctx, x, y, half)
    disc(ctx, '#d9c6cf', x, roof + width * 0.06, width * 0.026)
    stroke(ctx, `M${x} ${roof}v${width * 0.04}`, '#6b4a56', 0.9)
    for (const [dx, dy] of [
        [-0.3, 0.1],
        [-0.16, 0.04],
        [0.18, 0.05],
        [0.31, 0.11],
        [-0.4, 0.04],
        [0.42, 0.05],
    ] as const)
        disc(ctx, '#ffe9cc', x + dx * width, roof + dy * width, 1.1)
    for (const side of [-1, 1]) {
        const cx = x + side * half * 0.8
        fill(
            ctx,
            '#e9cdbd',
            `M${cx - side * half * 0.14} ${roof}H${cx + side * half * 0.14}V${y}H${cx + side * half * 0.04}Q${cx + side * half * 0.02} ${(roof + y) / 2} ${cx - side * half * 0.14} ${roof}Z`,
        )
    }
    for (const k of [-0.94, -0.34, 0.34, 0.94])
        rect(ctx, '#5b4353', x + half * k - 1, roof, 2, y - roof)
    rect(ctx, '#d9c0b8', x - half * 1.1, roof - width * 0.032, half * 2.2, width * 0.032)
    rect(ctx, '#8b6b74', x - half * 1.1, roof - 1.4, half * 2.2, 1.4)
    rect(ctx, '#c9a8a2', x - half * 1.04, y - 2, half * 2.08, 2.6)
    ctx.restore()
}

function paintDancers(ctx: Ctx, x: number, y: number, half: number) {
    const s = half * 0.036
    for (let i = 0; i < 13; i++) {
        const gx = x - half * 0.62 + i * half * 0.103
        const lean = Math.sin(i * 2.1) * s * 0.7
        const tall = y - s * (6 + Math.sin(i * 1.7) * 0.9)
        disc(ctx, '#5f3d4c', gx + lean, tall, s * 0.8)
        stroke(
            ctx,
            `M${gx + lean} ${tall + s * 1.4}L${gx} ${y - s * 2.4}L${gx - s * 0.7} ${y}M${gx} ${y - s * 2.4}L${gx + s * 0.7} ${y}`,
            '#5f3d4c',
            s * 0.95,
        )
        if (i % 3 !== 1)
            stroke(
                ctx,
                `M${gx + lean * 0.8} ${tall + s * 1.6}L${gx + (i % 2 ? 1 : -1) * s * 1.7} ${tall - s * 0.9}`,
                '#5f3d4c',
                s * 0.5,
            )
    }
}

function paintTable(ctx: Ctx, middle: number, side: number, ground: number, h: number) {
    const depth = h - ground
    const at = (t: number) => ({
        x: middle + side * depth * (0.62 + t * 0.86 + Math.sin(t * 9) * 0.16),
        y: ground + depth * (0.14 + 0.92 * t ** 1.25),
        r: depth * (0.05 + t * 0.085),
    })
    const [cloth, top] = [new Path2D(), new Path2D()]
    for (let i = 0; i <= 160; i++) {
        const { x, y, r } = at(i / 160)
        for (const [path, drop] of [
            [cloth, r * 0.4],
            [top, 0],
        ] as const) {
            path.moveTo(x + r, y + drop)
            path.ellipse(x, y + drop, r, r * 0.36, 0, 0, Math.PI * 2)
        }
    }
    ctx.save()
    ctx.fillStyle = '#271f34'
    ctx.fill(cloth)
    ctx.fillStyle = '#48394f'
    ctx.fill(top)
    ctx.globalAlpha = 0.6
    for (let i = 1; i < 34; i += 4) {
        const { x, y, r } = at(i / 33)
        glow(ctx, x, y - r * 0.4, r * 1.2, '#ffb77a', 0.2)
        rect(ctx, '#b7979c', x - r * 0.05, y - r * 0.5, r * 0.1, r * 0.5)
        disc(ctx, '#ffdca6', x, y - r * 0.6, r * 0.07)
        disc(ctx, '#8a5b70', x + r * 0.46, y - r * 0.1, r * 0.15)
        disc(ctx, '#a97a63', x + r * 0.66, y - r * 0.02, r * 0.11)
    }
    ctx.restore()
}

function paintFestoon(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
    const cx = (x1 + x2) / 2
    const cy = (y1 + y2) / 2 + Math.abs(x2 - x1) * 0.09
    stroke(ctx, `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, '#b79aa850', 0.7)
    const count = Math.round(Math.hypot(x2 - x1, y2 - y1) / 21)
    for (let i = 1; i < count; i++) {
        const t = i / count
        const x = (1 - t) ** 2 * x1 + 2 * t * (1 - t) * cx + t * t * x2
        const y = (1 - t) ** 2 * y1 + 2 * t * (1 - t) * cy + t * t * y2
        glow(ctx, x, y + 2, 7, '#ffcf9a', 0.2)
        disc(ctx, '#ffe9cca8', x, y + 2, 1.5)
    }
}
