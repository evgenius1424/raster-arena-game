import type { Rng } from '../../core/random'
import { disc, fill, radial, rect, rgba, shade, vGradient } from '../canvas'
import type { MapGrid, Point } from '../types'
import { basil, line, type Ctx } from './draw'
import { fbm } from './noise'

type Cell = [col: number, row: number]
type Topping = (ctx: Ctx, r: number, rng: Rng) => void

export interface Pie {
    cells: Cell[]
    has(col: number, row: number): boolean
}

interface Piece extends Point {
    r: number
}

const LARGEST = 9
const TOPPINGS: { paint: Topping; r: number }[] = [
    { paint: salami, r: 16 },
    { paint: leaf, r: 15 },
    { paint: salami, r: 18 },
    { paint: tomato, r: 17 },
    { paint: olives, r: 11 },
    { paint: salami, r: 15 },
    { paint: leaf, r: 13 },
]

// A small platform that floats free is one whole pizza. Everything larger stays a wall.
export function findPies(map: MapGrid) {
    const seen = new Set<number>()
    const pies: Pie[] = []
    const key = (col: number, row: number) => row * map.cols + col
    for (let row = 1; row < map.rows - 1; row++)
        for (let col = 1; col < map.cols - 1; col++) {
            if (seen.has(key(col, row)) || !map.solid(col, row)) continue
            const cells: Cell[] = [[col, row]]
            const own = new Set([key(col, row)])
            for (const [c, r] of cells)
                for (const [x, y] of [
                    [c + 1, r],
                    [c - 1, r],
                    [c, r + 1],
                    [c, r - 1],
                ] as const) {
                    if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) continue
                    if (own.has(key(x, y)) || !map.solid(x, y)) continue
                    own.add(key(x, y))
                    cells.push([x, y])
                }
            for (const k of own) seen.add(k)
            const free = cells.every(
                ([c, r]) =>
                    c > 0 &&
                    r > 0 &&
                    c < map.cols - 1 &&
                    r < map.rows - 1 &&
                    map.team(c, r) === 'neutral',
            )
            if (free && cells.length <= LARGEST)
                pies.push({ cells, has: (c, r) => own.has(key(c, r)) })
        }
    return pies
}

// Every platform is a window onto one large pizza, so its toppings run off the edges.
export function paintPies(ctx: Ctx, map: MapGrid, pies: Pie[], rng: Rng) {
    if (!pies.length) return
    const { tileW: w, tileH: h } = map
    const window = new Path2D()
    for (const pie of pies) window.addPath(new Path2D(outline(pie, w, h)))
    ctx.save()
    ctx.clip(window, 'evenodd')
    for (const { cells } of pies)
        for (const [col, row] of cells)
            rect(ctx, '#dd7f35', col * w - 0.5, row * h - 0.5, w + 1, h + 1)
    paintSauce(ctx, map, pies, rng)
    for (const pool of scatter(map, pies, 0.78, () => 13 + rng() * 11, rng))
        paintPool(ctx, pool, rng)
    const first = Math.floor(rng() * TOPPINGS.length)
    const topping = (i: number) => TOPPINGS[(first + i) % TOPPINGS.length]!
    let next = 0
    scatter(map, pies, 1.28, () => topping(next++).r, rng).forEach(({ x, y, r }, i) => {
        ctx.save()
        ctx.translate(x, y)
        topping(i).paint(ctx, r, rng)
        ctx.restore()
    })
    ctx.restore()
    for (const pie of pies) paintEdge(ctx, pie, w, h)
}

function scatter(map: MapGrid, pies: Pie[], gap: number, size: () => number, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const pieces: Piece[] = []
    let r = size()
    for (const { cells } of pies)
        for (let i = 0; i < cells.length * 26; i++) {
            const [col, row] = cells[Math.floor(rng() * cells.length)]!
            const x = (col + rng() * 1.2 - 0.1) * w
            const y = (row + rng() * 1.7 - 0.35) * h
            if (pieces.some((p) => Math.hypot(p.x - x, p.y - y) < (p.r + r) * gap)) continue
            pieces.push({ x, y, r })
            r = size()
        }
    return pieces
}

function paintSauce(ctx: Ctx, { tileW: w, tileH: h }: MapGrid, pies: Pie[], rng: Rng) {
    for (const { cells } of pies)
        for (const [col, row] of cells)
            for (let i = 0; i < 3; i++) {
                const [x, y, r] = [(col + rng()) * w, (row + rng()) * h, 6 + rng() * 10]
                const tone = ['#c23a1c', '#f0a44c', '#cf4f24'][i]!
                ctx.fillStyle = radial(ctx, x, y, r, [
                    [0, rgba(tone, 0.85)],
                    [0.55, rgba(tone, 0.5)],
                    [1, rgba(tone, 0)],
                ])
                ctx.fillRect(x - r, y - r, r * 2, r * 2)
            }
}

function paintPool(ctx: Ctx, { x, y, r }: Piece, rng: Rng) {
    const drift = rng() * 90
    const shape = (size: number) => wobble(size, 0.42, drift)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1.25, 0.86)
    ctx.save()
    ctx.translate(0.4, 1.3)
    fill(ctx, '#a8431b80', shape(r + 0.6))
    ctx.restore()
    fill(ctx, '#eca94f', shape(r))
    fill(ctx, '#f7ca7c', shape(r * 0.93))
    ctx.fillStyle = radial(ctx, -r * 0.25, -r * 0.35, r * 1.1, [
        [0, '#ffeabd'],
        [0.6, '#fcd995'],
        [1, '#f7ca7c'],
    ])
    ctx.fill(new Path2D(shape(r * 0.82)))
    for (let i = 0; i < 3; i++) {
        const [a, far, size] = [rng() * 6.3, rng() * r * 0.75, 1.6 + rng() * 3.4]
        const [cx, cy] = [Math.cos(a) * far, Math.sin(a) * far]
        ctx.fillStyle = radial(ctx, cx, cy, size, [
            [0, '#a85a22c0'],
            [0.5, '#d48a3c90'],
            [1, '#e8a85000'],
        ])
        ctx.fillRect(cx - size, cy - size, size * 2, size * 2)
    }
    for (let i = 0; i < 3; i++) {
        const [cx, cy, size] = [(rng() - 0.5) * r * 1.3, (rng() - 0.5) * r * 1.3, 0.6 + rng() * 1.1]
        disc(ctx, '#d99a4a', cx, cy + 0.4, size)
        disc(ctx, '#fff8e2', cx, cy, size * 0.8)
    }
    line(
        ctx,
        '#fffaeac0',
        `M${-r * 0.6} ${-r * 0.36}Q${-r * 0.3} ${-r * 0.68} ${r * 0.14} ${-r * 0.62}`,
        0.9,
    )
    ctx.restore()
}

function salami(ctx: Ctx, r: number, rng: Rng) {
    const drift = rng() * 90
    ctx.fillStyle = radial(ctx, 0, 0, r * 1.35, [
        [0.6, '#e8641eb0'],
        [1, '#e8641e00'],
    ])
    ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 2.8)
    ctx.save()
    ctx.translate(0.5, 1.4)
    fill(ctx, '#6b1c1080', wobble(r, 0.07, drift))
    ctx.restore()
    fill(ctx, '#8e2115', wobble(r, 0.07, drift))
    ctx.fillStyle = radial(ctx, -r * 0.3, -r * 0.35, r * 1.35, [
        [0, '#e35a38'],
        [0.55, '#cf4129'],
        [1, '#a92c1b'],
    ])
    ctx.fill(new Path2D(wobble(r * 0.91, 0.07, drift)))
    for (let i = 0; i < r * 2.6; i++) {
        const [a, far] = [rng() * 6.3, Math.sqrt(rng()) * r * 0.82]
        ctx.save()
        ctx.translate(Math.cos(a) * far, Math.sin(a) * far)
        ctx.rotate(rng() * 3)
        const size = 0.4 + rng() ** 2 * 1.5
        fill(ctx, i % 4 ? '#f2a27a' : '#8e2115a0', wobble(size, 0.6, rng() * 90))
        ctx.restore()
    }
    line(
        ctx,
        '#ffb08a',
        `M${-r * 0.72} ${-r * 0.3}Q${-r * 0.5} ${-r * 0.74} ${-r * 0.04} ${-r * 0.8}`,
        1.1,
    )
}

function tomato(ctx: Ctx, r: number, rng: Rng) {
    const drift = rng() * 90
    ctx.save()
    ctx.translate(0.5, 1.4)
    fill(ctx, '#6b1c1070', wobble(r, 0.06, drift))
    ctx.restore()
    fill(ctx, '#b82d18', wobble(r, 0.06, drift))
    fill(ctx, '#ee6a44', wobble(r * 0.92, 0.06, drift))
    fill(ctx, '#d8452a', wobble(r * 0.84, 0.06, drift))
    ctx.rotate(rng() * 6)
    for (let i = 0; i < 5; i++) {
        ctx.save()
        ctx.rotate((i / 5) * Math.PI * 2)
        ctx.translate(r * 0.5, 0)
        ctx.scale(1, 1.15)
        fill(ctx, '#f58a4e', wobble(r * 0.25, 0.3, drift + i * 7))
        for (let k = 0; k < 4; k++) {
            const [x, y] = [(rng() - 0.5) * r * 0.3, (rng() - 0.5) * r * 0.34]
            disc(ctx, '#c9541f', x, y + 0.3, 0.95)
            disc(ctx, '#ffe2a0', x, y, 0.7)
        }
        ctx.restore()
    }
    disc(ctx, '#f07a50', 0, 0, r * 0.13)
}

function leaf(ctx: Ctx, r: number, rng: Rng) {
    const turn = rng() * 6
    basil(ctx, 0, 0, r, turn, '#4c8c3c')
    basil(
        ctx,
        Math.cos(turn + 2) * r * 0.55,
        Math.sin(turn + 2) * r * 0.5,
        r * 0.72,
        turn + 1.7,
        '#5c9c46',
    )
}

function olives(ctx: Ctx, r: number, rng: Rng) {
    for (const [x, y, size] of [
        [-r * 0.45, rng() * 4 - 2, r * 0.56],
        [r * 0.58, rng() * 6 - 4, r * 0.5],
    ] as const) {
        disc(ctx, '#7a3a1270', x + 0.4, y + 1.2, size)
        disc(ctx, '#33283a', x, y, size)
        disc(ctx, '#54465e', x - size * 0.08, y - size * 0.1, size * 0.8)
        disc(ctx, '#33283a', x, y, size * 0.52)
        disc(ctx, '#f0b860', x, y, size * 0.42)
        line(
            ctx,
            '#a596b4',
            `M${x - size * 0.72} ${y - size * 0.2}Q${x - size * 0.5} ${y - size * 0.76} ${x + size * 0.1} ${y - size * 0.76}`,
            0.8,
        )
    }
}

function paintEdge(ctx: Ctx, pie: Pie, w: number, h: number) {
    const edge = new Path2D(outline(pie, w, h))
    ctx.save()
    ctx.clip(edge, 'evenodd')
    ctx.lineJoin = 'round'
    for (const [col, row] of pie.cells) {
        const [x, y] = [col * w, row * h]
        if (!pie.has(col, row + 1)) {
            ctx.fillStyle = vGradient(ctx, y + h - 5, y + h, [
                [0, '#7c2f1400'],
                [1, '#7c2f14a0'],
            ])
            ctx.fillRect(x, y + h - 5, w, 5)
        }
        if (!pie.has(col, row - 1)) {
            rect(ctx, '#a8431b50', x, y + 2.6, w, 1.2)
            rect(ctx, '#ffd98e', x, y, w, 2.8)
            rect(ctx, '#fff6d8', x, y + 0.6, w, 1)
        }
    }
    ctx.strokeStyle = shade('#7c2f14', -0.1)
    ctx.lineWidth = 1.5
    ctx.stroke(edge)
    ctx.restore()
}

function wobble(r: number, rough: number, drift: number) {
    const steps = r < 3 ? 6 : 14
    const spot = (i: number) => {
        const a = (i / steps) * Math.PI * 2
        const far =
            r *
            (1 + (fbm(Math.cos(a) * 1.4 + drift, Math.sin(a) * 1.4 + drift, 2) - 0.5) * 2 * rough)
        return [Math.cos(a) * far, Math.sin(a) * far] as const
    }
    let path = ''
    for (let i = 0; i <= steps; i++) {
        const [x, y] = spot(i)
        const [nx, ny] = spot(i + 1)
        path += i
            ? `Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}`
            : `M${(x + nx) / 2} ${(y + ny) / 2}`
    }
    const [x, y] = spot(steps + 1)
    const [nx, ny] = spot(steps + 2)
    return `${path}Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}Z`
}

// Follows the edge of the tiles with the pie on the right, and rounds every corner.
function outline({ cells, has }: Pie, w: number, h: number, r = 2.6) {
    const next = new Map<string, [number, number][]>()
    const add = (x0: number, y0: number, x1: number, y1: number) => {
        const from = `${x0},${y0}`
        next.set(from, [...(next.get(from) ?? []), [x1, y1]])
    }
    for (const [c, row] of cells) {
        if (!has(c, row - 1)) add(c, row, c + 1, row)
        if (!has(c + 1, row)) add(c + 1, row, c + 1, row + 1)
        if (!has(c, row + 1)) add(c + 1, row + 1, c, row + 1)
        if (!has(c - 1, row)) add(c, row + 1, c, row)
    }
    let path = ''
    while (next.size) {
        const start = next.keys().next().value!
        let [x, y] = start.split(',').map(Number) as [number, number]
        let [dx, dy] = [0, 0]
        const corners: [number, number][] = []
        do {
            const key = `${x},${y}`
            const ways = next.get(key)!
            const turn = ways.findIndex(([nx, ny]) => dx * (ny - y) - dy * (nx - x) > 0)
            const [[nx, ny]] = ways.splice(Math.max(0, turn), 1) as [[number, number]]
            if (!ways.length) next.delete(key)
            if (nx - x !== dx || ny - y !== dy) corners.push([x, y])
            ;[dx, dy] = [nx - x, ny - y]
            ;[x, y] = [nx, ny]
        } while (`${x},${y}` !== start)
        path += rounded(
            corners.map(([cx, cy]) => [cx * w, cy * h]),
            r,
        )
    }
    return path
}

function rounded(corners: [number, number][], r: number) {
    let path = ''
    corners.forEach(([x, y], i) => {
        const [px, py] = corners.at(i - 1)!
        const [nx, ny] = corners[(i + 1) % corners.length]!
        const back = Math.hypot(px - x, py - y)
        const on = Math.hypot(nx - x, ny - y)
        path +=
            `${i ? 'L' : 'M'}${x + ((px - x) / back) * r} ${y + ((py - y) / back) * r}` +
            `Q${x} ${y} ${x + ((nx - x) / on) * r} ${y + ((ny - y) / on) * r}`
    })
    return path + 'Z'
}
