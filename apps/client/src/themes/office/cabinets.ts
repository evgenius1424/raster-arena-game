import type { Rng } from '../../core/random'
import { disc, fill, rect, shade, stroke, vGradient } from '../canvas'
import { surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { MapGrid } from '../types'

type Ctx = CanvasRenderingContext2D
type Front = (ctx: Ctx, w: number, h: number, rng: Rng) => void

const STEELS = ['#566069', '#4e5a5e', '#5d6560', '#6a675f', '#4c5564', '#5f6a6c']
const SPINES = ['#7d3f42', '#3f5f74', '#5c6b4a', '#8a6b3e', '#4c4a66', '#6d7078']
const SPECIAL: Front[] = [binderShelf, archiveBox, overstuffed, pinned, archiveBox, binderShelf]
const SPECIAL_CHANCE = 0.2

export function cabinets(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const from = col
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            paintCourse(ctx, from * w, (col + 1) * w, row * h, h, rng)
        }
    paintPlatforms(ctx, map, 'office', { keyboard, binders, cubicle, pigeonholes })
    paintBrackets(ctx, map)
    paintCables(ctx, map, rng)
    paintDesktops(ctx, map)
}

function paintCourse(ctx: Ctx, from: number, end: number, y: number, h: number, rng: Rng) {
    rect(ctx, '#1d1f28', from, y, end - from, h)
    for (let x = from; x < end; ) {
        const width = end - x < 52 ? end - x : 26 + Math.floor(rng() * 20)
        ctx.save()
        ctx.translate(x, y)
        const special = width >= 28 && rng() < SPECIAL_CHANCE
        if (special) SPECIAL[Math.floor(rng() * SPECIAL.length)]!(ctx, width, h, rng)
        else drawer(ctx, width, h, rng)
        ctx.restore()
        x += width
    }
}

function drawer(ctx: Ctx, w: number, h: number, rng: Rng) {
    const tone = shade(STEELS[Math.floor(rng() * STEELS.length)]!, rng() * 0.1 - 0.1)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.16)],
        [0.25, tone],
        [1, shade(tone, -0.26)],
    ])
    ctx.beginPath()
    ctx.roundRect(0.5, 0.5, w - 1, h - 1, 1.2)
    ctx.fill()
    rect(ctx, '#ffffff3a', 1.4, 0.9, w - 2.8, 0.6)
    stroke(ctx, `M2.8 ${h - 2.8}V2.8H${w - 2.8}`, '#0000003a', 0.6)
    stroke(ctx, `M${w - 2.8} 2.8V${h - 2.8}H2.8`, '#ffffff20', 0.6)
    const x = w / 2
    rect(ctx, shade(tone, -0.5), x - 5.6, 3.6, 11.2, 4.4)
    rect(ctx, '#aab0b4', x - 5.2, 3.8, 10.4, 3.8)
    rect(ctx, rng() < 0.8 ? '#e6dcc4' : '#e3c98a', x - 4.4, 4.5, 8.8, 2.5)
    rect(ctx, '#6a6660', x - 3.4, 5.4, 3 + rng() * 3.6, 0.6)
    rect(ctx, '#00000050', x - 6, 11.8, 12, 1.4)
    rect(ctx, '#9aa2a6', x - 6, 9.8, 12, 1.9)
    rect(ctx, '#dde2e2', x - 6, 9.8, 12, 0.6)
    if (w > 26) {
        disc(ctx, '#23262e', w - 5, 5.4, 0.9)
        disc(ctx, '#b4babc', w - 5, 5.2, 0.6)
    }
    for (let i = 0; i < 2; i++)
        if (rng() < 0.4) {
            const sx = 4 + rng() * (w - 10),
                sy = 3 + rng() * 9
            stroke(ctx, `M${sx} ${sy}l${1 + rng() * 3} ${rng() - 0.5}`, '#ffffff26', 0.4)
        }
}

function binderShelf(ctx: Ctx, w: number, h: number, rng: Rng) {
    rect(ctx, '#23202a', 0.5, 0.5, w - 1, h - 1)
    let x = 1.6
    while (x < w - 6) {
        const bw = 3.6 + rng() * 2
        const lean = rng() < 0.12 ? 1 : 0
        const c = SPINES[Math.floor(rng() * SPINES.length)]!
        const top = 2.4 + rng() * 1.6
        fill(ctx, c, `M${x + lean} ${top}h${bw - 0.4}L${x + bw - 0.4} ${h - 1.4}H${x}Z`)
        rect(ctx, '#ffffff30', x + lean + 0.4, top, 0.6, h - top - 1.4)
        rect(ctx, '#e4dcc8', x + 1 + lean * 0.5, top + 2, bw - 2.2, 3.6)
        disc(ctx, '#17151d', x + bw / 2 - 0.2, h - 3.8, 0.8)
        x += bw
    }
    rect(ctx, '#7b6d60', 0.5, h - 1.4, w - 1, 1)
}

function archiveBox(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#a98a66'],
        [1, '#77593f'],
    ])
    ctx.fillRect(0.6, 0.6, w - 1.2, h - 1.2)
    ctx.fillStyle = vGradient(ctx, 0, 5, [
        [0, '#c2a27a'],
        [1, '#a08060'],
    ])
    ctx.fillRect(0.4, 0.5, w - 0.8, 4.4)
    rect(ctx, '#4c362870', 0.6, 4.9, w - 1.2, 0.8)
    ctx.fillStyle = '#33241e'
    ctx.beginPath()
    ctx.roundRect(w / 2 - 4, 7, 8, 2.8, 1.4)
    ctx.fill()
    stroke(ctx, `M4 ${h - 4}h${5 + rng() * 3}M4 ${h - 2.6}h3`, '#4a3228', 0.6)
    rect(ctx, '#ddd2ba', w - 9, 8, 6, 4.4)
    rect(ctx, '#a8443f', w - 8.2, 9, 4.4, 0.7)
    rect(ctx, '#7c7468', w - 8.2, 10.6, 3, 0.5)
}

function overstuffed(ctx: Ctx, w: number, h: number, rng: Rng) {
    drawer(ctx, w, h, rng)
    for (const [at, c, tilt] of [
        [0.2, '#efe6d2', -0.6],
        [0.34, '#d9c48c', 0.8],
        [0.7, '#efe6d2', 0.4],
        [0.8, '#b9d0d6', -0.8],
    ] as const)
        fill(
            ctx,
            c,
            `M${w * at - 2.6} .4L${w * at - 2 + tilt} 5.4L${w * at + 2.4 + tilt} 4.8L${w * at + 2.8} .4Z`,
        )
    rect(ctx, '#20222b', 1.4, 0.4, w - 2.8, 1)
}

function pinned(ctx: Ctx, w: number, h: number, rng: Rng) {
    drawer(ctx, w, h, rng)
    ctx.save()
    ctx.translate(6, 7.6)
    ctx.rotate(-0.1 + rng() * 0.2)
    rect(ctx, '#00000040', -2.8, -2.4, 6.6, 6.6)
    rect(ctx, rng() < 0.6 ? '#e8cf62' : '#e095a4', -3.2, -3, 6.6, 6.4)
    stroke(ctx, 'M-2 -1h4M-2 .6h3.2M-2 2.2h2', '#5a4a3a', 0.5)
    ctx.restore()
}

function keyboard(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 1, h, [
        [0, '#b9b2a4'],
        [1, '#7f796f'],
    ])
    ctx.fillRect(0.6, 1.6, w - 1.2, h - 2)
    rect(ctx, '#57534f', 3, 3.4, w - 6, h - 5.6)
    for (let row = 0; row < 3; row++)
        for (let x = 3.6 + row * 0.8, i = 0; x < w - 6; i++) {
            const long = row === 2 && i % 7 === 2
            const kw = Math.min(long ? 19 : 4, w - 3.6 - x)
            const accent = (i * 7 + row * 5) % 23 === 3
            rect(ctx, '#8d877b', x, 3.8 + row * 3.3, kw, 2.9)
            rect(ctx, accent ? '#c0705c' : '#d8d0c0', x + 0.2, 3.8 + row * 3.3, kw - 0.4, 2.1)
            if (!long) rect(ctx, '#57504c', x + 1, 4.4 + row * 3.3, 1.2, 0.6)
            x += kw + 0.6
        }
}

function binders(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#23202a', 0.6, 1.6, w - 1.2, h - 2)
    for (let x = 1.6, i = 0; x < w - 5; x += 5.05, i++) {
        const c = SPINES[(i * 5 + (i >> 2)) % SPINES.length]!
        ctx.fillStyle = vGradient(ctx, 3, h, [
            [0, shade(c, 0.1)],
            [1, shade(c, -0.24)],
        ])
        ctx.fillRect(x, 3, 4.7, h - 4.4)
        rect(ctx, '#ffffff30', x + 0.3, 3, 0.6, h - 4.4)
        rect(ctx, '#e0d8c4', x + 1, 4.6, 2.7, 3.8)
        rect(ctx, '#6e675e', x + 1.5, 5.4, 1.6, 0.5)
        disc(ctx, '#17151d', x + 2.4, h - 4.4, 0.9)
    }
}

function cubicle(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 1, h, [
        [0, '#5d7a82'],
        [1, '#435a64'],
    ])
    ctx.fillRect(0.6, 1.6, w - 1.2, h - 2)
    for (let x = 1; x < w - 1; x += 1.6)
        for (let y = 3.4; y < h - 2; y += 1.6)
            rect(ctx, (x * 5 + y * 3) % 7 < 3 ? '#7f9aa03c' : '#2c404a3c', x, y, 0.8, 0.8)
    for (let x = 0; x <= w; x += 32)
        rect(ctx, '#a8aeb0', Math.min(w - 2, x ? x - 1 : 0.4), 1.6, 1.6, h - 2)
    for (let x = 0; x < w - 8; x += 32) {
        note(ctx, x + 8, 5, 6, 6, '#e3cd6c', -0.08)
        rect(ctx, '#efe7d6', x + 16.6, 4.4, 9, 7.4)
        rect(ctx, '#7fa0b0', x + 17.4, 5.2, 7.4, 4.6)
        fill(ctx, '#557a58', `M${x + 17.4} 9.8l2.4 -2.6 1.8 1.6 1.4 -1.2 1.8 2.2Z`)
        disc(ctx, '#c8504a', x + 21, 4.6, 0.8)
    }
}

function pigeonholes(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 1, h, [
        [0, '#a37a56'],
        [1, '#6d4c38'],
    ])
    ctx.fillRect(0.6, 1.6, w - 1.2, h - 2)
    for (let x = 1.8, i = 0; x < w - 8; x += 10.2, i++) {
        rect(ctx, '#2b1e1e', x, 3.4, 9, h - 6)
        for (let k = 0; k < (i * 7) % 4; k++) {
            const y = h - 4.4 - k * 1.9
            fill(
                ctx,
                k % 2 ? '#cdb98c' : '#e6dfcf',
                `M${x + 0.6} ${y}l7.6 ${k % 2 ? -0.7 : 0.3}v1.4l-7.6 .3Z`,
            )
        }
        rect(ctx, '#d9c7a4', x + 2.4, h - 2.4, 4, 1)
    }
}

function note(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, tilt: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    rect(ctx, color, -w / 2, 0, w, h)
    stroke(ctx, `M${1 - w / 2} 2h${w - 2.4}M${1 - w / 2} 3.8h${w - 3.4}`, '#6a5a3c', 0.5)
    ctx.restore()
}

function paintBrackets(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate(side === 1 ? from * w + 3 : (to + 1) * w - 3, (row + 1) * h)
            ctx.scale(side, 1)
            fill(ctx, '#3c404c', 'M0 0H17V2H5.6Q3 2.4 2.6 5V14H0Z')
            stroke(ctx, 'M3 12L14 2', '#6b7180', 1.6)
            stroke(ctx, 'M.6 .6H16.4M.6 .6V13.4', '#8a909c', 0.6)
            ctx.restore()
        }
}

function paintCables(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (row === 0 || to - from < 1 || rng() > 0.4) continue
        const y = (row + 1) * h
        const x = from * w + 5 + rng() * 10
        const end = x + 22 + rng() * 18
        stroke(ctx, `M${x} ${y}Q${(x + end) / 2} ${y + 11} ${end} ${y}`, '#23252f', 1.2)
        stroke(ctx, `M${x + 3} ${y}Q${(x + end) / 2} ${y + 6} ${end + 5} ${y}`, '#4a6a86', 0.9)
        for (const at of [x, end]) rect(ctx, '#8a909c', at - 1.2, y - 0.4, 2.4, 1.8)
    }
}

function paintDesktops(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const x = from * w,
            y = row * h,
            width = (to - from + 1) * w
        rect(ctx, '#3a2920', x, y, width, 3.4)
        rect(ctx, '#b88a5e', x, y, width, 2.7)
        rect(ctx, '#f0cfa0', x, y, width, 0.9)
        for (let at = x + 3; at < x + width - 8; at += 13)
            rect(ctx, '#8a603e60', at, y + 1.4, 6 + (at % 5), 0.5)
    }
}
