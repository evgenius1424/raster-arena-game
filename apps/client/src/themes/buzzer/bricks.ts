import type { Rng } from '../../core/random'
import { disc, fill, rect, shade, vGradient } from '../canvas'
import { forEachSolid, surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { MapGrid } from '../types'
import { ballSeams, line, type Ctx } from './draw'
import { B } from './palette'

type Detail = (ctx: Ctx, w: number, h: number) => void

const PADDING = ['#3f4b6e', '#394566', '#475377', '#36405f', '#424a68', '#5e3a4a']
const DETAILS: Detail[] = [stitchedStar, locker, courtArc, stripes, locker, ballBadge, courtArc]
const DETAIL_CHANCE = 0.34

export function paintBricks(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const from = col
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            paintCourse(ctx, from * w, (col + 1) * w, row * h, h, rng)
        }
    shadeMass(ctx, map)
    paintPlatforms(ctx, map, 'buzzer', { maple, truss, marquee })
    paintTeams(ctx, map)
    paintBrackets(ctx, map)
    paintBoards(ctx, map)
}

function paintCourse(ctx: Ctx, from: number, end: number, y: number, h: number, rng: Rng) {
    rect(ctx, '#0d1428', from, y, end - from, h)
    for (let x = from; x < end; ) {
        const width = end - x < 50 ? end - x : 22 + Math.floor(rng() * 22)
        ctx.save()
        ctx.translate(x, y)
        paintPad(ctx, width, h, rng)
        if (width >= 24 && rng() < DETAIL_CHANCE)
            DETAILS[Math.floor(rng() * DETAILS.length)]!(ctx, width, h)
        ctx.restore()
        x += width
    }
}

function paintPad(ctx: Ctx, w: number, h: number, rng: Rng) {
    const tone = shade(PADDING[Math.floor(rng() * PADDING.length)]!, rng() * 0.1 - 0.06)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.24)],
        [0.22, shade(tone, 0.04)],
        [0.7, shade(tone, -0.12)],
        [1, shade(tone, -0.42)],
    ])
    ctx.beginPath()
    ctx.roundRect(0.5, 0.5, w - 1, h - 1, 2)
    ctx.fill()
    line(ctx, '#c9d8ff4a', `M2.6 1.4H${w - 2.6}`, 0.7)
    ctx.save()
    ctx.setLineDash([1.8, 1.5])
    ctx.lineCap = 'butt'
    line(ctx, '#a9bdf046', `M2.8 3.4H${w - 2.8}V${h - 3.2}H2.8Z`, 0.5)
    ctx.restore()
    line(
        ctx,
        '#0e163044',
        `M${w * (0.2 + rng() * 0.3)} ${h - 4}q3 -2.6 7 -2.4M${w * (0.5 + rng() * 0.3)} 5q2 2 5 1.8`,
        0.6,
    )
}

function stitchedStar(ctx: Ctx, w: number, h: number) {
    let path = ''
    for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2
        const r = i % 2 ? 1.9 : 4.6
        path += `${i ? 'L' : 'M'}${w / 2 + Math.cos(a) * r} ${h / 2 + 0.4 + Math.sin(a) * r}`
    }
    fill(ctx, '#c98d4c', `${path}Z`)
    line(ctx, '#ffd9a0a0', `${path}Z`, 0.5)
}

function locker(ctx: Ctx, w: number, h: number) {
    const count = Math.max(2, Math.floor(w / 13))
    const wide = (w - 2) / count
    for (let i = 0; i < count; i++) {
        const x = 1 + i * wide
        ctx.fillStyle = vGradient(ctx, 0, h, [
            [0, '#4d5c86'],
            [1, '#2c3858'],
        ])
        ctx.fillRect(x + 0.4, 1, wide - 0.8, h - 2)
        line(
            ctx,
            '#18223f',
            `M${x + 3} 4.6h${wide - 6}M${x + 3} 6.6h${wide - 6}M${x + 3} 8.6h${wide - 6}`,
            0.8,
        )
        rect(ctx, '#8ea3d6', x + 0.8, 1.4, wide - 1.6, 0.6)
        disc(ctx, '#d79a55', x + wide - 3, 11.4, 0.9)
    }
}

function courtArc(ctx: Ctx, w: number, h: number) {
    boards(ctx, 1, 1, w - 2, h - 2)
    ctx.save()
    ctx.beginPath()
    ctx.rect(1, 1, w - 2, h - 2)
    ctx.clip()
    line(ctx, '#f3dfbf', `M${w / 2 - 9} ${h}a9 9.6 0 0 1 18 0M1 ${h - 2.4}H${w - 1}`, 1.2)
    ctx.restore()
}

function stripes(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#c98d4c', 0.8, 5, w - 1.6, 1.8)
    rect(ctx, '#d9d2c4', 0.8, 7.6, w - 1.6, 1)
    rect(ctx, '#c98d4c', 0.8, 9.4, w - 1.6, 1.8)
    rect(ctx, '#0d142840', 0.8, h - 4.6, w - 1.6, 0.6)
}

function ballBadge(ctx: Ctx, w: number, h: number) {
    const x = w / 2,
        y = h / 2 + 0.2
    disc(ctx, '#1b2544', x, y, 5.6)
    disc(ctx, '#c4642c', x, y, 4.6)
    line(ctx, B.seam, ballSeams(x, y, 4.4), 0.7)
    line(ctx, '#ffc08a90', `M${x - 3.2} ${y - 1.6}Q${x - 2} ${y - 3.6} ${x} ${y - 3.8}`, 0.8)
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

function shadeMass(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h, cols, rows } = map
    forEachSolid(map, (col, row) => {
        for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++)
            for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++)
                if (!map.solid(c, r)) return
        rect(ctx, '#0a10223a', col * w, row * h, w, h)
    })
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

function paintBoards(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const x = from * w,
            y = row * h,
            width = (to - from + 1) * w
        rect(ctx, '#2c1a14', x, y, width, 4.4)
        rect(ctx, '#d39a58', x, y, width, 3.5)
        rect(ctx, B.mapleHi, x, y, width, 1)
        rect(ctx, '#a06a3a', x, y + 2.8, width, 0.7)
        for (let at = x + 10.6, i = 0; at < x + width - 1; at += 10.6, i++)
            rect(ctx, i % 3 ? '#8a562e90' : '#6d4022', at, y + 0.8, 0.6, 2.8)
    }
}
