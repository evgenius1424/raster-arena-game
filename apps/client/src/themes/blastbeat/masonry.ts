import type { Rng } from '../../core/random'
import { disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { MapGrid } from '../types'
import { circle, line, type Ctx } from './draw'
import { briar, chain, heart, leaf, rose } from './flora'
import { M } from './palette'

export interface Stonework {
    material: 'blastbeat'
    tones: string[]
    mortar: string
    deep: string
    caps(ctx: Ctx, x0: number, x1: number, y: number, rng: Rng): void
}

const PANELS = [cabinet, tracery, roseCabinet, guitarNiche, cabinet, candles]
const CARVINGS = [
    'M-7 3V-1Q-7 -4 -4.500 -4Q-2 -4 -2 -1V3M2 3V-1Q2 -4 4.500 -4Q7 -4 7 -1V3M-8 3.600H8',
    'M0 -4.600Q4 -4 4 0Q4 4 0 4.600Q-4 4 -4 0Q-4 -4 0 -4.600ZM-8 0H-4M4 0H8',
    'M-4 -4.400H4L-4 4.400H4ZM-7.600 -4.400V4.400M7.600 -4.400V4.400',
    'M-3 3.600V-4L4 -5.400V2.400M-3 3.600a1.700 1.300 0 1 1 -.1 -.6M4 2.400a1.700 1.300 0 1 1 -.1 -.6',
]

export function paintMasonry(ctx: Ctx, map: MapGrid, rng: Rng, work: Stonework) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const start = col * w
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            const end = (col + 1) * w
            rect(ctx, work.mortar, start, row * h, end - start, h)
            for (let x = start; x < end; ) {
                const left = end - x
                const width = left < 40 ? left : Math.floor(17 + rng() * 21)
                block(ctx, x, row * h, width, h, work, rng)
                x += width
            }
        }
    shadeMass(ctx, map, work.deep)
    paintGarden(ctx, map, rng)
    paintPanels(ctx, map, rng)
    paintPlatforms(ctx, map, work.material, { case: truss, heads: ampHeads, drumskin })
    paintBrackets(ctx, map)
    paintTeams(ctx, map)
    for (const { row, from, to } of surfaces(map).floors)
        work.caps(ctx, from * w, (to + 1) * w, row * h, rng)
}

export function fadeBorder(ctx: Ctx, map: MapGrid, deep: string) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const veil: [number, string][] = [
        [0, deep],
        [0.3, rgba(deep, 0.86)],
        [1, rgba(deep, 0.12)],
    ]
    for (const flip of [0, 1]) {
        ctx.save()
        ctx.translate(flip * w, 0)
        ctx.scale(flip ? -1 : 1, 1)
        ctx.fillStyle = hGradient(ctx, 0, map.tileW, veil)
        ctx.fillRect(0, 0, map.tileW, h)
        ctx.restore()
        ctx.save()
        ctx.translate(0, flip * h)
        ctx.scale(1, flip ? -1 : 1)
        ctx.fillStyle = vGradient(ctx, 0, map.tileH, veil)
        ctx.fillRect(0, 0, w, map.tileH)
        ctx.restore()
    }
}

export function stageCaps(ctx: Ctx, x0: number, x1: number, y: number, rng: Rng) {
    rect(ctx, '#17111a', x0, y, x1 - x0, 4.6)
    rect(ctx, '#6d6672', x0, y, x1 - x0, 3.4)
    rect(ctx, '#e4dfe4', x0, y, x1 - x0, 1)
    for (let x = x0 + 3; x < x1 - 2; x += 5) rect(ctx, '#3a343f', x, y + 1.7, 2.6, 0.7)
    for (let x = x0 + 14 + rng() * 50; x < x1 - 10; x += 110 + rng() * 120)
        rng() < 0.5 ? plectrum(ctx, x, y) : cable(ctx, x, y)
}

function plectrum(ctx: Ctx, x: number, y: number) {
    fill(
        ctx,
        '#b4303e',
        `M${x} ${y - 2}q2.400 -.8 4.200 0q-.4 1.600 -2.100 2.400q-1.700 -.8 -2.100 -2.400Z`,
    )
}

function cable(ctx: Ctx, x: number, y: number) {
    for (const [color, width] of [
        ['#17111a', 1.7],
        ['#8a3a48', 0.9],
    ] as const)
        line(ctx, color, `M${x - 7} ${y}q3 -3.600 6 -.4t6 0q2 -2 4 -.2`, width)
}

function block(
    ctx: Ctx,
    x: number,
    y: number,
    w: number,
    h: number,
    { tones }: Stonework,
    rng: Rng,
) {
    const tone = shade(tones[Math.floor(rng() * tones.length)]!, rng() * 0.14 - 0.1)
    ctx.save()
    ctx.translate(x, y)
    const r = 1.2 + rng() * 1.4
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.2)],
        [0.24, tone],
        [0.74, shade(tone, -0.12)],
        [1, shade(tone, -0.34)],
    ])
    ctx.fill(
        new Path2D(
            `M${r} .5H${w - r}Q${w - 0.5} .5 ${w - 0.5} ${r}V${h - r}Q${w - 0.5} ${h - 0.5} ${w - r} ${h - 0.5}H${r}Q.5 ${h - 0.5} .5 ${h - r}V${r}Q.5 .5 ${r} .5Z`,
        ),
    )
    line(ctx, '#fff6ea66', `M1.100 ${h - 3}V${r + 0.6}Q1.100 1.200 ${r + 0.6} 1.200H${w - 3}`, 0.6)
    for (let i = 0; i < w * 0.6; i++)
        disc(
            ctx,
            rng() < 0.6 ? '#221a2440' : '#fff6e830',
            2 + rng() * (w - 4),
            2.6 + rng() * (h - 5),
            0.25 + rng() * 0.65,
        )
    if (rng() < 0.2) {
        const cx = w * (0.25 + rng() * 0.5)
        line(ctx, '#231a26aa', `M${cx} .8l-1.600 3.400l1.800 2.600l-2.200 3.200l.8 2.400`, 0.6)
        line(ctx, '#fff6ea30', `M${cx + 0.8} .8l-1.600 3.400l1.800 2.600l-2.200 3.200`, 0.4)
    } else if (w > 19 && rng() < 0.14) {
        ctx.translate(w / 2, h / 2 + 0.5)
        const path = CARVINGS[Math.floor(rng() * CARVINGS.length)]!
        ctx.translate(0, 0.7)
        line(ctx, '#fff6ea70', path, 0.9)
        ctx.translate(0, -0.7)
        line(ctx, '#3b303c', path, 0.9)
    }
    ctx.restore()
}

function shadeMass(ctx: Ctx, map: MapGrid, deep: string) {
    const { tileW: w, tileH: h, cols, rows } = map
    for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
            if (!map.solid(col, row)) continue
            let open = false
            for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++)
                for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++)
                    open ||= !map.solid(c, r)
            if (!open) rect(ctx, rgba(deep, 0.5), col * w, row * h, w, h)
        }
}

function paintPanels(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    let next = Math.floor(rng() * PANELS.length)
    for (const { row, from, to } of surfaces(map).floors) {
        if (row + 2 >= rows) continue
        for (let col = Math.max(1, from); col <= Math.min(cols - 2, to); col++) {
            const plain = [0, 1].every(
                (r) => map.solid(col, row + r) && map.team(col, row + r) === 'neutral',
            )
            if (!plain || rng() > 0.5) continue
            ctx.save()
            ctx.translate((col + 0.5) * w, (row + 1) * h + 1.6)
            PANELS[next++ % PANELS.length]!(ctx)
            ctx.restore()
            col++
        }
    }
}

function cabinet(ctx: Ctx) {
    rect(ctx, '#120c14', -15.5, -13, 31, 27)
    ctx.fillStyle = vGradient(ctx, -12, 14, [
        [0, '#4a4454'],
        [0.2, '#312c39'],
        [1, '#221d28'],
    ])
    ctx.fillRect(-14.7, -12.4, 29.4, 25.8)
    rect(ctx, '#857d92', -14.7, -12.4, 29.4, 0.7)
    rect(ctx, '#d9c79a', -12.4, -10.4, 24.8, 22)
    ctx.fillStyle = radial(ctx, -3, -3, 19, [
        [0, '#6a6274'],
        [1, '#383240'],
    ])
    ctx.fillRect(-11.8, -9.8, 23.6, 20.8)
    for (const x of [-5.9, 5.9])
        for (const y of [-4.5, 5.7]) {
            disc(ctx, '#2c2733', x, y, 4.7)
            line(ctx, '#7d7588', circle(x, y, 4.5), 0.5)
            disc(ctx, '#716a7c', x, y, 1.5)
        }
    ctx.globalAlpha = 0.35
    let weave = ''
    for (let i = -11; i < 12; i += 1.5) weave += `M${i} -9.800V11M-11.800 ${i + 0.6}H11.800`
    line(ctx, '#17121c', weave, 0.3)
    ctx.globalAlpha = 1
    for (const x of [-13.6, 13.6]) for (const y of [-11.4, 12.4]) disc(ctx, '#d6d3de', x, y, 1.3)
}

function arch(ctx: Ctx, glow: string) {
    const path = 'M-9.600 12V-2Q-8.600 -8.600 0 -13Q8.600 -8.600 9.600 -2V12Z'
    ctx.fillStyle = vGradient(ctx, -13, 12, [
        [0, '#1b131d'],
        [1, glow],
    ])
    ctx.fill(new Path2D(path))
    line(ctx, '#2a212b', path, 2.8)
    line(ctx, '#d6cbc4', path, 1)
    line(ctx, '#d6cbc4', 'M-11.400 12.400H11.400', 1.6)
}

function candles(ctx: Ctx) {
    arch(ctx, '#7a3420')
    ctx.fillStyle = radial(ctx, 0, -1, 14, [
        [0, '#ffd08ac0'],
        [0.4, '#f29a4a50'],
        [1, '#f29a4a00'],
    ])
    ctx.fillRect(-9, -12, 18, 23.6)
    for (const [x, top] of [
        [-5.4, 3],
        [0, -1],
        [5, 4.6],
    ] as const) {
        rect(ctx, '#efe2c6', x - 1.7, top, 3.4, 11.6 - top)
        rect(ctx, '#b9a582', x + 0.8, top, 0.9, 11.6 - top)
        fill(
            ctx,
            '#ffb24a',
            `M${x} ${top - 6.4}Q${x + 2} ${top - 2.6} ${x} ${top - 0.6}Q${x - 2} ${top - 2.6} ${x} ${top - 6.4}Z`,
        )
        fill(
            ctx,
            '#fff6d0',
            `M${x} ${top - 4}Q${x + 0.9} ${top - 2} ${x} ${top - 0.8}Q${x - 0.9} ${top - 2} ${x} ${top - 4}Z`,
        )
    }
}

function roseCabinet(ctx: Ctx) {
    cabinet(ctx)
    ctx.fillStyle = '#1b1422cc'
    ctx.fillRect(-11.8, -9.8, 23.6, 20.8)
    let mesh = ''
    for (let i = -20; i < 22; i += 4) mesh += `M${i} -9.800l10.400 20.800M${i} 11l10.400 -20.800`
    ctx.save()
    ctx.beginPath()
    ctx.rect(-11.8, -9.8, 23.6, 20.8)
    ctx.clip()
    line(ctx, '#6a617a', mesh, 0.6)
    ctx.restore()
    disc(ctx, '#1b1422', 0, 0.6, 7.6)
    rose(ctx, 0, 0.6, 6.6)
}

function guitarNiche(ctx: Ctx) {
    arch(ctx, '#3a2440')
    ctx.save()
    ctx.translate(0, 1.5)
    ctx.rotate(0.22)
    line(ctx, '#120c14', 'M0 2V-12.500', 3)
    line(ctx, '#8a7a88', 'M0 2V-12.500', 1.3)
    fill(
        ctx,
        '#120c14',
        'M-1.600 -3Q-6.400 -5 -5 .6Q-7.600 4.400 -5.400 8Q0 11.400 5.400 8Q7.600 4.400 5 .6Q6.400 -5 1.600 -2Z',
    )
    fill(
        ctx,
        '#a82435',
        'M-1.600 -1.800Q-5 -3.400 -3.900 .8Q-6.300 4.400 -4.500 7.200Q0 9.900 4.500 7.200Q6.300 4.400 3.900 .8Q5 -3.400 1.600 -.8Z',
    )
    line(ctx, '#e8e2e8', 'M-2 1H2M-2 4H2M0 7V-12', 0.7)
    ctx.restore()
}

function tracery(ctx: Ctx) {
    arch(ctx, '#8a2a34')
    for (let i = 0; i < 4; i++) {
        ctx.save()
        ctx.translate(0, -4.5)
        ctx.rotate((i * Math.PI) / 2)
        fill(ctx, '#e0605a', heart(0, -1.9, 1.7))
        ctx.restore()
    }
    const bars = `${circle(0, -4.5, 4.7)}M0 .2V12M-9 6Q-8 2.500 -4.500 1.200Q-1 2.500 0 6Q1 2.500 4.500 1.200Q8 2.500 9 6`
    line(ctx, '#2a1a24', bars, 1.8)
    line(ctx, '#a89aa4', bars, 0.7)
}

function truss(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#141020', 0, 1, w, h - 1)
    let web = ''
    for (let x = 2; x < w - 6; x += 10.667)
        web += `M${x} ${h - 2.6}L${x + 5.333} 5L${x + 10.667} ${h - 2.6}`
    line(ctx, '#4a4560', web, 2.2)
    line(ctx, '#8d88a4', web, 1)
    for (const y of [3, h - 3.6]) {
        rect(ctx, '#5c5672', 0.6, y, w - 1.2, 2.6)
        rect(ctx, '#b5b0c8', 0.6, y, w - 1.2, 0.7)
    }
}

function ampHeads(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#120c14', 0, 0, w, h)
    const count = Math.max(1, Math.round(w / 32))
    const s = w / count
    for (let i = 0; i < count; i++) {
        const x = i * s
        ctx.fillStyle = vGradient(ctx, 2, h, [
            [0, '#4c4657'],
            [1, '#26212d'],
        ])
        ctx.fillRect(x + 0.6, 2, s - 1.2, h - 2.6)
        rect(ctx, i % 2 ? '#d9b05a' : '#d8d2c6', x + 2.6, 5, s - 5.2, 5.6)
        rect(ctx, '#ffffff70', x + 2.6, 5, s - 5.2, 0.7)
        for (let k = x + 5.6; k < x + s - 9; k += 3.6) {
            disc(ctx, '#1d1722', k, 7.9, 1.3)
            line(ctx, '#ffffff', `M${k} 7.900l.7 -1`, 0.45)
        }
        disc(ctx, '#ff4a4a', x + s - 5.4, 7.9, 1)
        disc(ctx, '#ffd0c8', x + s - 5.6, 7.6, 0.4)
        line(ctx, '#17121c', `M${x + 3} 12.800H${x + s - 3}`, 0.8)
    }
}

function drumskin(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#120c14', 0, 0, w, h)
    ctx.fillStyle = vGradient(ctx, 2, h, [
        [0, '#8c2f3c'],
        [0.3, '#701f2c'],
        [1, '#38101a'],
    ])
    ctx.fillRect(0.6, 2, w - 1.2, h - 2.6)
    for (const y of [3.4, h - 3.6]) {
        rect(ctx, '#a9aab8', 0.6, y, w - 1.2, 2)
        rect(ctx, '#ffffff', 0.6, y, w - 1.2, 0.6)
    }
    for (let x = 8; x < w; x += 16) {
        rect(ctx, '#17121c', x - 1.7, 4.6, 3.4, h - 7)
        rect(ctx, '#d9dae4', x - 1, 5, 2, h - 7.8)
    }
}

function paintBrackets(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate(side === 1 ? from * w + 3 : (to + 1) * w - 3, (row + 1) * h)
            ctx.scale(side, 1)
            const iron = 'M1 0V15M1 14Q14 12 15 0M4 0Q4.600 6 8 5.400T8 1.600'
            line(ctx, '#17111a', iron, 3)
            line(ctx, '#7f7a8c', iron, 1.3)
            ctx.restore()
        }
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            const team = map.solid(col, row) && map.team(col, row)
            if (team !== 'red' && team !== 'blue') continue
            rect(ctx, team === 'red' ? '#b93a48' : '#3f66b4', col * w, row * h + 2, w, h - 3)
        }
}

function paintGarden(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (row === 0) continue
        const y = (row + 1) * h
        const pick = rng()
        const x = rng() < 0.5 ? from * w + 5 : (to + 1) * w - 5
        if (pick < 0.16) {
            briar(
                ctx,
                [
                    [x, y - 14],
                    [x + 4, y - 4],
                    [x - 2, y + 8],
                    [x + 3, y + 20],
                ],
                0.8,
            )
            leaf(ctx, x, y + 5, 2.5, 0.8)
            rose(ctx, x + 3, y + 21, 5)
        } else if (pick < 0.32) chain(ctx, x, y - 1, 10 + rng() * 14)
    }
    for (const [col, row] of [
        [0, 0.24],
        [cols - 1, 0.1],
        [cols - 1, 0.62],
    ] as const) {
        const x = (col + (col ? 0.25 : 0.75)) * w
        const y = row * rows * h
        const knots: [number, number][] = []
        for (let i = 0; i < 8; i++) knots.push([x + Math.sin(i * 1.5 + row * 9) * 8, y + i * 15])
        briar(ctx, knots, 1)
        for (const i of [1, 3, 4, 6]) leaf(ctx, ...knots[i]!, rng() * 6.3, 1)
        rose(ctx, ...knots[2]!, 6.5)
        rose(ctx, ...knots[5]!, 5)
    }
}
