import type { Rng } from '../../core/random'
import { disc, fill, radial, rect, rgba, shade, vGradient } from '../canvas'
import { surfaces } from '../grid'
import type { MapGrid } from '../types'
import { line, type Ctx } from './draw'
import { fbm } from './noise'
import type { Pie } from './pies'

type Wall = (col: number, row: number) => boolean

const BRICKS = ['#c98a62', '#c17d58', '#d0956b', '#b97455', '#d29c75', '#c58460']
const PLASTER = ['#dab183', '#d3a47b', '#dfbb92', '#d09b7a']
const MORTAR = '#9c6a52'
const STONE = '#f3dfb9'

export function paintWalls(ctx: Ctx, map: MapGrid, pies: Pie[], rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    const wall = (col: number, row: number) =>
        map.solid(col, row) && !pies.some((pie) => pie.has(col, row))
    const shape = new Path2D()
    for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
            if (!wall(col, row)) continue
            const from = col
            while (col + 1 < cols && wall(col + 1, row)) col++
            shape.rect(from * w, row * h, (col + 1 - from) * w, h)
        }
    ctx.save()
    ctx.clip(shape)
    rect(ctx, MORTAR, 0, 0, cols * w, rows * h)
    for (let row = 0; row < rows * 2; row++)
        for (let x = -rng() * 16; x < cols * w;) {
            const long = 13 + rng() * 11
            const [from, to] = [Math.floor(x / w), Math.floor((x + long) / w)]
            if (wall(from, row >> 1) || wall(to, row >> 1)) brick(ctx, x, row * 8, long, rng)
            x += long
        }
    plaster(ctx, map, wall, rng)
    wear(ctx, map, wall, rng)
    ctx.restore()
    paintEdges(ctx, map, wall, rng)
    treasures(ctx, map, wall, rng)
}

function brick(ctx: Ctx, x: number, y: number, long: number, rng: Rng) {
    const tone = shade(BRICKS[Math.floor(rng() * BRICKS.length)]!, rng() * 0.1 - 0.05)
    const [tilt, drop] = [rng() * 0.7 - 0.35, rng() * 0.5]
    fill(
        ctx,
        tone,
        `M${x + 0.6} ${y + 0.7 + drop}Q${x + long / 2} ${y + 0.5 + tilt} ${x + long - 0.5} ${y + 0.7}L${x + long - 0.4} ${y + 7.2}Q${x + long / 2} ${y + 7.5 + tilt} ${x + 0.5} ${y + 7.3}Z`,
    )
    line(ctx, '#ffe3bd55', `M${x + 1.4} ${y + 1.4 + drop}H${x + long - 2}`, 0.7)
    line(ctx, '#7d47383d', `M${x + 1} ${y + 6.8}H${x + long - 1.4}`, 0.7)
    if (rng() < 0.4) disc(ctx, '#7d473840', x + 3 + rng() * (long - 6), y + 2.6 + rng() * 3, 0.6)
}

function plaster(ctx: Ctx, map: MapGrid, wall: Wall, rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    const drift = rng() * 50
    const coat = new Path2D()
    for (let row = 0; row < rows; row++)
        for (let half = 0; half < cols * 2; half++) {
            const [x, y] = [((half + 0.5) * w) / 2, (row + 0.5) * h]
            if (!wall(half >> 1, row)) continue
            if (fbm(x / 165 + drift, y / 120 + drift, 3) < 0.46) continue
            blob(coat, x, y, 12.5, rng)
        }
    ctx.lineJoin = 'round'
    ctx.save()
    ctx.translate(0.5, 1.3)
    ctx.strokeStyle = '#6d3e3455'
    ctx.lineWidth = 1.6
    ctx.stroke(coat)
    ctx.restore()
    ctx.strokeStyle = '#f7dfb8'
    ctx.lineWidth = 0.9
    ctx.stroke(coat)
    ctx.save()
    ctx.clip(coat)
    rect(ctx, PLASTER[0]!, 0, 0, cols * w, rows * h)
    for (let row = 0; row < rows; row += 2)
        for (let col = 0; col < cols; col += 2) {
            if (![0, 1].some((i) => wall(col + i, row) || wall(col + i, row + 1))) continue
            const [x, y, r] = [(col + rng() * 2) * w, (row + rng() * 2) * h, 26 + rng() * 34]
            const tone = PLASTER[Math.floor(rng() * PLASTER.length)]!
            ctx.fillStyle = radial(ctx, x, y, r, [
                [0, rgba(tone, 0.85)],
                [0.5, rgba(tone, 0.5)],
                [1, rgba(tone, 0)],
            ])
            ctx.fillRect(x - r, y - r, r * 2, r * 2)
        }
    ctx.restore()
}

function blob(path: Path2D, x: number, y: number, r: number, rng: Rng) {
    const turn = rng() * 6
    for (let i = 0; i < 9; i++) {
        const a = turn + (i / 9) * Math.PI * 2
        const reach = r * (0.82 + rng() * 0.36)
        const [px, py] = [x + Math.cos(a) * reach, y + Math.sin(a) * reach * 0.82]
        if (i) path.lineTo(px, py)
        else path.moveTo(px, py)
    }
    path.closePath()
}

function wear(ctx: Ctx, map: MapGrid, wall: Wall, rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
            if (!wall(col, row)) continue
            const [x, y] = [(col + rng()) * w, (row + rng()) * h]
            for (let i = 0; i < 5; i++)
                disc(
                    ctx,
                    i % 2 ? '#fff3d6a0' : '#91594370',
                    x + (rng() - 0.5) * w,
                    y + (rng() - 0.5) * h,
                    0.25 + rng() * 0.45,
                )
            if (rng() < 0.16)
                line(
                    ctx,
                    '#8a54428c',
                    `M${x} ${y}l${2 + rng() * 4} ${2 + rng() * 3}l${rng() * 3 - 1} ${3 + rng() * 3}l${3 + rng() * 4} ${2 + rng() * 2}`,
                    0.5,
                )
            if (rng() < 0.2) {
                ctx.fillStyle = vGradient(ctx, y, y + 16, [
                    [0, '#a4604630'],
                    [1, '#a4604600'],
                ])
                ctx.fillRect(x, y, 2 + rng() * 7, 16)
            }
        }
}

function paintEdges(ctx: Ctx, map: MapGrid, wall: Wall, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const { floors, ceilings, walls } = surfaces(map)
    for (const { row, from, to } of ceilings) {
        if (!wall(from, row)) continue
        const [x, y, long] = [from * w, (row + 1) * h, (to + 1 - from) * w]
        rect(ctx, '#7a463a66', x, y - 2.6, long, 2.6)
        rect(ctx, '#5d3330a0', x, y - 0.8, long, 0.8)
    }
    for (const { x, y, dx } of walls) {
        if (!wall(Math.floor((x - dx) / w), Math.floor((y + 1) / h))) continue
        rect(ctx, '#5d333068', dx > 0 ? x - 1 : x, y, 1, h)
    }
    for (const { row, from, to } of floors) {
        if (!wall(from, row)) continue
        const [left, right, y] = [from * w, (to + 1) * w, row * h]
        rect(ctx, '#70413a70', left, y + 4, right - left, 1.6)
        for (let x = left; x < right;) {
            const long = right - x < 46 ? right - x : 22 + rng() * 24
            const tone = shade(STONE, rng() * 0.05 - 0.05)
            ctx.fillStyle = vGradient(ctx, y, y + 4.4, [
                [0, shade(tone, 0.5)],
                [0.3, tone],
                [1, shade(tone, -0.17)],
            ])
            ctx.beginPath()
            ctx.roundRect(x + 0.2, y, long - 0.4, 4.4, [0.6, 0.6, 1.3, 1.3])
            ctx.fill()
            if (rng() < 0.3) disc(ctx, '#a9785c80', x + 4 + rng() * (long - 8), y + 2.6, 0.5)
            x += long
        }
    }
}

function treasures(ctx: Ctx, map: MapGrid, wall: Wall, rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    const taken: [number, number][] = []
    const kinds = [majolica, niche, majolica, shutters]
    let next = Math.floor(rng() * kinds.length)
    for (let tries = 0; tries < cols * rows * 0.5; tries++) {
        const [col, row] = [Math.floor(rng() * (cols - 1)), 1 + Math.floor(rng() * (rows - 2))]
        const fits = [0, 1].every((c) => [-1, 0, 1].every((r) => wall(col + c, row + r)))
        if (!fits || taken.some(([c, r]) => Math.hypot(c - col, r - row) < 8)) continue
        if (map.team(col, row) !== 'neutral') continue
        taken.push([col, row])
        ctx.save()
        ctx.translate((col + 1) * w, (row + 0.5) * h)
        kinds[next++ % kinds.length]!(ctx)
        ctx.restore()
    }
}

function niche(ctx: Ctx) {
    const arch = 'M-9 11V-3A9 9 0 0 1 9 -3V11Z'
    line(ctx, '#f6e2bd', arch, 3.4)
    line(ctx, '#8a54428c', 'M-11 12V-3A11 11 0 0 1 11 -3V12', 0.6)
    ctx.fillStyle = radial(ctx, 0, 4, 16, [
        [0, '#c9824f'],
        [1, '#7a4438'],
    ])
    ctx.fill(new Path2D(arch))
    fill(ctx, '#2f5c94', 'M-4 3H4L3 10.6H-3Z')
    line(ctx, '#f6e6c4', 'M-3.6 5.4L-1.8 7.4L0 5.4L1.8 7.4L3.6 5.4', 0.7)
    for (const [x, y, r] of [
        [-3, 0, 3],
        [2.6, -0.6, 3.2],
        [0, -4, 3],
    ] as const)
        disc(ctx, '#4d7a45', x, y, r)
    for (const [x, y] of [
        [-3.4, 0.4],
        [2.8, 0.8],
        [0.4, -3.8],
    ] as const) {
        disc(ctx, '#f2bd3a', x, y, 1.5)
        disc(ctx, '#fff0a8', x - 0.4, y - 0.5, 0.5)
    }
    rect(ctx, '#f8e8c8', -11.5, 10.6, 23, 2)
}

function shutters(ctx: Ctx) {
    rect(ctx, '#f6e2bd', -15.5, -12, 31, 24)
    rect(ctx, '#8a544260', -15.5, 12, 31, 0.8)
    rect(ctx, '#f0a858', -13.5, -10, 27, 20)
    rect(ctx, '#ffdc96', -11, -8, 22, 12)
    line(ctx, '#8a5442', 'M0 -10V10M-13 -1H13', 1)
    for (const x of [-13.5, 5.5]) {
        rect(ctx, '#5f8f7c', x, -10, 8, 20)
        for (let y = -8.4; y < 9; y += 2.2) rect(ctx, '#42705f', x + 1.2, y, 5.6, 0.9)
        line(ctx, '#83b09a', `M${x + 0.4} 9.4V-9.6H${x + 7.6}`, 0.6)
    }
    rect(ctx, '#a95a3e', -14, 8.6, 28, 4)
    for (let i = 0; i < 9; i++) {
        disc(ctx, i % 2 ? '#4d7a45' : '#5f8f4f', -12 + i * 3, 7.6 - (i % 3), 2.1)
        if (i % 2) disc(ctx, '#d8553f', -12 + i * 3, 6.4 - (i % 3), 1.1)
    }
}

function majolica(ctx: Ctx) {
    rect(ctx, '#8a544270', -17.4, -9.2, 35, 19)
    for (const x of [-16, 0]) {
        ctx.save()
        ctx.translate(x + 8, 0)
        ctx.fillStyle = vGradient(ctx, -8, 8, [
            [0, '#fbf4e0'],
            [1, '#e6d8b8'],
        ])
        ctx.fillRect(-7.7, -7.7, 15.4, 15.4)
        for (let a = 0; a < 4; a++) {
            ctx.rotate(Math.PI / 2)
            fill(ctx, '#3f6ea6', 'M7.7 7.7H2.4Q3.4 4 7.7 2.4Z')
            fill(ctx, '#ecb845', 'M7.7 7.7H5Q5.4 5.6 7.7 5Z')
            fill(
                ctx,
                '#3f6ea6',
                'M0 -1.2Q2.6 -2.6 2.2 -5.6Q0 -4.8 0 -1.2Q0 -4.8 -2.2 -5.6Q-2.6 -2.6 0 -1.2Z',
            )
            line(ctx, '#6d9a57', 'M1.4 -1.4L4.4 -4.4', 0.7)
        }
        disc(ctx, '#ecb845', 0, 0, 1.6)
        disc(ctx, '#b5472a', 0, 0, 0.7)
        ctx.restore()
    }
}
