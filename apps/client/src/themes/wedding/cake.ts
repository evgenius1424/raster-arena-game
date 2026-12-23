import type { Rng } from '../../core/random'
import { disc, fill, rect, shade, stroke, vGradient } from '../canvas'
import { forEachSolid, surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { MapGrid } from '../types'

type Ctx = CanvasRenderingContext2D
type Finish = (ctx: Ctx, w: number, h: number, rng: Rng, color: string) => void

const BUTTERCREAM = ['#cdb8a6', '#cdb8a6', '#c2a08e', '#b98372', '#93a08a', '#b58f97', '#8d7288']
const CRUMB = ['#a9744a', '#8a5a40', '#5d3b37', '#8b8a58']
const JAMS = ['#a8405c', '#5b4a86', '#c98236', '#74502f']
const FINISHES: Finish[] = [
    naked,
    naked,
    naked,
    naked,
    naked,
    combed,
    combed,
    smooth,
    spatula,
    gilded,
]
const FEATURES: Finish[] = [terrazzoBlock, pressedFlowers, citrus]
const FEATURE_CHANCE = 0.12
const CHIPS = ['#c56a52', '#5d7a6a', '#d9a24a', '#7a4a6a', '#4f6796']
const GLAZES = ['#e58aa6', '#6b4038', '#e8d9c6', '#9b86c4', '#d98a4e']
const SPRINKLES = ['#ffffff', '#ffd166', '#7fdcec', '#ff7a5c']

export function paintCake(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const from = col
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            paintCourse(ctx, from * w, (col + 1) * w, row * h, h, rng)
        }
    paintPlatforms(ctx, map, 'wedding', {
        terrazzo: (c: Ctx, width: number, height: number) => terrazzo(c, width, height, rng),
        doughnuts: (c: Ctx, width: number, height: number) => doughnuts(c, width, height, rng),
        tiramisu: (c: Ctx, width: number, height: number) => tiramisu(c, width, height, rng),
    })
    paintTeams(ctx, map)
    paintGreenery(ctx, map)
    paintBoards(ctx, map)
    paintGlaze(ctx, map, rng)
}

function paintCourse(ctx: Ctx, from: number, end: number, y: number, h: number, rng: Rng) {
    rect(ctx, '#3f2a30', from, y, end - from, h)
    for (let x = from; x < end; ) {
        const width = end - x < 60 ? end - x : 28 + Math.floor(rng() * 28)
        ctx.save()
        ctx.translate(x, y)
        ctx.beginPath()
        ctx.rect(0.4, 0.4, width - 0.8, h - 0.8)
        ctx.clip()
        const finish =
            width >= 28 && rng() < FEATURE_CHANCE ? pick(FEATURES, rng) : pick(FINISHES, rng)
        finish(ctx, width, h, rng, shade(pick(BUTTERCREAM, rng), rng() * 0.08 - 0.04))
        rect(ctx, '#ffffff30', 0, 0.4, width, 0.8)
        rect(ctx, '#2a182838', 0, h - 2, width, 1.6)
        ctx.restore()
        x += width
    }
    rect(ctx, '#2a1c3824', from, y, end - from, h)
}

function smooth(ctx: Ctx, w: number, h: number, _rng: Rng, color: string) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(color, 0.14)],
        [0.4, color],
        [1, shade(color, -0.24)],
    ])
    ctx.fillRect(0, 0, w, h)
}

function combed(ctx: Ctx, w: number, h: number, rng: Rng, color: string) {
    smooth(ctx, w, h, rng, color)
    for (let y = 3; y < h - 1; y += 2.6) {
        rect(ctx, shade(color, -0.2), 0, y, w, 0.8)
        rect(ctx, shade(color, 0.2), 0, y + 0.8, w, 0.6)
    }
}

function spatula(ctx: Ctx, w: number, h: number, rng: Rng, color: string) {
    smooth(ctx, w, h, rng, color)
    for (let x = -4; x < w; x += 9) {
        const y = 4 + rng() * (h - 8)
        stroke(ctx, `M${x} ${y + 3}Q${x + 5} ${y - 4} ${x + 12} ${y}`, shade(color, 0.22), 2.4)
        stroke(
            ctx,
            `M${x + 1} ${y + 5}Q${x + 6} ${y - 1} ${x + 12} ${y + 2}`,
            shade(color, -0.18),
            0.8,
        )
    }
}

function naked(ctx: Ctx, w: number, h: number, rng: Rng, color: string) {
    const crumb = pick(CRUMB, rng)
    smooth(ctx, w, h, rng, crumb)
    for (let i = 0; i < w * 0.7; i++)
        disc(ctx, rng() < 0.6 ? '#2a14142e' : '#ffe9cc30', rng() * w, rng() * h, 0.4 + rng() * 0.5)
    const jam = pick(JAMS, rng)
    for (const y of [4.2, 10]) {
        rect(ctx, shade(jam, -0.1), 0, y + 1.5, w, 1)
        rect(ctx, '#dccbb8', 0, y, w, 1.7)
        rect(ctx, '#f2e6d6', 0, y, w, 0.6)
    }
    ctx.save()
    ctx.globalAlpha = 0.3
    for (let x = rng() * 6; x < w; x += 10 + rng() * 10)
        stroke(ctx, `M${x} ${rng() * h}q3 ${rng() * 2 - 1} ${5 + rng() * 7} 0`, color, 2.2)
    ctx.restore()
}

function gilded(ctx: Ctx, w: number, h: number, rng: Rng, color: string) {
    smooth(ctx, w, h, rng, color)
    let vein = `M0 ${4 + rng() * 6}`
    for (let x = 0; x < w; x += 7) vein += `L${x + 7} ${3 + rng() * (h - 6)}`
    stroke(ctx, vein, '#8a5f2c', 1.5)
    stroke(ctx, vein, '#d8a957', 0.9)
}

function terrazzoBlock(ctx: Ctx, w: number, h: number, rng: Rng) {
    smooth(ctx, w, h, rng, '#cfc0b4')
    chips(ctx, w, h, rng)
}

function pressedFlowers(ctx: Ctx, w: number, h: number, rng: Rng) {
    smooth(ctx, w, h, rng, '#d3c1b3')
    for (let x = 7, i = 0; x < w - 5; x += 10 + rng() * 3, i++) {
        const y = h / 2 + (i % 2 ? 2 : -2)
        stroke(ctx, `M${x} ${y}q2 ${i % 2 ? -5 : 5} 5 ${i % 2 ? -6 : 6}`, '#5f7a5c', 0.8)
        const color = ['#c25c78', '#d28a3c', '#6f5aa0'][i % 3]!
        for (let k = 0; k < 5; k++)
            disc(ctx, color, x + Math.cos(k * 1.257) * 1.9, y + Math.sin(k * 1.257) * 1.9, 1.25)
        disc(ctx, '#f0d48c', x, y, 0.9)
    }
}

function citrus(ctx: Ctx, w: number, h: number, rng: Rng) {
    smooth(ctx, w, h, rng, '#d0bfae')
    const count = Math.floor(w / 13)
    for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * (w / count)
        disc(ctx, '#b8622f', x, h / 2, 5)
        disc(ctx, '#ecd0a2', x, h / 2, 4.2)
        disc(ctx, '#d98a3f', x, h / 2, 3.6)
        for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 4
            const [dx, dy] = [Math.cos(a) * 3.5, Math.sin(a) * 3.5]
            stroke(ctx, `M${x - dx} ${h / 2 - dy}L${x + dx} ${h / 2 + dy}`, '#ecd0a2', 0.6)
        }
    }
}

function terrazzo(ctx: Ctx, w: number, h: number, rng: Rng) {
    smooth(ctx, w, h, rng, '#ddd0c4')
    chips(ctx, w, h, rng)
}

function chips(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < w * 0.34; i++) {
        const [x, y, s] = [rng() * w, 2 + rng() * (h - 4), 0.9 + rng() * 1.3]
        const lean = (rng() - 0.5) * s
        fill(
            ctx,
            pick(CHIPS, rng) + 'c0',
            `M${x - s} ${y + lean}L${x + lean} ${y - s}L${x + s} ${y - lean * 0.6}L${x + s * 0.3} ${y + s * 0.8}Z`,
        )
    }
}

function doughnuts(ctx: Ctx, w: number, h: number, rng: Rng) {
    rect(ctx, '#33232d', 0.4, 0.6, w - 0.8, h - 1)
    const count = Math.round(w / 16)
    const step = w / count
    for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * step
        const y = h / 2 + 0.6
        const glaze = GLAZES[i % GLAZES.length]!
        disc(ctx, '#8a5530', x, y, 6.9)
        disc(ctx, '#c98a4e', x, y - 0.3, 6.4)
        disc(ctx, shade(glaze, -0.1), x, y - 0.3, 5.5)
        stroke(
            ctx,
            `M${x - 3.9} ${y - 1.6}Q${x - 2.6} ${y - 4.4} ${x + 1} ${y - 4.5}`,
            shade(glaze, 0.5),
            1,
        )
        for (let k = 0; k < 7; k++) {
            const a = k * 0.9 + rng()
            const [sx, sy] = [x + Math.cos(a) * 3.8, y + Math.sin(a) * 3.8]
            stroke(
                ctx,
                `M${sx} ${sy}l${Math.cos(a * 3)} ${Math.sin(a * 3)}`,
                pick(SPRINKLES, rng),
                0.7,
            )
        }
        disc(ctx, '#8a5530', x, y, 2.3)
        disc(ctx, '#241822', x, y, 1.6)
    }
}

function tiramisu(ctx: Ctx, w: number, h: number, rng: Rng) {
    rect(ctx, '#3e2723', 0.4, 0.6, w - 0.8, h - 1)
    rect(ctx, '#d9c3a8', 0, 4.4, w, 3)
    rect(ctx, '#8a5c3e', 0, 7.4, w, 2.4)
    rect(ctx, '#d9c3a8', 0, 9.8, w, 2.6)
    rect(ctx, '#f0dfc8', 0, 4.4, w, 0.7)
    rect(ctx, '#70462f', 0, 12.4, w, h - 13)
    for (let x = 5; x < w; x += 10.667) rect(ctx, '#5a3728', x, 7.4, 1.2, 2.4)
    for (let i = 0; i < w * 0.7; i++)
        disc(ctx, '#2c1917a0', rng() * w, 3.6 + rng() * 2.4, 0.3 + rng() * 0.4)
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        rect(ctx, team === 'red' ? '#d5404e' : '#3a72e0', col * w, row * h + 3, w, h - 5)
        rect(ctx, team === 'red' ? '#ff9c9c' : '#93c2ff', col * w, row * h + 3, w, 2)
    })
}

function paintGreenery(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate(side === 1 ? from * w + 1 : (to + 1) * w - 1, (row + 1) * h)
            ctx.scale(side, 1)
            for (const [x, drop] of [
                [3, 17],
                [8, 11],
                [13, 14],
                [18, 6],
            ] as const) {
                stroke(ctx, `M${x} 0q1.4 ${drop / 2} -.4 ${drop}`, '#4f6152', 0.9)
                for (let y = 2; y < drop; y += 3)
                    for (const lean of [-1, 1])
                        fill(
                            ctx,
                            y % 2 ? '#7d9478' : '#657d68',
                            `M${x + 0.4} ${y}q${lean * 1.4} -1.6 ${lean * 3} 0.6q${lean * -1.4} 1.4 ${lean * -3} -.6Z`,
                        )
            }
            for (const [x, y, color] of [
                [4, 1.8, '#c4557e'],
                [8, 3.4, '#dd7ea0'],
                [12, 1.6, '#c4557e'],
            ] as const) {
                disc(ctx, '#5b2740', x, y + 0.4, 2.2)
                disc(ctx, color, x, y, 1.8)
                disc(ctx, '#ffe2b0', x, y, 0.6)
            }
            ctx.restore()
        }
}

function paintBoards(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (row === 0) continue
        const y = (row + 1) * h
        const [left, reach] = [from * w, (to + 1 - from) * w]
        rect(ctx, '#7c5a30', left, y - 2, reach, 2)
        rect(ctx, '#d2a55c', left, y - 2, reach, 1)
    }
}

function paintGlaze(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const y = row * h
        const [left, right] = [from * w, (to + 1) * w]
        const drips: [number, number, number][] = []
        for (let x = left + 3 + rng() * 5; x < right - 5; x += 6 + rng() * 11)
            drips.push([x, 1.3 + rng() * 0.5, 2 + rng() ** 2 * 6])
        const coat = (grow: number) =>
            `M${left} ${y}V${y + 2.6 + grow}` +
            drips
                .map(([x, r, long]) => {
                    const foot = y + 2.6 + long + grow
                    return `H${x - r - 1}q1 0 1 1V${foot}a${r} ${r} 0 0 0 ${r * 2} 0V${y + 3.6 + grow}q0 -1 1 -1`
                })
                .join('') +
            `H${right}V${y}Z`
        fill(ctx, '#2f1b2858', coat(1.4))
        fill(ctx, '#cbb5b1', coat(0.5))
        fill(ctx, '#f6ece4', coat(-0.3))
        rect(ctx, '#ffffff', left, y, right - left, 1)
        for (const [x, r, long] of drips)
            if (long > 4) rect(ctx, '#ffffff', x - r * 0.4, y + 3, 0.6, long - 2)
        for (let x = left + 12 + rng() * 40; x < right - 8; x += 44 + rng() * 60)
            topping(ctx, x, y + 2.4, rng)
    }
}

function topping(ctx: Ctx, x: number, y: number, rng: Rng) {
    const kind = rng()
    if (kind < 0.34) {
        fill(
            ctx,
            '#4b2c4c',
            `M${x} ${y - 2}Q${x + 3.4} ${y} ${x + 2.4} ${y + 2.4}Q${x} ${y + 4} ${x - 2.4} ${y + 2.4}Q${x - 3.4} ${y} ${x} ${y - 2}Z`,
        )
        disc(ctx, '#d98a8a', x, y + 1.4, 1.7)
        disc(ctx, '#a83e58', x, y + 1.4, 1)
        return
    }
    if (kind < 0.67) {
        for (const [dx, dy] of [
            [-1.9, 0.4],
            [1.7, 0.2],
            [0, 1.8],
        ] as const) {
            disc(ctx, '#3b4778', x + dx, y + dy, 1.5)
            disc(ctx, '#8b9ad0', x + dx - 0.4, y + dy - 0.5, 0.5)
        }
        return
    }
    fill(ctx, '#b88235', `M${x - 2.6} ${y}l2 -1.4l2.6 .6l1 2l-2 1.8l-3 -.4Z`)
    fill(ctx, '#f0cd84', `M${x - 1.6} ${y}l1.4 -.8l1.6 .6l-1 1.6Z`)
}

function pick<T>(list: T[], rng: Rng) {
    return list[Math.floor(rng() * list.length)]!
}
