import type { Rng } from '../../core/random'
import { disc, fill, hGradient, rect, rgba, shade, stroke, vGradient } from '../canvas'
import { surfaces } from '../grid'
import { materialAt, materials, paintPlatforms } from '../materials'
import type { MapGrid } from '../types'
import { H } from './palette'

type Ctx = CanvasRenderingContext2D
type Inlay = (ctx: Ctx, w: number, h: number, rng: Rng) => void

const GLAZES = ['#d6d0b8', '#cec9b2', '#dcd6bf', '#c9c7b1', '#c0ccb8']
const INLAYS: Inlay[] = [cabinet, heart, drawers, cabinet, chart, vent, heart, drawers]
const INLAY_CHANCE = 0.3

export function tiling(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const from = col
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            paintCourse(ctx, map, from * w, (col + 1) * w, row * h, rng)
        }
    paintPlatforms(ctx, map, 'hospital', { monitor, films, mattress, counter })
    paintBrackets(ctx, map)
    paintNosing(ctx, map)
    fadeBorder(ctx, map)
}

function paintCourse(ctx: Ctx, map: MapGrid, from: number, end: number, y: number, rng: Rng) {
    const h = map.tileH
    rect(ctx, '#6d7a70', from, y, end - from, h)
    for (let x = from; x < end; ) {
        const width = end - x < 48 ? end - x : 32
        ctx.save()
        ctx.translate(x, y)
        if (width >= 30 && rng() < INLAY_CHANCE)
            INLAYS[Math.floor(rng() * INLAYS.length)]!(ctx, width, h, rng)
        else ceramic(ctx, width, h, rng)
        ctx.restore()
        x += width
    }
}

function ceramic(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (const row of [0, 1]) {
        const y = (row * h) / 2
        for (let x = row ? -8 : 0; x < w; x += 16) {
            const left = Math.max(0, x),
                right = Math.min(w, x + 16)
            glaze(ctx, left + 0.4, y + 0.4, right - left - 0.8, h / 2 - 0.8, rng)
        }
    }
}

function glaze(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng) {
    const tone = shade(GLAZES[Math.floor(rng() * GLAZES.length)]!, rng() * 0.12 - 0.14)
    ctx.fillStyle = vGradient(ctx, y, y + h, [
        [0, shade(tone, 0.16)],
        [0.3, tone],
        [1, shade(tone, -0.24)],
    ])
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 1)
    ctx.fill()
    rect(ctx, '#fffefacc', x + 1, y + 0.7, w - 2, 0.6)
    rect(ctx, '#3d3a3055', x + 0.8, y + h - 0.7, w - 1.6, 0.7)
    if (rng() < 0.05 && w > 10)
        stroke(ctx, `M${x + w * 0.5} ${y + 0.6}l1.6 2l-1 1.6l1.4 2`, '#585c5088', 0.4)
    if (rng() < 0.3) stroke(ctx, `M${x + 2} ${y + 3.6}l2 -2`, '#ffffff66', 0.7)
}

function enamel(ctx: Ctx, w: number, h: number, tone: string) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.14)],
        [0.24, tone],
        [1, shade(tone, -0.26)],
    ])
    ctx.beginPath()
    ctx.roundRect(0.5, 0.5, w - 1, h - 1, 1.4)
    ctx.fill()
}

function cabinet(ctx: Ctx, w: number, h: number, rng: Rng) {
    enamel(ctx, w, h, '#8fa9a6')
    rect(ctx, '#12353d', 2.6, 3, w - 5.2, h - 5.6)
    ctx.fillStyle = vGradient(ctx, 3, h - 3, [
        [0, '#2f6a69'],
        [1, '#1a454b'],
    ])
    ctx.fillRect(3.2, 3.6, w - 6.4, h - 6.8)
    const glass = ['#c98a4e', '#8fd0c0', '#d8d2b4', '#b96a5a', '#7fa9d0']
    for (let x = 5; x < w - 7; x += 4.6) {
        const tall = 4 + rng() * 2.6
        const tone = glass[Math.floor(rng() * glass.length)]!
        rect(ctx, tone, x, h - 3.6 - tall, 3.4, tall)
        rect(ctx, shade(tone, -0.45), x + 0.8, h - 4.8 - tall, 1.8, 1.3)
        rect(ctx, '#f1ecd8', x + 0.4, h - 3.2 - tall * 0.62, 2.6, 1.6)
        rect(ctx, '#ffffff66', x + 0.5, h - 3.4 - tall, 0.6, tall)
    }
    rect(ctx, '#dbe7e2', w / 2 - 0.5, 3, 1, h - 5.8)
}

function heart(ctx: Ctx, w: number, h: number) {
    enamel(ctx, w, h, '#dcd8c4')
    stroke(ctx, `M2.8 2.8H${w - 2.8}V${h - 3}H2.8Z`, '#8fa79c', 0.7)
    const x = w / 2,
        y = h / 2 - 0.2
    fill(
        ctx,
        '#cf5552',
        `M${x} ${y + 5}Q${x - 6.4} ${y + 1} ${x - 5.6} ${y - 2}Q${x - 4.4} ${y - 5.4} ${x} ${y - 2.4}Q${x + 4.4} ${y - 5.4} ${x + 5.6} ${y - 2}Q${x + 6.4} ${y + 1} ${x} ${y + 5}Z`,
    )
    stroke(ctx, `M${x - 4} ${y}h2l1 -2l1.6 3.6l1 -1.6h2`, '#fff6e4', 0.8)
    for (const side of [-1, 1]) {
        rect(ctx, '#7f9c94', x + side * 9 - 2.6, y - 1.6, 5.2, 0.8)
        rect(ctx, '#7f9c94', x + side * 9 - 1.8, y + 0.6, 3.6, 0.8)
    }
}

function drawers(ctx: Ctx, w: number, h: number) {
    const each = w / 2
    for (const i of [0, 1]) {
        ctx.save()
        ctx.translate(i * each, 0)
        enamel(ctx, each, h, i ? '#93aeb0' : '#88a4a8')
        stroke(ctx, `M2.4 2.8H${each - 2.4}V${h - 3}H2.4Z`, '#4d6c70', 0.6)
        rect(ctx, '#f3ecd4', 4.4, 4.4, each - 8.8, 3)
        rect(ctx, '#7a7460', 5.2, 5.6, each - 11, 0.6)
        rect(ctx, '#314c52', 5.4, 9.8, each - 10.8, 1.7)
        rect(ctx, '#eaf4f3', 5.4, 9.4, each - 10.8, 0.7)
        ctx.restore()
    }
}

function chart(ctx: Ctx, w: number, h: number) {
    enamel(ctx, w, h, '#7d9f9c')
    rect(ctx, '#ece6d0', 3, 3, w - 6, h - 5.8)
    for (let x = 5; x < w - 4; x += 2.6) rect(ctx, '#d59a8c66', x, 3, 0.35, h - 5.8)
    for (let y = 4.6; y < h - 4; y += 2.2) rect(ctx, '#d59a8c66', 3, y, w - 6, 0.35)
    stroke(ctx, `M4 9H9L10.4 6.4L12 11.6L13.6 4.4L15.4 10.4L16.6 9H${w - 4}`, '#2f5a68', 0.9)
}

function vent(ctx: Ctx, w: number, h: number) {
    enamel(ctx, w, h, '#86a2a4')
    rect(ctx, '#183a42', 3, 3, w - 6, h - 6)
    for (let y = 3.6; y < h - 4; y += 2.3) {
        rect(ctx, '#7d9a9d', 3.4, y, w - 6.8, 1.2)
        rect(ctx, '#c4d8d6', 3.4, y, w - 6.8, 0.4)
    }
    for (const x of [1.7, w - 1.7]) disc(ctx, '#3b5a60', x, h / 2, 0.6)
}

function monitor(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#54747a', 0.4, 1.4, w - 0.8, h - 1.8)
    rect(ctx, '#071f25', 2, 3.2, w - 4, h - 5.6)
    for (let x = 6; x < w - 2; x += 4) rect(ctx, '#1d4a4c', x, 3.2, 0.4, h - 5.6)
    for (let y = 5.4; y < h - 3; y += 2.8) rect(ctx, '#1d4a4c', 2, y, w - 4, 0.4)
    let path = 'M3 9.2'
    for (let x = 0; x + 32 <= w; x += 32)
        path += `H${x + 11}L${x + 12.6} 7.4L${x + 14.4} 12.2L${x + 16.6} 4.2L${x + 18.8} 11.4L${x + 20.4} 9.2`
    path += `H${w - 3}`
    stroke(ctx, path, rgba(H.trace, 0.24), 2.6)
    stroke(ctx, path, H.trace, 1)
}

function films(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#54747a', 0.4, 1.4, w - 0.8, h - 1.8)
    for (let x = 0, i = 0; x + 32 <= w; x += 32, i++) {
        ctx.save()
        ctx.translate(x, 0)
        rect(ctx, '#c9f1f2', 1.6, 2.8, 28.8, h - 4.8)
        rect(ctx, '#1b4c5c', 2.6, 3.6, 26.8, h - 6.4)
        if (i % 2) {
            stroke(ctx, 'M5 8.4H27', '#bfe9ea', 1.4)
            for (let k = 7; k < 27; k += 3)
                stroke(
                    ctx,
                    `M${k} 8.4Q${k + 2.4} 5.4 ${k + 1} 4.6M${k} 8.4Q${k + 2.4} 11.4 ${k + 1} 12.2`,
                    '#bfe9ea',
                    0.8,
                )
        } else {
            stroke(ctx, 'M8 8.4H24', '#d8f6f5', 2.2)
            for (const [bx, by] of [
                [7, 7],
                [7, 9.8],
                [25, 7],
                [25, 9.8],
            ] as const)
                disc(ctx, '#d8f6f5', bx, by, 1.8)
            stroke(ctx, 'M15.4 6.6l1.4 1.6l-1.2 1l1.2 1.4', '#1b4c5c', 0.7)
        }
        ctx.restore()
    }
}

function mattress(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#3f626b', 0.6, 9.6, w - 1.2, 4.4)
    rect(ctx, '#a9c2c6', 0.6, 9.6, w - 1.2, 0.8)
    ctx.fillStyle = vGradient(ctx, 1, 11, [
        [0, '#efe9d6'],
        [1, '#b9b6a2'],
    ])
    ctx.beginPath()
    ctx.roundRect(0.6, 1.4, w - 1.2, 9, 2.4)
    ctx.fill()
    fill(
        ctx,
        '#5c94a8',
        `M${w * 0.34} 1.4H${w - 2.4}Q${w - 0.6} 1.6 ${w - 0.6} 4V8Q${w - 0.6} 10.4 ${w - 3} 10.4H${w * 0.34}Z`,
    )
    fill(ctx, '#d9e6e2', `M${w * 0.34} 1.4h5v9h-5Z`)
    for (let x = w * 0.34 + 11; x < w - 4; x += 9)
        stroke(ctx, `M${x} 2.4Q${x - 1.6} 6 ${x + 0.4} 9.8`, '#3f7188', 0.7)
    for (const x of [4, w - 4]) {
        rect(ctx, '#20383f', x - 1, 13, 2, 1.6)
        disc(ctx, '#20383f', x, 14.4, 1.4)
    }
}

function counter(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = hGradient(ctx, 0, w, [
        [0, '#8a5a3e'],
        [0.5, '#a8714c'],
        [1, '#7e5038'],
    ])
    ctx.fillRect(0.5, 1.4, w - 1, h - 2)
    for (let x = 1.6; x + 14 < w; x += 15.4) {
        stroke(ctx, `M${x + 1.4} 4.4H${x + 12.6}V${h - 2.8}H${x + 1.4}Z`, '#5a3626', 0.8)
        stroke(ctx, `M${x + 2.4} 5.4H${x + 11.6}`, '#d59d70', 0.6)
        disc(ctx, '#e6d29a', x + 7, 9, 0.9)
    }
}

function paintBrackets(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate(side === 1 ? from * w + 2 : (to + 1) * w - 2, (row + 1) * h)
            ctx.scale(side, 1)
            stroke(ctx, 'M2 0V14M2 13Q14 12 17 0', '#1d454c', 3.2)
            stroke(ctx, 'M2 0V14M2 13Q14 12 17 0', '#a9c2c4', 1.7)
            disc(ctx, '#e9f3f1', 2, 13.6, 1.5)
            ctx.restore()
        }
}

function paintNosing(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const x = from * w,
            y = row * h,
            width = (to - from + 1) * w
        rect(ctx, '#17474a', x, y, width, 3.2)
        rect(ctx, '#5fb8a4', x, y, width, 2.4)
        rect(ctx, '#d2fff0', x, y, width, 0.9)
        if (materialAt(map, 'hospital', from, row) !== materials.hospital[0]) continue
        for (let at = x + 16; at < x + width; at += 32) rect(ctx, '#2f7f74', at, y + 0.9, 0.5, 1.5)
    }
}

function fadeBorder(ctx: Ctx, map: MapGrid) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const veil: [number, string][] = [
        [0, H.deep],
        [0.4, rgba(H.deep, 0.78)],
        [1, rgba(H.deep, 0.24)],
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
