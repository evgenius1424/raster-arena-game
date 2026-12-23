import type { Rng } from '../../core/random'
import { disc, fill, rect, shade, vGradient } from '../canvas'
import { forEachSolid, surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { MapGrid } from '../types'
import { ballSeams, line, type Ctx } from './draw'
import { NICHES } from './niches'
import { B } from './palette'

const RED = ['#7e3536', '#873b38', '#75303a', '#8d4339', '#6d2c33', '#803a3e']
const BLUE = ['#31507f', '#38588b', '#2b4673', '#3f6093', '#294069', '#345280']
const MORTAR = '#10162a'
const NICHE_CHANCE = 0.6

export function paintBricks(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const isBlue = patches(rng)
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
    paintPlatforms(ctx, map, 'buzzer', { maple, truss, marquee })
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
    for (let x = from; x < end; ) {
        const width = end - x < 25 ? end - x : 14 + Math.floor(rng() * 7)
        const tones = isBlue(x, y) ? BLUE : RED
        const tone = shade(tones[Math.floor(rng() * tones.length)]!, rng() * 0.12 - 0.07)
        ctx.save()
        ctx.translate(x, y)
        paintBrick(ctx, width, h, tone, rng)
        ctx.restore()
        x += width
    }
}

function paintBrick(ctx: Ctx, w: number, h: number, tone: string, rng: Rng) {
    const cut = 0.7 + rng() * 0.9
    fill(ctx, shade(tone, -0.5), `M.4 1.200H${w - 0.4}V${h - 0.2}H.4Z`)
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
        rect(ctx, '#241712', x, y, width, 5.2)
        for (let at = x; at < x + width; ) {
            const next = Math.min(x + width, at + 20 + rng() * 16)
            const long = x + width - next < 9 ? x + width - at : next - at
            const tone = shade('#c98f50', rng() * 0.16 - 0.1)
            rect(ctx, tone, at + 0.3, y, long - 0.6, 4.2)
            rect(ctx, B.mapleHi, at + 0.3, y, long - 0.6, 0.9)
            rect(ctx, shade(tone, -0.3), at + 0.3, y + 3.3, long - 0.6, 0.9)
            line(
                ctx,
                '#7a4c2c88',
                `M${at + 3} ${y + 2}h${long * 0.35}M${at + long * 0.5} ${y + 2.7}h${long * 0.3}`,
                0.4,
            )
            for (const nail of [at + 1.8, at + long - 1.8])
                disc(ctx, '#5b371f', nail, y + 2.2, 0.45)
            at += long
        }
    }
}

function maple(ctx: Ctx, w: number, h: number) {
    boards(ctx, 0.6, 1.6, w - 1.2, h - 2.2)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0.6, 1.6, w - 1.2, h - 2.2)
    ctx.clip()
    for (let x = 16; x < w; x += 64) line(ctx, '#f3dfbf', `M${x - 11} ${h}a11 9.6 0 0 1 22 0`, 1.3)
    for (let x = 48; x < w; x += 64) {
        disc(ctx, '#c4642c', x, h / 2 + 0.8, 4.4)
        line(ctx, B.seam, ballSeams(x, h / 2 + 0.8, 4.2), 0.7)
    }
    ctx.restore()
}

function truss(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#131b33', 0.6, 1.6, w - 1.2, h - 2.2)
    let web = ''
    for (let x = 3; x < w - 8; x += 9.6)
        web += `M${x} ${h - 3.4}L${x + 4.8} 5L${x + 9.6} ${h - 3.4}`
    line(ctx, '#3b486b', web, 2.4)
    line(ctx, '#8696ba', web, 1.2)
    for (const y of [3, h - 4.2]) {
        rect(ctx, '#56648a', 0.8, y, w - 1.6, 2.6)
        rect(ctx, '#b4c1de', 0.8, y, w - 1.6, 0.8)
    }
    for (let x = 16; x < w; x += 32) {
        disc(ctx, '#e8d6a8', x - 8.2, h - 2.9, 1)
        disc(ctx, '#e8d6a8', x + 11, h - 2.9, 1)
    }
}

function marquee(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#2a3659', 0.6, 1.6, w - 1.2, h - 2.2)
    rect(ctx, '#0a0f1f', 2, 4.4, w - 4, h - 6.8)
    for (let x = 4; x < w - 3; x += 2)
        for (let y = 5.6; y < h - 3; y += 2) rect(ctx, '#223059', x, y, 0.7, 0.7)
    for (let x = 9; x < w - 6; x += 16) {
        disc(ctx, '#d86f2e', x, h / 2 + 1, 2.9)
        line(ctx, '#3a170c', ballSeams(x, h / 2 + 1, 2.8), 0.55)
        if (x + 11 < w - 4)
            line(
                ctx,
                '#e9a35c',
                `M${x + 6} ${h / 2 - 1}l2 2l-2 2M${x + 9} ${h / 2 - 1}l2 2l-2 2`,
                1,
            )
    }
}

function boards(ctx: Ctx, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, y, y + h, [
        [0, '#b97f49'],
        [0.5, '#a56d3d'],
        [1, '#7a4c2c'],
    ])
    ctx.fillRect(x, y, w, h)
    const rows = 3
    for (let i = 0; i < rows; i++) {
        const top = y + (h / rows) * i
        if (i) rect(ctx, '#5d381f90', x, top, w, 0.5)
        for (let at = x + 6 + ((i * 11) % 17); at < x + w - 2; at += 19)
            rect(ctx, '#5d381f90', at, top, 0.5, h / rows)
        line(
            ctx,
            '#ffd9a02a',
            `M${x + 2} ${top + 1.6}h${w * 0.4}M${x + w * 0.55} ${top + 2.6}h${w * 0.35}`,
            0.5,
        )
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
