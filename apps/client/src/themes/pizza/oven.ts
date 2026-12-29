import type { Rng } from '../../core/random'
import {
    createArt,
    disc,
    fill,
    glow,
    hGradient,
    radial,
    rect,
    rgba,
    shade,
    vGradient,
} from '../canvas'
import { surfaces } from '../grid'
import type { Art, LiveMap, MapGrid, Point } from '../types'
import { basil, circle, line, type Ctx } from './draw'

const HEIGHT = 58
const HEARTH = 17
const MOUTH = `M-15 ${-HEARTH}V-22Q-14.6 -38 0 -38.6Q14.6 -38 15 -22V${-HEARTH}Z`
const BAKES = [
    { dough: '#f3dcae', edge: '#dcb984', sauce: '#c8442a', cheese: '#fff6e2', char: 0 },
    { dough: '#efbd74', edge: '#b56f33', sauce: '#b93a1e', cheese: '#ffe49c', char: 0.55 },
    { dough: '#cf8a45', edge: '#74401f', sauce: '#8d2a16', cheese: '#eeb557', char: 1 },
]

export function placeOven(map: MapGrid): Point | null {
    let best: (Point & { cost: number }) | null = null
    for (const { row, from, to } of surfaces(map).floors)
        for (let col = from; col < to; col++) {
            const room = headroom(map, col, row)
            if (room < 4) continue
            const x = (col + 1) * map.tileW
            const cost =
                Math.abs(col / map.cols - 0.3) * 1.2 +
                Math.abs(row / map.rows - 0.66) +
                (to - from < 3 ? 0.4 : 0) +
                (col === from || col === to - 1 ? 0.12 : 0)
            if (!best || cost < best.cost) best = { x, y: row * map.tileH, cost }
        }
    return best && { x: best.x, y: best.y }
}

export function paintOven(ctx: Ctx, { x, y }: Point, density: number, rng: Rng, live?: LiveMap) {
    ctx.save()
    ctx.translate(x, y)
    glow(ctx, 0, -26, 62, '#ff9a48', 0.3)
    chimney(ctx)
    dome(ctx, rng)
    plinth(ctx, rng)
    arch(ctx)
    ctx.restore()
    const art = {
        flame: flame(density),
        ember: ember(density),
        pizzas: BAKES.map((_, i) => pizza(i, density)),
    }
    if (live) {
        live.oven = { x, y: y - HEARTH, ...art }
        return
    }
    for (const { canvas, pivot } of [art.flame, art.pizzas[1]!])
        ctx.drawImage(
            canvas,
            x - pivot.x,
            y - HEARTH - pivot.y,
            canvas.width / density,
            canvas.height / density,
        )
}

function headroom({ solid, reserved }: MapGrid, col: number, row: number) {
    for (let up = 1; up <= 4; up++)
        for (const c of [col, col + 1])
            if (solid(c, row - up) || reserved?.(c, row - up)) return up - 1
    return 4
}

function chimney(ctx: Ctx) {
    ctx.fillStyle = hGradient(ctx, 11, 22, [
        [0, '#8b5141'],
        [0.4, '#b87254'],
        [1, '#6d3b34'],
    ])
    ctx.fillRect(11, -HEIGHT + 3, 11, 26)
    for (let y = -HEIGHT + 6; y < -36; y += 3.4) line(ctx, '#5d333066', `M11 ${y}H22`, 0.5)
    rect(ctx, '#a88a78', 9.6, -HEIGHT, 13.8, 3.4)
    rect(ctx, '#9c6a52', 9.6, -HEIGHT + 2.6, 13.8, 1)
}

function dome(ctx: Ctx, rng: Rng) {
    const path = `M-30 ${-HEARTH}Q-32 -51 0 -51.6Q32 -51 30 ${-HEARTH}Z`
    ctx.fillStyle = radial(ctx, -11, -42, 54, [
        [0, '#c07e5a'],
        [0.45, '#96523f'],
        [1, '#542a2a'],
    ])
    ctx.fill(new Path2D(path))
    ctx.save()
    ctx.clip(new Path2D(path))
    for (let row = 0; row < 11; row++)
        for (let i = 0; i < 16; i++) {
            const x = -34 + i * 4.8 + (row % 2) * 2.4
            const y = -51 + row * 3.3 + (x / 30) ** 2 * 2.6
            rect(
                ctx,
                rgba(['#cf9870', '#a9634a', '#773a32', '#b57556'][Math.floor(rng() * 4)]!, 0.55),
                x,
                y,
                4.2,
                2.6,
            )
        }
    ctx.fillStyle = hGradient(ctx, -30, 32, [
        [0, '#ffe0b030'],
        [0.4, '#ffe0b000'],
        [1, '#3a1b2090'],
    ])
    ctx.fillRect(-34, -54, 68, 40)
    ctx.restore()
    line(ctx, '#ffdcae', 'M-27.4 -28Q-23.4 -46 -3 -49.4', 1)
    line(ctx, '#4a2527', path, 0.9)
}

function plinth(ctx: Ctx, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, -HEARTH, 0, [
        [0, '#8f7166'],
        [1, '#5f4644'],
    ])
    ctx.fillRect(-31, -HEARTH, 62, HEARTH)
    for (let row = 0; row < 3; row++)
        for (let x = -31 + (row % 2 ? -5 : 0); x < 31;) {
            const long = 9 + rng() * 7
            const [left, right] = [Math.max(-31, x), Math.min(31, x + long)]
            rect(
                ctx,
                shade('#87695e', rng() * 0.18 - 0.1),
                left + 0.4,
                -HEARTH + 3 + row * 4.7,
                right - left - 0.8,
                4,
            )
            x += long
        }
    const store = 'M-13 0V-6Q-13 -12 0 -12Q13 -12 13 -6V0Z'
    line(ctx, '#a88a78', store, 1.8)
    fill(ctx, '#33191d', store)
    ctx.save()
    ctx.clip(new Path2D(store))
    for (let i = 0; i < 15; i++) {
        const [x, y] = [-11 + (i % 6) * 4.4 + (i > 5 ? 2 : 0), -2 - Math.floor(i / 6) * 3.9]
        disc(ctx, '#5a3323', x, y, 2.3)
        disc(ctx, '#c08a58', x, y, 1.75)
        line(ctx, '#8a5a38', circle(x, y, 0.9), 0.4)
    }
    ctx.restore()
    rect(ctx, '#a88a78', -34, -HEARTH, 68, 2.6)
    rect(ctx, '#4e3638', -34, -HEARTH + 2.4, 68, 0.9)
}

function arch(ctx: Ctx) {
    for (let i = 0; i <= 14; i++) {
        const a = Math.PI + (i / 14) * Math.PI
        ctx.save()
        ctx.translate(Math.cos(a) * 17.4, -21 + Math.sin(a) * 19.8)
        ctx.rotate(Math.atan2(Math.sin(a) * 17, Math.cos(a) * 19))
        rect(ctx, i % 2 ? '#e8b488' : '#cd8a62', -2.8, -2, 5.6, 4)
        line(ctx, '#5a2f2a', 'M-2.8 -2H2.8V2H-2.8Z', 0.45)
        ctx.restore()
    }
    ctx.fillStyle = radial(ctx, 0, -21, 21, [
        [0, '#d8602a'],
        [0.4, '#8f3320'],
        [1, '#2b0f14'],
    ])
    ctx.fill(new Path2D(MOUTH))
    ctx.save()
    ctx.clip(new Path2D(MOUTH))
    for (const [x, tilt] of [
        [-6, 0.2],
        [6, -0.22],
        [0, 0.05],
    ] as const) {
        ctx.save()
        ctx.translate(x, -HEARTH - 3.4)
        ctx.rotate(tilt)
        rect(ctx, '#2a1316', -7, -1.6, 14, 3)
        rect(ctx, '#ff8a3a', -6, -1.6, 9, 0.7)
        ctx.restore()
    }
    ctx.restore()
}

function flame(density: number): Art {
    const [width, height] = [34, 34]
    const { canvas, ctx } = createArt(width, height, density)
    ctx.translate(width / 2, height)
    glow(ctx, 0, -8, 16, '#ff8a1c', 0.5)
    for (const [color, path] of [
        [
            '#e2470f',
            'M-12 0Q-15 -7 -10 -13Q-10 -9 -7 -9Q-8 -18 -2 -25Q-2 -18 2 -16Q3 -21 7 -23Q6 -16 10 -11Q14 -6 11 0Z',
        ],
        [
            '#ff8d1f',
            'M-9.6 0Q-12 -5 -8 -9.6Q-7 -6 -5 -7Q-5.4 -14 -1.4 -19Q-1 -13 2.4 -11.6Q4 -14 6 -16Q5.6 -11 8 -7.6Q10.6 -4 8.6 0Z',
        ],
        [
            '#ffc94a',
            'M-6.6 0Q-8.6 -3.6 -5.6 -6.4Q-4 -4 -3 -6Q-3 -10 -.6 -13Q0 -8.6 2.6 -7.4Q4 -9 5 -10Q4.6 -6.6 6 -4.6Q7.4 -2 6 0Z',
        ],
        ['#fff3c0', 'M-3.6 0Q-4.6 -2.6 -2.4 -4Q-1.4 -6 -.4 -7.6Q.4 -5 2.4 -4.4Q4.4 -2.6 3.2 0Z'],
    ] as const)
        fill(ctx, color, path)
    return { canvas, density, pivot: { x: width / 2, y: height } }
}

function ember(density: number): Art {
    const size = 116
    const { canvas, ctx } = createArt(size, size, Math.min(1, density))
    glow(ctx, size / 2, size / 2, size / 2, '#ff8a3a', 0.5)
    glow(ctx, size / 2, size / 2, size / 4, '#ffc070', 0.36)
    return { canvas, density: Math.min(1, density), pivot: { x: size / 2, y: size / 2 + 8 } }
}

function pizza(stage: number, density: number): Art {
    const { dough, edge, sauce, cheese, char } = BAKES[stage]!
    const [width, height] = [30, 13]
    const { canvas, ctx } = createArt(width, height, density)
    ctx.translate(width / 2, height - 5.4)
    ctx.scale(1, 0.4)
    disc(ctx, '#2b0f1499', 0, 3.6, 13)
    disc(ctx, shade(edge, -0.25), 0, 2.4, 12.8)
    disc(ctx, edge, 0, 0.4, 12.8)
    disc(ctx, dough, 0, -0.6, 12.2)
    disc(ctx, sauce, 0, -0.6, 9.4)
    for (const [x, y, r] of [
        [-4.6, -3, 3.4],
        [3.6, -4.8, 3.2],
        [5, 2.4, 3.3],
        [-2.4, 4.2, 3.6],
        [0.6, -0.6, 2.4],
    ] as const) {
        disc(ctx, cheese, x, y, r * (0.8 + stage * 0.16))
        if (stage) disc(ctx, rgba('#a4531f', char * 0.5), x + 0.6, y + 0.6, r * 0.34)
    }
    basil(ctx, -1, -4, 4.6, 0.5, stage === 2 ? '#3a4a24' : '#4f8f3a')
    basil(ctx, 2.6, 3.4, 4.2, 2.4, stage === 2 ? '#3a4a24' : '#4f8f3a')
    for (let i = 0; i < 16 && stage; i++) {
        const a = i * 2.4
        disc(
            ctx,
            rgba('#341810', char * 0.8),
            Math.cos(a) * 11.2,
            Math.sin(a) * 11.2 - 0.6,
            0.7 + (i % 3) * 0.6,
        )
    }
    return { canvas, density, pivot: { x: width / 2, y: height - 5.4 } }
}
