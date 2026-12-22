import type { Rng } from '../../core/random'
import { disc, fill, radial, rect, rgba, shade, vGradient } from '../canvas'
import { P } from './palette'

type Ctx = CanvasRenderingContext2D

interface Leaves {
    dark: string
    mid: string
    light: string
}

const HILLS = ['#16384a', '#4b1c2c', '#1b4a42', '#5b3a1c', '#2a2a58']
const FOLIAGE: Leaves[] = [
    { dark: '#123c36', mid: '#1f5f4c', light: '#4f9467' },
    { dark: '#47161f', mid: '#7c2a2a', light: '#c0603a' },
    { dark: '#4d3212', mid: '#87601f', light: '#cf9d3f' },
    { dark: '#143247', mid: '#235a72', light: '#4f98a0' },
]
const ROOFS = ['#8f2f2c', '#1f6a62', '#2c4a86', '#8a6320']
const WATERLINE = 0.86

export function paintSky(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, P.lacquer],
        [0.55, '#120e1a'],
        [1, '#241323'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintStars(ctx, w, h, rng)
    paintMoon(ctx, w * 0.7, h * 0.26, Math.min(w, h) * 0.085)
    const size = h * 0.055
    const across = Math.max(3, Math.round(w / (h * 0.42)))
    for (let row = 0; row < 3; row++)
        for (let i = 0; i < across; i++) {
            const x = ((i + 0.2 + rng() * 0.6 + (row % 2) * 0.4) * w) / across
            paintCloud(ctx, x, h * (0.13 + row * 0.17 + rng() * 0.07), size * (0.7 + rng() * 0.6))
        }
    paintHills(ctx, w, h * 0.92, h * 0.3, rng)
}

export function paintLand(ctx: Ctx, w: number, h: number, rng: Rng) {
    const shore = h * WATERLINE
    paintTown(ctx, w * 0.34, shore, h * 0.4)
    if (w > h * 2) paintTown(ctx, w * 0.86, shore, h * 0.34)
    paintForest(ctx, -w * 0.02, w * 0.2, shore + 3, h * 0.2, rng)
    paintForest(ctx, w * 0.5, w * 1.03, shore + 3, h * 0.2, rng)
    paintHut(ctx, w * 0.77, shore + 5, h * 0.24)
    paintRiver(ctx, w, h, shore, rng)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = vGradient(ctx, h * 0.4, h * 0.72, [
        [0, '#0c0a1000'],
        [1, '#0c0a1050'],
    ])
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
}

export function leafFan(
    ctx: Ctx,
    x: number,
    y: number,
    size: number,
    turn: number,
    { dark, mid, light }: Leaves,
) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    disc(ctx, dark, 0, 0, size * 0.72)
    for (const [ring, color] of [mid, light].entries()) {
        const reach = size * (1 - ring * 0.34)
        const count = 7 - ring * 2
        for (let i = 0; i < count; i++) {
            const angle = -Math.PI * 0.5 + (i / (count - 1) - 0.5) * Math.PI * (1.25 - ring * 0.25)
            ctx.save()
            ctx.rotate(angle)
            fill(
                ctx,
                color,
                `M${reach * 0.2} 0 Q${reach * 0.62} ${-reach * 0.24} ${reach} 0 Q${reach * 0.62} ${reach * 0.24} ${reach * 0.2} 0Z`,
            )
            ctx.restore()
        }
    }
    ctx.restore()
}

function paintStars(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < (w * h) / 5200; i++) {
        const x = rng() * w
        const y = rng() * h * 0.7
        const r = 0.5 + rng() * 0.9
        if (rng() < 0.22) {
            const k = r * 3
            fill(
                ctx,
                '#e3b95ccc',
                `M${x} ${y - k} L${x + r * 0.6} ${y - r * 0.6} L${x + k} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + k} L${x - r * 0.6} ${y + r * 0.6} L${x - k} ${y} L${x - r * 0.6} ${y - r * 0.6}Z`,
            )
        } else disc(ctx, '#d9ab5899', x, y, r)
    }
}

function paintMoon(ctx: Ctx, x: number, y: number, r: number) {
    ctx.fillStyle = radial(ctx, x, y, r * 3.4, [
        [0, '#e8a83c66'],
        [0.4, '#c9762c2e'],
        [1, '#c9762c00'],
    ])
    ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8)
    ctx.save()
    ctx.translate(x, y)
    for (let i = 0; i < 24; i++) {
        ctx.save()
        ctx.rotate((i * Math.PI) / 12)
        const long = r * (i % 2 ? 1.34 : 1.66)
        fill(
            ctx,
            i % 2 ? '#b8752a' : '#e0a540',
            `M${r * 1.08} ${-r * 0.075} Q${r * 1.3} ${-r * 0.12} ${long} ${r * 0.04} Q${r * 1.3} ${r * 0.02} ${r * 1.08} ${r * 0.075}Z`,
        )
        ctx.restore()
    }
    ctx.restore()
    disc(ctx, '#a86f22', x, y, r * 1.03)
    ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.35, r * 1.5, [
        [0, '#ffe6a2'],
        [0.5, '#eab64c'],
        [1, '#b97a28'],
    ])
    ctx.beginPath()
    ctx.arc(x, y, r * 0.94, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#8d5a20b0'
    ctx.lineWidth = r * 0.05
    ctx.stroke(
        new Path2D(
            `M${x - r * 0.52} ${y - r * 0.2} q${r * 0.18} ${-r * 0.14} ${r * 0.36} 0 M${x + r * 0.16} ${y - r * 0.2} q${r * 0.18} ${-r * 0.14} ${r * 0.36} 0 M${x} ${y - r * 0.16} q${r * 0.12} ${r * 0.3} ${-r * 0.06} ${r * 0.34} M${x - r * 0.26} ${y + r * 0.42} q${r * 0.26} ${r * 0.18} ${r * 0.52} 0`,
        ),
    )
}

function paintCloud(ctx: Ctx, x: number, y: number, size: number) {
    const curls = [
        [-1.5, 0.1, 0.5, -1],
        [-0.75, -0.3, 0.75, -1],
        [0.2, -0.55, 0.9, 1],
        [1.05, -0.15, 0.65, 1],
        [1.7, 0.16, 0.42, 1],
    ] as const
    const tail = `M${x - size * 3.6} ${y + size * 0.62} Q${x - size * 2.4} ${y + size * 0.1} ${x - size * 1.4} ${y + size * 0.52} T${x + size * 1.4} ${y + size * 0.5} T${x + size * 3.7} ${y + size * 0.44} Q${x + size * 1.6} ${y + size * 1.1} ${x} ${y + size * 0.84} T${x - size * 3.6} ${y + size * 0.62}Z`
    fill(ctx, '#1d1c2c', tail)
    for (const [dx, dy, r] of curls) disc(ctx, '#1d1c2c', x + dx * size, y + dy * size, r * size)
    ctx.strokeStyle = '#c8923a9e'
    ctx.lineWidth = Math.max(0.7, size * 0.055)
    ctx.stroke(new Path2D(tail))
    for (const [dx, dy, r, turn] of curls) {
        ctx.fillStyle = '#1d1c2c'
        spiral(ctx, x + dx * size, y + dy * size, r * size, turn)
        spiral(ctx, x + dx * size, y + dy * size, r * size * 0.78, turn)
    }
}

function spiral(ctx: Ctx, x: number, y: number, r: number, turn: number) {
    ctx.beginPath()
    for (let i = 0; i <= 40; i++) {
        const t = i / 40
        const angle = Math.PI * (turn > 0 ? 1 - t * 3.1 : t * 3.1) + (turn > 0 ? Math.PI : Math.PI)
        const reach = r * (1 - t * 0.82)
        ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach)
    }
    ctx.stroke()
}

function paintHills(ctx: Ctx, w: number, foot: number, rise: number, rng: Rng) {
    for (let layer = 0; layer < 3; layer++) {
        const base = foot + (layer * rise) / 5
        const size = rise * (0.95 - layer * 0.17)
        let next = Math.floor(rng() * HILLS.length)
        for (let x = -size * rng(); x < w + size; x += size * (0.55 + rng() * 0.35)) {
            const color = HILLS[next++ % HILLS.length]!
            paintHill(ctx, x, base, size * (0.75 + rng() * 0.4), shade(color, -0.12 * (2 - layer)))
        }
    }
}

function paintHill(ctx: Ctx, x: number, foot: number, size: number, color: string) {
    const half = size * 0.62
    const top = foot - size
    const dome = `M${x - half} ${foot + size} V${foot} C${x - half} ${top + size * 0.2} ${x - half * 0.4} ${top} ${x} ${top} C${x + half * 0.5} ${top} ${x + half} ${top + size * 0.3} ${x + half} ${foot} V${foot + size}Z`
    ctx.fillStyle = vGradient(ctx, top, foot, [
        [0, shade(color, 0.16)],
        [1, shade(color, -0.45)],
    ])
    ctx.fill(new Path2D(dome))
    ctx.save()
    ctx.clip(new Path2D(dome))
    ctx.strokeStyle = '#d8a34855'
    ctx.lineWidth = 0.8
    for (let i = 1; i < 6; i++) {
        const k = 1 - i * 0.15
        ctx.stroke(
            new Path2D(
                `M${x - half * k} ${foot} C${x - half * k} ${top + size * (0.2 + i * 0.06)} ${x - half * 0.4 * k} ${top + i * size * 0.07} ${x} ${top + i * size * 0.07}`,
            ),
        )
    }
    ctx.restore()
    ctx.strokeStyle = '#d8a34880'
    ctx.lineWidth = 1
    ctx.stroke(new Path2D(dome))
}

function paintTown(ctx: Ctx, x: number, foot: number, height: number) {
    const u = height / 100
    ctx.save()
    ctx.translate(x, foot)
    ctx.scale(u, u)
    rect(ctx, '#2f1a1a', -64, -16, 128, 22)
    for (let i = -64; i < 64; i += 5)
        fill(ctx, '#4a2a20', `M${i} -8 V-21 L${i + 2.2} -25 L${i + 4.4} -21 V-8Z`)
    tower(ctx, -46, 26, 15, 0, 'tent')
    tower(ctx, 48, 30, 15, 1, 'onion')
    tower(ctx, -24, 40, 17, 2, 'onion')
    tower(ctx, 26, 46, 16, 3, 'tent')
    tower(ctx, 0, 58, 21, 0, 'onion')
    ctx.restore()
}

function tower(
    ctx: Ctx,
    x: number,
    height: number,
    width: number,
    paint: number,
    crown: 'tent' | 'onion',
) {
    const half = width / 2
    const roof = ROOFS[paint]!
    const top = -height
    rect(ctx, '#5b3524', x - half, top, width, height)
    for (let y = top + 1; y < 0; y += 3) rect(ctx, '#7a4a2e', x - half, y, width, 1)
    rect(ctx, '#3b2018', x + half * 0.5, top, half * 0.5, height)
    for (let y = top + 7; y < -14; y += 17) {
        fill(
            ctx,
            '#c78b3a',
            `M${x - 3.6} ${y + 8} V${y + 1.4} Q${x - 3} ${y - 1.4} ${x} ${y - 3.4} Q${x + 3} ${y - 1.4} ${x + 3.6} ${y + 1.4} V${y + 8}Z`,
        )
        fill(
            ctx,
            '#ffd27a',
            `M${x - 2} ${y + 7} V${y + 2} Q${x} ${y - 1.4} ${x + 2} ${y + 2} V${y + 7}Z`,
        )
        rect(ctx, '#7a4a20', x - 0.3, y, 0.6, 7)
    }
    fill(
        ctx,
        shade(roof, -0.25),
        `M${x - half - 4} ${top + 2} L${x - half + 1} ${top - 5} H${x + half - 1} L${x + half + 4} ${top + 2}Z`,
    )
    for (let i = x - half - 3; i < x + half + 3; i += 2.6) disc(ctx, '#c9953f', i, top + 2.4, 1)
    if (crown === 'tent') tent(ctx, x, top - 4, half * 0.95, height * 0.5 + 10, roof)
    else onion(ctx, x, top - 4, half * 0.95, roof)
}

function tent(ctx: Ctx, x: number, foot: number, half: number, height: number, color: string) {
    const peak = foot - height
    fill(ctx, color, `M${x - half} ${foot} L${x} ${peak} L${x + half} ${foot}Z`)
    fill(ctx, shade(color, -0.35), `M${x + half * 0.2} ${foot} L${x} ${peak} L${x + half} ${foot}Z`)
    ctx.strokeStyle = '#d9a44a80'
    ctx.lineWidth = 0.5
    for (let y = foot - 3; y > peak + 5; y -= 3.4) {
        const k = (half * (y - peak)) / height
        ctx.stroke(new Path2D(`M${x - k} ${y} Q${x} ${y + 1.6} ${x + k} ${y}`))
    }
    cockerel(ctx, x, peak)
}

function onion(ctx: Ctx, x: number, foot: number, half: number, color: string) {
    rect(ctx, '#6d422a', x - half * 0.55, foot - 7, half * 1.1, 7)
    const y = foot - 7
    const r = half * 1.02
    const dome = `M${x - r * 0.55} ${y} C${x - r * 1.5} ${y - r * 0.7} ${x - r * 0.9} ${y - r * 1.5} ${x} ${y - r * 2.5} C${x + r * 0.9} ${y - r * 1.5} ${x + r * 1.5} ${y - r * 0.7} ${x + r * 0.55} ${y}Z`
    fill(ctx, color, dome)
    ctx.save()
    ctx.clip(new Path2D(dome))
    ctx.strokeStyle = '#e0aa4ea0'
    ctx.lineWidth = 0.7
    for (let i = -3; i <= 3; i++)
        ctx.stroke(
            new Path2D(
                `M${x + i * r * 0.4 - r * 0.9} ${y} Q${x + i * r * 0.5} ${y - r} ${x + i * r * 0.1 + r * 0.3} ${y - r * 2.5}`,
            ),
        )
    rect(ctx, '#0b081055', x + r * 0.35, y - r * 3, r, r * 3)
    ctx.restore()
    cockerel(ctx, x, y - r * 2.4)
}

function cockerel(ctx: Ctx, x: number, y: number) {
    rect(ctx, P.gold, x - 0.4, y - 5, 0.8, 6)
    fill(
        ctx,
        P.gold,
        `M${x - 4} ${y - 9} Q${x - 1.6} ${y - 9.4} ${x} ${y - 7} L${x + 1.4} ${y - 9.6} L${x + 3.6} ${y - 8.6} L${x + 2.2} ${y - 7.6} Q${x + 2} ${y - 4.6} ${x - 0.6} ${y - 4.8} Q${x - 3.4} ${y - 5.4} ${x - 4} ${y - 9}Z`,
    )
}

function paintForest(ctx: Ctx, from: number, to: number, foot: number, size: number, rng: Rng) {
    let next = Math.floor(rng() * FOLIAGE.length)
    for (let x = from; x < to; x += size * (0.3 + rng() * 0.22)) {
        const height = size * (0.7 + rng() * 0.55)
        paintTree(ctx, x, foot, height, FOLIAGE[next++ % FOLIAGE.length]!, rng)
    }
}

function paintTree(ctx: Ctx, x: number, foot: number, height: number, leaves: Leaves, rng: Rng) {
    const bend = (rng() - 0.5) * height * 0.3
    const at = (t: number) => [x + Math.sin(t * Math.PI) * bend, foot - height * t] as const
    ctx.strokeStyle = '#4b2c22'
    ctx.lineWidth = height * 0.045
    const [mx, my] = at(0.5)
    ctx.stroke(new Path2D(`M${x} ${foot} Q${mx + bend * 0.6} ${my} ${x} ${foot - height}`))
    ctx.strokeStyle = '#c28c3f90'
    ctx.lineWidth = 0.6
    ctx.stroke(
        new Path2D(`M${x - 0.6} ${foot} Q${mx + bend * 0.6 - 1} ${my} ${x} ${foot - height}`),
    )
    for (const [t, side] of [
        [0.4, -1],
        [0.52, 1],
        [0.66, -1],
        [0.78, 1],
    ] as const) {
        const [bx, by] = at(t)
        const reach = height * (0.32 - t * 0.14) * side
        ctx.strokeStyle = '#4b2c22'
        ctx.lineWidth = height * 0.022
        ctx.stroke(
            new Path2D(`M${bx} ${by} q${reach * 0.6} ${-height * 0.02} ${reach} ${-height * 0.1}`),
        )
        leafFan(ctx, bx + reach, by - height * 0.12, height * 0.15, side * 0.3, leaves)
    }
    leafFan(ctx, x, foot - height * 1.02, height * 0.18, 0, leaves)
}

function paintHut(ctx: Ctx, x: number, foot: number, height: number) {
    const u = height / 100
    ctx.save()
    ctx.translate(x, foot)
    ctx.scale(u, u)
    ctx.strokeStyle = '#c9822f'
    ctx.lineWidth = 4
    for (const k of [-1, 1]) {
        ctx.stroke(new Path2D(`M${k * 13} -38 L${k * 17} -22 L${k * 11} -3`))
        ctx.lineWidth = 2.4
        ctx.stroke(
            new Path2D(
                `M${k * 11} -3 l-8 2 M${k * 11} -3 l-1 4 M${k * 11} -3 l8 2 M${k * 11} -3 l5 -4`,
            ),
        )
        ctx.lineWidth = 4
    }
    rect(ctx, '#53301f', -27, -72, 54, 34)
    for (let y = -72; y < -38; y += 5.6) {
        rect(ctx, '#7d4c2d', -27, y, 54, 1.6)
        disc(ctx, '#a87342', -28, y + 2.8, 2.6)
        disc(ctx, '#a87342', 28, y + 2.8, 2.6)
    }
    rect(ctx, '#c9953f', -8.6, -67, 17.2, 19)
    ctx.fillStyle = radial(ctx, 0, -58, 12, [
        [0, '#fff0a8'],
        [1, '#f0982e'],
    ])
    ctx.fillRect(-6, -65, 12, 14)
    rect(ctx, '#7a4620', -0.6, -65, 1.2, 14)
    rect(ctx, '#7a4620', -6, -59, 12, 1.2)
    fill(ctx, '#8f2f2c', 'M-19 -68 L-9.4 -66 V-49 L-19 -47Z M19 -68 L9.4 -66 V-49 L19 -47Z')
    fill(ctx, '#2c3a2a', 'M-38 -66 L-1 -104 L1 -104 L38 -66 L33 -64 L0 -97 L-33 -64Z')
    fill(ctx, '#3d2519', 'M-30 -68 L0 -98 L30 -68 V-71 H-30Z')
    fill(ctx, '#64864a', 'M-38 -66 L-1 -104 L0 -101 L-33 -66 Q-36 -61 -38 -66Z')
    disc(ctx, '#d99a3c', 0, -80, 4)
    disc(ctx, '#3d2519', 0, -80, 2.2)
    rect(ctx, '#6d4a3c', 12, -103, 7, 16)
    ctx.strokeStyle = '#b9a58c70'
    ctx.lineWidth = 1.6
    ctx.stroke(new Path2D('M15 -106 q-6 -6 0 -11 t2 -12'))
    ctx.restore()
}

function paintRiver(ctx: Ctx, w: number, h: number, top: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, top, h, [
        [0, '#1b4c66'],
        [1, '#0c1c36'],
    ])
    ctx.fillRect(0, top, w, h - top)
    const step = h * 0.028
    for (let row = 0, y = top + step * 0.5; y < h; y += step, row++) {
        const r = step * 0.95
        ctx.strokeStyle = rgba(row % 2 ? '#5fb0b4' : '#d9a44a', 0.42)
        ctx.lineWidth = 0.9
        for (let x = -r * rng() - (row % 2) * r; x < w; x += r * 2)
            ctx.stroke(
                new Path2D(
                    `M${x} ${y + r * 0.5} Q${x + r} ${y - r * 0.7} ${x + r * 1.6} ${y + r * 0.1} Q${x + r * 1.5} ${y + r * 0.5} ${x + r * 1.15} ${y + r * 0.2}`,
                ),
            )
    }
    rect(ctx, '#d9a44a80', 0, top, w, 1)
}
