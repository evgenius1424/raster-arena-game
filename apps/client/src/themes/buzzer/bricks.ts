import type { Rng } from '../../core/random'
import { disc, fill, rect, rgba, shade, vGradient } from '../canvas'
import { forEachSolid, surfaces } from '../grid'
import type { MapGrid } from '../types'
import { line, type Ctx } from './draw'
import { NICHES } from './niches'

const RED = ['#c6674a', '#c86048', '#bd5847', '#cc6c4a', '#b95a47', '#c6604b']
const BLUE = ['#527bb7', '#5884bd', '#517bb1', '#638ac0', '#5077ad', '#557fbb']
const MORTAR = '#29314a'
const EDGE = '#050811'
const CAP = '#efd5a0'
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
    for (const { from, to, row } of surfaces(map).ceilings) {
        const y = (row + 1) * h
        const bounce = Math.max(0, (row + 1) / map.rows - 0.45)
        if (!bounce) continue
        ctx.fillStyle = vGradient(ctx, y - 6, y, [
            [0, '#ffc98500'],
            [1, rgba('#ffc985', bounce * 0.55)],
        ])
        ctx.fillRect(from * w, y - 6, (to - from + 1) * w, 6)
    }
    paintNiches(ctx, map, rng)
    paintBrackets(ctx, map)
    paintCaps(ctx, map, rng)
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
        const tone = shade(tones[Math.floor(rng() * tones.length)]!, rng() * 0.08 - 0.005)
        ctx.save()
        ctx.translate(x, y)
        paintBrick(ctx, width, h, tone, rng)
        ctx.restore()
        x += width
    }
}

function paintBrick(ctx: Ctx, w: number, h: number, tone: string, rng: Rng) {
    const cut = 0.7 + rng() * 0.9
    fill(ctx, shade(tone, -0.32), `M.4 1.200H${w - 0.4}V${h - 0.2}H.4Z`)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.2)],
        [0.3, tone],
        [1, shade(tone, -0.13)],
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
    if (rng() < 0.13) {
        const at = w * (0.3 + rng() * 0.4)
        line(ctx, '#fff3d56b', `M${at} 1.3l3 -.1m-2.2 1.1l1.6 -.2`, 0.5)
    }
    if (rng() < 0.045) {
        const channel = `M3 1Q7 4 3 ${h - 1}M${w - 3} 1q-4 3 0 ${h - 2}M1 4H${w - 1}`
        line(ctx, '#261d335e', channel, 0.9)
        ctx.translate(0, 0.5)
        line(ctx, '#fff2d638', channel, 0.45)
    }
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
