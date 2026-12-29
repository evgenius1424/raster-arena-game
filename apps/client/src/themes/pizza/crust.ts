import type { Rng } from '../../core/random'
import { disc, fill, radial, rect, rgba, shade, vGradient } from '../canvas'
import { surfaces } from '../grid'
import { paintPlatforms, materialAt } from '../materials'
import type { MapGrid } from '../types'
import { basil, circle, curtain, line, pepperoni, pourCheese, type Ctx } from './draw'
import { C } from './palette'

type Cell = [col: number, row: number]
type Topping = (ctx: Ctx, x: number, y: number, rng: Rng) => void

interface Pie {
    cells: Cell[]
    has(col: number, row: number): boolean
}

const RIM = 4.4
const TUFF = ['#d9b27c', '#cfa36c', '#e0be8c', '#c99b69', '#d6ab7a', '#dcb787']
const RECIPES: { main: Topping; side: Topping }[] = [
    { main: salami, side: leaf },
    { main: salami, side: olive },
    { main: mushroom, side: olive },
    { main: tomato, side: leaf },
    { main: salami, side: chili },
]

export function paintCrust(ctx: Ctx, map: MapGrid, rng: Rng) {
    paintTuff(ctx, map, rng)
    const pies = findPies(map)
    pies.forEach((pie, i) => paintPie(ctx, map, pie, RECIPES[i % RECIPES.length]!, rng))
    paintPlatforms(ctx, map, 'pizza', { majolica, box, marble })
    paintTeams(ctx, map)
    paintUnderside(ctx, map, rng)
    paintFloors(ctx, map, rng)
}

function isWall({ cols, rows }: MapGrid, col: number, row: number) {
    return col <= 0 || row <= 0 || col >= cols - 1 || row >= rows - 1
}

function isPie(map: MapGrid, col: number, row: number) {
    return (
        !isWall(map, col, row) &&
        map.solid(col, row) &&
        map.team(col, row) === 'neutral' &&
        materialAt(map, 'pizza', col, row) === 'pie'
    )
}

function findPies(map: MapGrid) {
    const seen = new Set<number>()
    const pies: Pie[] = []
    const key = (col: number, row: number) => row * map.cols + col
    for (let row = 1; row < map.rows - 1; row++)
        for (let col = 1; col < map.cols - 1; col++) {
            if (seen.has(key(col, row)) || !isPie(map, col, row)) continue
            const cells: Cell[] = [[col, row]]
            const own = new Set([key(col, row)])
            for (const [c, r] of cells)
                for (const [dx, dy] of [
                    [1, 0],
                    [-1, 0],
                    [0, 1],
                    [0, -1],
                ] as const) {
                    const k = key(c + dx, r + dy)
                    if (own.has(k) || !isPie(map, c + dx, r + dy)) continue
                    own.add(k)
                    cells.push([c + dx, r + dy])
                }
            for (const k of own) seen.add(k)
            pies.push({ cells, has: (c, r) => own.has(key(c, r)) })
        }
    return pies
}

function paintPie(ctx: Ctx, map: MapGrid, pie: Pie, recipe: (typeof RECIPES)[number], rng: Rng) {
    const { tileW: w, tileH: h } = map
    const edge = new Path2D(outline(pie, w, h))
    ctx.save()
    ctx.clip(edge, 'evenodd')
    for (const [col, row] of pie.cells) {
        rect(ctx, '#f7d27d', col * w - 0.5, row * h - 0.5, w + 1, h + 1)
        for (let i = 0; i < 5; i++) {
            const [x, y, r] = [(col + rng()) * w, (row + rng()) * h, 4 + rng() * 7]
            const color = ['#fff1c4', '#fff1c4', '#eeb04f', '#ffe6a4', '#e79a42'][i]!
            ctx.fillStyle = radial(ctx, x, y, r, [
                [0, rgba(color, 0.95)],
                [0.6, rgba(color, 0.6)],
                [1, rgba(color, 0)],
            ])
            ctx.fillRect(x - r, y - r, r * 2, r * 2)
        }
    }
    for (const [col, row] of pie.cells) blisters(ctx, col * w, row * h, w, h, rng)
    for (const [width, color] of [
        [13, '#e2823a55'],
        [10.8, '#b8391d'],
        [9.4, '#8a4a1e'],
        [8.6, '#c17f34'],
        [7, '#dda04c'],
        [5.4, '#efc27a'],
        [3.8, '#f8dda6'],
        [2.4, '#e3aa58'],
        [1.2, '#7c421c'],
    ] as const) {
        ctx.lineJoin = 'round'
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke(edge)
    }
    bakeRim(ctx, map, pie, rng)
    scatter(ctx, map, pie, recipe, rng)
    ctx.restore()
}

// Follows the edge of the tiles with the pie on the right, and rounds every corner.
function outline({ cells, has }: Pie, w: number, h: number, r = 3.4) {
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

function blisters(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng) {
    for (let i = 0; i < 3; i++) {
        const [cx, cy, r] = [x + rng() * w, y + rng() * h, 0.8 + rng() * 1.5]
        disc(ctx, '#c9762c5c', cx, cy, r)
        disc(ctx, '#fff6d8a0', cx - r * 0.3, cy - r * 0.35, r * 0.5)
    }
}

function bakeRim(ctx: Ctx, map: MapGrid, { cells, has }: Pie, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const spot = (x: number, y: number, flat: boolean) => {
        const size = 0.7 + rng() * 1.7
        const long = size * (1.2 + rng())
        const [rx, ry] = flat ? [long, size * 0.6] : [size * 0.6, long]
        for (const [grow, color] of [
            [1.5, '#a5602a70'],
            [1, '#5f2f16c8'],
            [0.5, '#2f160cc0'],
        ] as const) {
            ctx.fillStyle = color
            ctx.beginPath()
            ctx.ellipse(x, y, rx * grow, ry * grow, 0, 0, Math.PI * 2)
            ctx.fill()
        }
    }
    const bubble = (x: number, y: number) => {
        const r = 1.2 + rng() * 1.1
        disc(ctx, '#b06c2c', x, y + 0.5, r)
        disc(ctx, '#f0c47c', x, y, r * 0.9)
        disc(ctx, '#fff0c8', x - r * 0.3, y - r * 0.35, r * 0.36)
    }
    for (const [c, r] of cells) {
        const [x, y] = [c * w, r * h]
        for (const [open, flat, at] of [
            [!has(c, r - 1), true, 2],
            [!has(c, r + 1), true, h - 2],
            [!has(c - 1, r), false, 2],
            [!has(c + 1, r), false, w - 2],
        ] as const) {
            if (!open) continue
            for (let i = 0; i < (flat ? 3 : 1); i++) {
                const along = rng() * (flat ? w : h)
                const [px, py] = flat ? [x + along, y + at] : [x + at, y + along]
                if (rng() < 0.62) spot(px, py, flat)
                else bubble(px, py)
            }
        }
    }
}

function scatter(
    ctx: Ctx,
    map: MapGrid,
    { cells, has }: Pie,
    { main, side }: (typeof RECIPES)[number],
    rng: Rng,
) {
    const { tileW: w, tileH: h } = map
    for (const [c, r] of cells) {
        const low = has(c, r - 1) || has(c, r + 1)
        const [x, y] = [c * w, r * h]
        const middle =
            has(c, r - 1) && !has(c, r + 1) ? 6.4 : !has(c, r - 1) && has(c, r + 1) ? 9.6 : 8
        const shift = r % 2 ? 6 : 0
        const left = has(c - 1, r) ? 3 : RIM + 4.6
        const right = has(c + 1, r) ? w - 3 : w - RIM - 4.6
        for (const [i, at] of [8 + shift, 24 + shift * 0.4].entries()) {
            const px = Math.min(right, Math.max(left, at + rng() * 4 - 2))
            const py = y + middle + (low ? rng() * 3 - 1.5 : 0)
            if (i === 0 || rng() < 0.42) main(ctx, x + px, py, rng)
            else side(ctx, x + px, py, rng)
        }
        if (rng() < 0.6)
            crumbs(ctx, x + left + rng() * (right - left), y + middle + rng() * 6 - 3, rng)
    }
}

function salami(ctx: Ctx, x: number, y: number, rng: Rng) {
    ctx.fillStyle = radial(ctx, x, y, 7.6, [
        [0, '#ea7a2ea0'],
        [0.65, '#ea7a2e70'],
        [1, '#ea7a2e00'],
    ])
    ctx.fillRect(x - 8, y - 8, 16, 16)
    pepperoni(ctx, x, y, 4.1 + rng() * 0.6, rng() * 6)
}

function leaf(ctx: Ctx, x: number, y: number, rng: Rng) {
    basil(ctx, x, y, 4 + rng(), rng() * 6)
    if (rng() < 0.5) basil(ctx, x + 2.6, y + 1.6, 3.2, rng() * 6)
}

function olive(ctx: Ctx, x: number, y: number, rng: Rng) {
    for (const [dx, dy] of [
        [-2.4, rng() * 2 - 1],
        [3, rng() * 3 - 2],
    ] as const) {
        disc(ctx, '#7a3a1266', x + dx + 0.3, y + dy + 0.7, 2.5)
        disc(ctx, '#2c2630', x + dx, y + dy, 2.3)
        disc(ctx, '#f2c670', x + dx, y + dy, 0.95)
        line(ctx, '#8d8296', `M${x + dx - 1.6} ${y + dy - 0.5}q.4 -1.1 1.4 -1.2`, 0.45)
    }
}

function mushroom(ctx: Ctx, x: number, y: number, rng: Rng) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rng() * 1.6 - 0.8)
    const cap =
        'M-4.4 .4Q-4.6 -3.8 0 -4Q4.6 -3.8 4.4 .4Q3 1.4 1.3 .6L1.6 3.6Q0 4.6 -1.6 3.6L-1.3 .6Q-3 1.4 -4.4 .4Z'
    ctx.save()
    ctx.translate(0.4, 0.9)
    fill(ctx, '#7a3a1266', cap)
    ctx.restore()
    fill(ctx, '#ead2ab', cap)
    line(ctx, '#7d5636', cap, 0.6)
    line(ctx, '#9c714a', 'M-3.2 -.3Q-1.8 -1.4 -1.2 .2M3.2 -.3Q1.8 -1.4 1.2 .2', 0.6)
    line(ctx, '#fff4da', 'M-3.2 -1.8Q-1.8 -3.2 .4 -3.2', 0.6)
    ctx.restore()
}

function tomato(ctx: Ctx, x: number, y: number, rng: Rng) {
    disc(ctx, '#8a35125c', x + 0.3, y + 0.8, 4.5)
    disc(ctx, '#a82a18', x, y, 4.1)
    disc(ctx, '#dc4c2c', x, y, 3.4)
    const turn = rng() * 2
    for (let i = 0; i < 4; i++) {
        const a = turn + (i * Math.PI) / 2
        const [cx, cy] = [x + Math.cos(a) * 1.8, y + Math.sin(a) * 1.8]
        disc(ctx, '#f08a4a', cx, cy, 1.05)
        disc(ctx, '#fbe0a0', cx, cy, 0.36)
    }
    line(ctx, '#ffd0ac', `M${x - 3} ${y - 1.4}q.8 -1.6 2.4 -1.8`, 0.5)
}

function chili(ctx: Ctx, x: number, y: number, rng: Rng) {
    for (let i = 0; i < 3; i++) {
        const [cx, cy] = [x + i * 3 - 3, y + rng() * 4 - 2]
        line(ctx, '#8f1d12', circle(cx, cy, 1.3), 0.95)
        line(ctx, '#f0673c', `M${cx - 1.2} ${cy - 0.4}q.4 -.9 1.2 -.9`, 0.4)
    }
}

function crumbs(ctx: Ctx, x: number, y: number, rng: Rng) {
    for (let i = 0; i < 4; i++)
        disc(
            ctx,
            ['#4f7a33', '#7c421c', '#c23a1f', '#4f7a33'][i]!,
            x + rng() * 6 - 3,
            y + rng() * 4 - 2,
            0.35 + rng() * 0.2,
        )
}

function paintTuff(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
            if (!map.solid(col, row) || !isWall(map, col, row)) continue
            const start = col * w
            while (col + 1 < cols && map.solid(col + 1, row) && isWall(map, col + 1, row)) col++
            const end = (col + 1) * w
            rect(ctx, '#7d4f35', start, row * h, end - start, h)
            const long = end - start > w
            for (let x = start; x < end;) {
                const left = end - x
                const width =
                    left < 42 ? (left > 26 && !long && row % 2 ? 12 : left) : 20 + rng() * 18
                tuffBlock(ctx, x, row * h, width, h, rng)
                x += width
            }
        }
}

function tuffBlock(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng) {
    const tone = shade(TUFF[Math.floor(rng() * TUFF.length)]!, rng() * 0.12 - 0.08)
    const r = 1.4 + rng()
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.roundRect(0.45, 0.45, w - 0.9, h - 0.9, r)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.24)],
        [0.25, tone],
        [0.75, shade(tone, -0.08)],
        [1, shade(tone, -0.26)],
    ])
    ctx.fill()
    ctx.clip()
    line(ctx, '#fff0cd9c', `M1 ${h - 3}V2.4Q1.1 1.1 2.6 1.1H${w - 3}`, 0.6)
    for (let i = 0; i < w * 0.7; i++) {
        const [px, py, size] = [rng() * w, 2 + rng() * (h - 4), 0.3 + rng() * 0.75]
        disc(ctx, rng() < 0.6 ? '#7a4a305c' : '#fff0d06a', px, py, size)
    }
    for (let i = 0; i < 2; i++) {
        const [px, py] = [rng() * w, 4 + rng() * (h - 7)]
        fill(ctx, '#8a573a58', `M${px} ${py}q1.6 -1.4 3 0t-.6 1.8q-2 .6 -2.4 -1.8Z`)
        line(ctx, '#fff0d070', `M${px} ${py + 1.8}q1.4 .9 2.6 0`, 0.4)
    }
    ctx.restore()
}

function majolica(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#6f5a4a', 0, 0, w, h)
    const count = Math.round(w / 16)
    for (let i = 0; i < count; i++) {
        ctx.save()
        ctx.translate(i * 16 + 8, h / 2 + 0.6)
        ctx.fillStyle = vGradient(ctx, -8, 8, [
            [0, '#fbf4e0'],
            [1, '#dccfb2'],
        ])
        ctx.fillRect(-7.6, -8, 15.2, 15)
        const blue = '#2f5f9c'
        for (let a = 0; a < 4; a++) {
            ctx.rotate(Math.PI / 2)
            fill(ctx, blue, 'M7.6 7.4H2.4Q3.4 4 7.6 2.6Z')
            fill(ctx, '#e9b23f', 'M7.6 7.4H5Q5.4 5.6 7.6 5Z')
            fill(
                ctx,
                i % 2 ? '#d98a2f' : blue,
                'M0 -1.2Q2.6 -2.6 2.2 -5.6Q0 -4.8 0 -1.2Q0 -4.8 -2.2 -5.6Q-2.6 -2.6 0 -1.2Z',
            )
            line(ctx, '#5f8f4a', 'M1.4 -1.4L4.4 -4.4', 0.7)
        }
        disc(ctx, '#e9b23f', 0, 0, 1.6)
        disc(ctx, '#b5472a', 0, 0, 0.7)
        line(ctx, '#ffffffa0', 'M-6.8 5V-7H5', 0.5)
        ctx.restore()
    }
}

function box(ctx: Ctx, w: number, h: number) {
    rect(ctx, C.cardDark, 0, 0, w, h)
    for (const y of [1, 8.4]) {
        ctx.fillStyle = vGradient(ctx, y, y + 7, [
            [0, '#f3dcb0'],
            [0.2, '#e2bd85'],
            [1, '#c0905a'],
        ])
        ctx.fillRect(0.7, y, w - 1.4, 7)
        rect(ctx, '#c5472c', 0.7, y + 2.2, w - 1.4, 1)
        rect(ctx, '#c5472c', 0.7, y + 4.6, w - 1.4, 1)
        for (let x = 6; x < w - 4; x += 32) {
            const at = x + (y > 4 ? 14 : 0)
            if (at > w - 14) continue
            fill(ctx, '#e8c795', `M${at - 1.4} ${y + 1.2}h13v5.2h-13Z`)
            fill(ctx, '#b23a24', `M${at} ${y + 1.6}h10.2l-5.1 4.4Z`)
            for (const dx of [3.2, 6.8, 5])
                disc(ctx, '#f3dcb0', at + dx, y + (dx === 5 ? 3.9 : 2.6), 0.55)
        }
        line(ctx, '#8a5b32', `M.7 ${y + 7}H${w - 0.7}`, 0.6)
        for (const x of [2.4, w - 3.6]) rect(ctx, '#8a5b32', x, y + 5.4, 1.2, 1.6)
    }
}

function marble(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#fdf8ee'],
        [0.5, '#e6ded2'],
        [1, '#b8aaa0'],
    ])
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    for (let x = -6; x < w; x += 19) {
        line(ctx, '#97898a90', `M${x} ${h}q5 -5 9 -6t6 -5t9 -5`, 0.8)
        line(ctx, '#b9a9a870', `M${x + 9} ${h - 6}q5 1 8 5M${x + 3} 3q6 1 9 5`, 0.5)
    }
    ctx.restore()
    rect(ctx, C.brass, 0, h - 4.6, w, 1.5)
    rect(ctx, C.brassHi, 0, h - 4.6, w, 0.5)
    line(ctx, '#6d5a55', `M.4 .4H${w - 0.4}V${h - 0.4}H.4Z`, 0.7)
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            const team = map.solid(col, row) && map.team(col, row)
            if (team !== 'red' && team !== 'blue') continue
            const color = team === 'red' ? C.teamRed : C.teamBlue
            ctx.save()
            ctx.translate(col * w, row * h)
            ctx.fillStyle = vGradient(ctx, 0, h, [
                [0, color],
                [1, shade(color, -0.4)],
            ])
            ctx.fillRect(0, 0, w, h)
            line(ctx, shade(color, 0.5), `M1 ${h - 2}V1.4H${w - 2}`, 0.8)
            line(ctx, shade(color, 0.6), 'M11 6.4Q16 3.6 21 6.4L16 14Z', 0.9)
            ctx.restore()
        }
}

function paintFloors(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors)
        for (let col = from; col <= to; col++) {
            const pie = isPie(map, col, row)
            const start = col
            while (col < to && isPie(map, col + 1, row) === pie) col++
            if (pie) continue
            const [x0, x1, y] = [start * w, (col + 1) * w, row * h]
            const wide = isWall(map, start, row)
            pourCheese(
                ctx,
                x0,
                x1,
                y,
                curtain(x0, x1, y, rng, { base: 2.6, reach: wide ? 9 : 7, gap: 11, thick: 1.8 }),
            )
        }
}

function paintUnderside(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).ceilings) {
        const y = (row + 1) * h
        const roof = row === 0
        for (let x = from * w + 3; x < (to + 1) * w - 8;) {
            const width = Math.min(12 + rng() * 26, (to + 1) * w - 3 - x)
            if (rng() < (roof ? 0.72 : 0.6) && width > 8)
                pourCheese(
                    ctx,
                    x + 4,
                    x + width - 4,
                    y - 2.6,
                    curtain(x, x + width, y - 2.6, rng, {
                        base: 3.2,
                        reach: roof ? 26 : 15,
                        gap: 4,
                        thick: roof ? 1.9 : 1.6,
                        spill: true,
                    }),
                )
            x += width + 3 + rng() * 12
        }
    }
}
