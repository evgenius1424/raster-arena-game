import type { Rng } from '../../core/random'
import { disc, fill, hGradient, rect, rgba, shade, vGradient } from '../canvas'
import { forEachSolid, surfaces } from '../grid'
import type { MapGrid } from '../types'
import { line, type Ctx } from './draw'
import { NICHES } from './niches'

const RED = ['#a8443f', '#b34d42', '#9d3d41', '#ba5744', '#943a3d', '#ab484a']
const BLUE = ['#4369a5', '#4c75b1', '#3b609a', '#547fbc', '#395b91', '#476ea8']
const MORTAR = '#273047'
const EDGE = '#050811'
const CAP = '#efd5a0'
const NIGHT = '#0a1020'
const RIM = 1.5
const NICHE_CHANCE = 0.6

export function paintBricks(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const isBlue = patches(rng)
    forEachSolid(map, (col, row) =>
        rect(ctx, EDGE, col * w - RIM, row * h - RIM, w + RIM * 2, h + RIM * 2),
    )
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const from = col
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            for (const half of [0, 1])
                paintCourse(
                    ctx,
                    from * w,
                    (col + 1) * w,
                    row * h + (half * h) / 2,
                    h / 2,
                    isBlue,
                    rng,
                )
        }
    paintNiches(ctx, map, rng)
    paintBrackets(ctx, map)
    paintCaps(ctx, map, rng)
}

export function fadeBorder(ctx: Ctx, map: MapGrid) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const veil: [number, string][] = [
        [0, NIGHT],
        [0.3, rgba(NIGHT, 0.86)],
        [1, rgba(NIGHT, 0)],
    ]
    for (const flip of [0, 1]) {
        ctx.save()
        ctx.translate(flip * w, 0)
        ctx.scale(flip ? -1 : 1, 1)
        ctx.fillStyle = hGradient(ctx, 0, map.tileW * 0.62, veil)
        ctx.fillRect(0, 0, map.tileW, h)
        ctx.restore()
        ctx.save()
        ctx.translate(0, flip * h)
        ctx.scale(1, flip ? -1 : 1)
        ctx.fillStyle = vGradient(ctx, 0, map.tileH * 0.54, veil)
        ctx.fillRect(0, 0, w, map.tileH)
        ctx.restore()
    }
}

function patches(rng: Rng) {
    const phase = rng() * 9
    return (x: number, y: number) =>
        Math.sin(x * 0.017 + phase) + Math.sin(y * 0.031 + phase * 2) + Math.sin((x + y) * 0.011) >
        0.15 + (rng() - 0.5) * 1.1
}

function paintCourse(
    ctx: Ctx,
    from: number,
    end: number,
    y: number,
    h: number,
    isBlue: (x: number, y: number) => boolean,
    rng: Rng,
) {
    rect(ctx, MORTAR, from, y, end - from, h)
    for (let x = from; x < end;) {
        const width = end - x < 25 ? end - x : 14 + Math.floor(rng() * 7)
        const tones = isBlue(x, y) ? BLUE : RED
        const tone = shade(tones[Math.floor(rng() * tones.length)]!, rng() * 0.1 + 0.01)
        ctx.save()
        ctx.translate(x, y)
        paintBrick(ctx, width, h, tone, rng)
        ctx.restore()
        x += width
    }
}

function paintBrick(ctx: Ctx, w: number, h: number, tone: string, rng: Rng) {
    const cut = 0.7 + rng() * 0.9
    fill(ctx, shade(tone, -0.36), `M.4 1.200H${w - 0.4}V${h - 0.2}H.4Z`)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.2)],
        [0.3, tone],
        [1, shade(tone, -0.2)],
    ])
    ctx.fill(
        new Path2D(
            `M.5 ${cut}L${cut + 0.3} .5H${w - 1.2}L${w - 0.5} 1.300V${h - 1.6}L${w - cut - 0.4} ${h - 0.9}H1.200L.5 ${h - 1.6}Z`,
        ),
    )
    line(ctx, `${shade(tone, 0.45)}90`, `M.9 ${h - 2.4}V1.300L1.500 .9H${w - 1.8}`, 0.55)
    for (let i = 0; i < w * 0.45; i++)
        rect(
            ctx,
            rng() < 0.45 ? '#ffdcb822' : '#0c102033',
            1 + rng() * (w - 3),
            1 + rng() * (h - 3),
            0.3 + rng() * 1.3,
            0.3 + rng() * 0.5,
        )
    if (rng() < 0.13)
        line(
            ctx,
            '#0c102088',
            `M${w * (0.3 + rng() * 0.4)} .7l-1.400 1.900 1.200 1 -1.500 2.200`,
            0.5,
        )
    if (cut > 1.53) line(ctx, '#ffdfb69c', `M1 ${cut}L${cut + 0.5} 1h2`, 0.7)
    if (rng() < 0.09)
        fill(ctx, MORTAR, `M${w - 0.4} ${h - 0.8}h-3.200q.6 -1.600 1.700 -1.500q.3 -1 1.500 -1Z`)
}

function paintNiches(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    let next = Math.floor(rng() * NICHES.length)
    let last = -9
    for (const { row, from, to } of surfaces(map).floors) {
        if (row + 2 >= rows) continue
        for (let col = Math.max(1, from); col <= Math.min(cols - 2, to); col++) {
            const inside =
                map.solid(col, row + 1) &&
                map.team(col, row) === 'neutral' &&
                map.team(col, row + 1) === 'neutral'
            const spot = row * cols + col
            if (!inside || spot - last < 2 || rng() > NICHE_CHANCE) continue
            last = spot
            ctx.save()
            ctx.translate((col + 0.5) * w, row * h + 4.5)
            NICHES[next++ % NICHES.length]!(ctx)
            ctx.restore()
        }
    }
}

function paintCaps(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const x = from * w
        const y = row * h
        const width = (to - from + 1) * w
        rect(ctx, EDGE, x, y, width, 5.4)
        for (let at = x; at < x + width;) {
            const next = Math.min(x + width, at + 20 + rng() * 16)
            const long = x + width - next < 9 ? x + width - at : next - at
            const tone = shade(CAP, rng() * -0.1)
            rect(ctx, tone, at + 0.3, y, long - 0.6, 4.2)
            rect(ctx, '#fffaf0', at + 0.3, y, long - 0.6, 0.9)
            rect(ctx, shade(tone, -0.38), at + 0.3, y + 3.3, long - 0.6, 0.9)
            line(
                ctx,
                '#9a744488',
                `M${at + 3} ${y + 2}h${long * 0.35}M${at + long * 0.5} ${y + 2.7}h${long * 0.3}`,
                0.4,
            )
            for (const nail of [at + 1.8, at + long - 1.8])
                disc(ctx, '#7a5a36', nail, y + 2.2, 0.45)
            at += long
        }
    }
}

export function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        rect(ctx, team === 'red' ? '#d5404e' : '#3a72e0', col * w, row * h + 3, w, h - 5)
        rect(ctx, team === 'red' ? '#ff9c9c' : '#93c2ff', col * w, row * h + 3, w, 2)
    })
}

function paintBrackets(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate(side === 1 ? from * w + 2 : (to + 1) * w - 2, (row + 1) * h)
            ctx.scale(side, 1)
            line(ctx, '#2a3558', 'M1.6 0V13L16 .6M1.6 7L8.6 6.6', 3)
            line(ctx, '#7484aa', 'M1.6 0V13L16 .6M1.6 7L8.6 6.6', 1.3)
            disc(ctx, '#c3cee6', 1.6, 12.4, 1.2)
            ctx.restore()
        }
}
