import type { Rng } from '../../core/random'
import { disc, fill, rect, shade, hGradient, vGradient } from '../canvas'
import { surfaces, type Run } from '../grid'
import { materialAt } from '../materials'
import { lightSolids, relief } from '../relief'
import type { MapGrid, Point } from '../types'
import { line, type Ctx } from './draw'
import { C } from './palette'

const light = relief({ x: -0.48, y: -1, z: 0.68 }, 0.28)
const alloys = [0x87a9ba, 0x7291ae, 0xa4b6bb, 0x719698]
const face: [number, number][] = [
    [0, 0],
    [0.8, 1],
    [1.6, 1.42],
    [4, 1.88],
    [10, 1.55],
    [13.7, 0.63],
    [15, 0],
    [16, 0],
]
const ink = '#152334'

export function paintSteel(
    ctx: Ctx,
    map: MapGrid,
    rng: Rng,
    spot: Point & { r: number },
    lamps: Point[],
) {
    const { tileW: w, tileH: h } = map
    const width = w * map.cols,
        height = h * map.rows
    const mask = new Path2D()
    const grades = alloys.map((color) => light(ctx, { color, polish: 0.48 }, face))
    const runs = solidRuns(map)
    const ribs = light(
        ctx,
        { color: 0x849fb2, polish: 0.72 },
        [
            [0, 0],
            [1, 1],
            [3, 2],
            [5, 2.1],
            [6, 1],
            [7, 1],
            [8, 2],
            [12, 2.5],
            [24, 2],
            [26, 1],
            [27, 1],
            [28, 2],
            [30, 1.8],
            [32, 0],
        ],
        true,
    )
    for (const { row, from, to } of runs) mask.rect(from * w, row * h, (to - from + 1) * w, h)
    ctx.fillStyle = ink
    ctx.fill(mask)
    const posts = new Uint8Array(map.cols * map.rows)
    for (let col = 0; col < map.cols; col++) {
        for (let row = 1; row < map.rows - 1; row++) {
            if (!map.solid(col, row)) continue
            const top = row
            while (row + 1 < map.rows - 1 && map.solid(col, row + 1)) row++
            if (row - top < 2) continue
            for (let r = top; r <= row; r++) posts[r * map.cols + col] = 1
            ctx.save()
            ctx.translate(col * w, top * h)
            post(ctx, ribs, (row - top + 1) * h, rng, col === 0 || col === map.cols - 1)
            ctx.restore()
        }
    }
    for (const { row, from, to } of solidRuns(map, posts)) {
        let x = from * w
        const end = (to + 1) * w
        while (x < end) {
            const left = end - x
            const span = left <= 86 ? left : Math.floor(42 + rng() * 22)
            ctx.save()
            ctx.translate(x, row * h)
            ctx.fillStyle = grades[Math.floor(rng() * grades.length)]
            plate(ctx, span, rng, row === 0 || row === map.rows - 1)
            ctx.restore()
            x += span
        }
    }
    for (const { from, to, row } of surfaces(map).platforms) {
        const kind = materialAt(map, 'foundry', from, row)
        const span = (to - from + 1) * w
        if (span < 42 || (kind === 'steel' && rng() < 0.45)) continue
        ctx.save()
        ctx.translate(from * w, row * h)
        insert(ctx, span, kind)
        ctx.restore()
    }
    paintTeams(ctx, map, runs)
    ctx.save()
    ctx.clip(mask)
    const sheen = ctx.createLinearGradient(0, 0, width, height * 0.38)
    for (const [at, color] of [
        [0, '#05153352'],
        [0.17, '#08213d08'],
        [0.23, '#ddffff3d'],
        [0.29, '#14223e0c'],
        [0.42, '#00112850'],
        [0.57, '#b1fdff19'],
        [0.7, '#09223f4a'],
        [0.84, '#affaff25'],
        [1, '#0d162a66'],
    ] as const)
        sheen.addColorStop(at, color)
    ctx.fillStyle = sheen
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
    lightSolids(
        ctx,
        map,
        mask,
        [
            {
                x: width * 0.24,
                y: -height * 0.05,
                reach: height * 0.86,
                color: '#96faff',
                strength: 0.18,
            },
            { x: spot.x, y: spot.y, reach: spot.r * 3, color: '#ff9946', strength: 0.57 },
            ...lamps.map((p) => ({ ...p, reach: 37, color: '#ffc269', strength: 0.84 })),
        ],
        ink,
    )
    edges(ctx, map, rng)
    fade(ctx, width, height, w, h)
}

function post(ctx: Ctx, ribs: CanvasGradient, height: number, rng: Rng, outer: boolean) {
    ctx.fillStyle = ribs
    ctx.fillRect(0.6, 0.5, 30.8, height - 1)
    const pitch = outer ? 80 : 64
    for (let y = 0; y < height; y += pitch) {
        const h = Math.min(pitch, height - y)
        ctx.save()
        ctx.translate(0, y)
        rect(ctx, ink, 0, 0, 32, 1.3)
        rect(ctx, '#d7f0ff', 1, 1.3, 30, 0.8)
        rect(ctx, '#283847', 1, h - 2, 30, 1.5)
        for (const x of [3.3, 29]) {
            disc(ctx, ink, x, 5, 1.45)
            disc(ctx, '#adbcc7', x, 4.7, 0.84)
        }
        if (!outer) {
            for (let i = 0; i < 18; i++) {
                rect(
                    ctx,
                    i % 2 ? '#ffffff33' : '#1121323d',
                    2 + rng() * 27,
                    3 + rng() * (h - 10),
                    0.5,
                    2 + rng() * 5,
                )
            }
        }
        if (!outer && h >= 32) {
            const end = h - 5
            fill(ctx, '#d4e5e9', `M9 5H23V${end - 3}l-3 4H12l-3 -4Z`)
            fill(ctx, '#263949', `M9 4H23V${end - 4}l-3 4H12l-3 -4Z`)
            rect(ctx, '#112434', 10, 5, 12, end - 12)
            if (rng() < 0.5) {
                for (let i = 7; i < end - 5; i += 3.5) {
                    rect(ctx, '#536a79', 10, i, 12, 2.4)
                    rect(ctx, '#a6bdc2', 10, i, 12, 0.72)
                }
            } else {
                for (const x of [11, 17]) {
                    rect(ctx, '#996339', x, 6, 4, end - 10)
                    rect(ctx, '#f1b571', x + 0.6, 6, 1.1, end - 10)
                }
                rect(ctx, '#344e5b', 9, 10, 14, 4)
                rect(ctx, '#d8edf4', 9, 10, 14, 0.9)
            }
        }
        ctx.restore()
    }
}

function plate(ctx: Ctx, w: number, rng: Rng, outer: boolean) {
    ctx.beginPath()
    ctx.moveTo(0.5, 2)
    ctx.lineTo(2, 0.5)
    ctx.lineTo(w - 2, 0.5)
    ctx.lineTo(w - 0.5, 2)
    ctx.lineTo(w - 0.5, 13)
    ctx.lineTo(w - 3, 15.5)
    ctx.lineTo(2, 15.5)
    ctx.lineTo(0.5, 14)
    ctx.fill()
    rect(ctx, '#ffffff8c', 0.6, 2, 0.75, 11.8)
    rect(ctx, '#172a3d8c', w - 1.6, 2, 1, 11)
    rect(ctx, '#d7faff80', 2, 14.7, w - 5, 0.55)
    for (let i = 0; i < 12; i++) {
        const x = 2 + rng() * (w - 14)
        rect(ctx, i % 2 ? '#ffffff26' : '#0a1a2c30', x, 2 + rng() * 11, 1 + rng() * 10, 0.35)
    }
    for (const x of [4, w - 4]) {
        disc(ctx, '#e1f3fc', x, 8.6, 1.8)
        disc(ctx, ink, x, 8, 1.85)
        disc(ctx, '#768a99', x, 7.9, 1.12)
        rect(ctx, '#d6ecf1', x - 0.75, 7, 0.95, 0.6)
        rect(ctx, ink, x - 0.62, 7.8, 1.24, 0.5)
    }
    if (outer) return
    const fitting = rng()
    if (fitting < 0.2) {
        const x = w * 0.5
        disc(ctx, '#d7f4ff', x, 8.5, 5.25)
        disc(ctx, ink, x, 7.8, 5.2)
        disc(ctx, '#557487', x, 8, 4.35)
        disc(ctx, '#233348', x, 8.5, 3.8)
        disc(ctx, '#bc7a3d', x, 8, 2.9)
        line(ctx, '#ffde97', `M${x - 2} 7l1.2 -1.3h2`, 0.9)
        disc(ctx, ink, x, 8, 1.55)
    } else if (fitting < 0.39) {
        for (let i = 0; i < 4; i++) {
            const x = w - 20 + 3 * i
            line(ctx, '#dcebf7', `M${x} 11l2 -5`, 1.5)
            line(ctx, '#324156', `M${x} 10.4l2 -5`, 1.5)
        }
    } else if (fitting < 0.66) {
        const x = w * 0.5
        rect(ctx, '#c8ebf8', x - 7, 5, 14, 7.5)
        rect(ctx, '#213044', x - 7, 4.2, 14, 7.5)
        for (let i = 0; i < 3; i++) {
            rect(ctx, '#657c8b', x - 6, 5 + i * 2.15, 12, 1.2)
            rect(ctx, '#bacece', x - 6, 5 + i * 2.15, 12, 0.45)
        }
    } else if (w > 41) {
        const d = w - 11
        line(ctx, '#e4faff73', `M9 10.5H${d - 5}l3 -3h3`, 0.75)
        line(ctx, '#233c5199', `M9 9.8H${d - 5}l3 -3h3`, 0.8)
        rect(ctx, '#24394a', 9, 5, 8, 2.4)
        rect(ctx, rng() < 0.55 ? '#ffba53' : '#79fcff', 10, 5.5, 4, 1.2)
    }
}

function insert(ctx: Ctx, w: number, kind: string) {
    const x = w - 10
    fill(ctx, '#dcf6ff', `M8 4H${x + 2}l-4 9H12Z`)
    fill(ctx, ink, `M8 3H${x + 2}l-4 9H12Z`)
    if (kind === 'pipes') {
        for (const y of [5, 8.4]) {
            rect(ctx, '#975938', 13, y, x - 16, 2.7)
            rect(ctx, '#ffcc89', 13, y + 0.35, x - 16, 0.8)
        }
        for (let i = 18; i < x - 5; i += 18) {
            rect(ctx, ink, i, 4, 4, 8)
            rect(ctx, '#95aab4', i, 4, 2.7, 6)
        }
    } else if (kind === 'hazard') {
        for (let i = 12; i <= x - 9; i += 9) fill(ctx, '#ffb04a', `M${i} 11l4 -6h5l-4 6Z`)
    } else {
        const hot = kind === 'furnace'
        rect(ctx, hot ? '#d15319' : '#14667c', 12, 5, x - 14, 5.5)
        rect(ctx, hot ? '#ff9b32' : '#4ccad5', 12, 6, x - 14, 3.4)
        rect(ctx, hot ? '#fff6b8' : '#daffff', 12, 6.6, x - 14, 1.1)
        for (let i = 17; i < x - 3; i += hot ? 5 : 21) {
            rect(ctx, ink, i, 4, 3, 7.5)
            rect(ctx, '#90a4ae', i, 5, 1.8, 5.4)
            rect(ctx, '#e5faff', i, 5.5, 1.8, 1)
        }
    }
}

function edges(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const { floors, ceilings, walls } = surfaces(map)
    for (const { x, y, dx } of walls) {
        rect(ctx, dx < 0 ? '#daf8ff' : '#435766', x, y, -dx * 1.35, h)
        rect(ctx, '#293948', x - dx * 1.35, y, -dx * 0.7, h)
    }
    for (const { row, from, to } of ceilings) {
        rect(ctx, '#253042', from * w, (row + 1) * h - 1.35, (to - from + 1) * w, 1.35)
    }
    for (const { row, from, to } of floors) {
        const x = from * w,
            y = row * h,
            span = (to - from + 1) * w
        rect(ctx, '#24354a', x, y, span, 3)
        rect(ctx, '#afe0ec', x, y, span, 2)
        rect(ctx, '#f1ffff', x, y, span, 0.95)
        for (let i = 3; i < span - 3; i += 3 + rng() * 10)
            rect(ctx, '#55778c', x + i, y + 1.1, rng() * 2, 0.8)
    }
}

function fade(ctx: Ctx, width: number, height: number, w: number, h: number) {
    for (const side of [-1, 1]) {
        const x = side === 1 ? 0 : width,
            y = side === 1 ? 0 : height
        const stops: [number, string][] = [
            [0, '#0a1822'],
            [0.28, '#0a1822e0'],
            [0.84, '#0a18221a'],
            [1, '#0a182200'],
        ]
        ctx.fillStyle = hGradient(ctx, x, x + side * w, stops)
        ctx.fillRect(x, 0, side * w, height)
        ctx.fillStyle = vGradient(ctx, y, y + side * h, stops)
        ctx.fillRect(0, y, width, side * h)
    }
}

function paintTeams(ctx: Ctx, map: MapGrid, runs: Run[]) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of runs)
        for (let col = from; col <= to; col++) {
            const team = map.team(col, row)
            if (team !== 'red' && team !== 'blue') continue
            const color = team === 'red' ? C.teamRed : C.teamBlue
            rect(ctx, shade(color, -0.25), col * w, row * h + 3, w, h - 5)
            rect(ctx, shade(color, 0.45), col * w, row * h + 3, w, 1.6)
        }
}

function solidRuns(map: MapGrid, posts?: Uint8Array) {
    const solid = (col: number, row: number) =>
        map.solid(col, row) && !posts?.[row * map.cols + col]
    const runs: Run[] = []
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!solid(col, row)) continue
            const from = col
            while (col + 1 < map.cols && solid(col + 1, row)) col++
            runs.push({ row, from, to: col })
        }
    return runs
}
