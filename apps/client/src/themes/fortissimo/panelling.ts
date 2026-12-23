import type { Rng } from '../../core/random'
import { disc, fill, rect, shade, vGradient } from '../canvas'
import { surfaces } from '../grid'
import { materialAt, materials, paintPlatforms } from '../materials'
import type { MapGrid } from '../types'
import { F } from './palette'

type Ctx = CanvasRenderingContext2D
type Inlay = (ctx: Ctx, w: number, h: number) => void

const KEY = 4
const BLACK_KEYS = [0, 1, 3, 4, 5]
const WOODS = ['#6b3d2c', '#61362a', '#744431', '#583026']
const INLAYS: Inlay[] = [diamonds, soundHoles, rosette, stave, diamonds, stave]
const INLAY_CHANCE = 0.17

export function panelling(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const from = col
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            paintCourse(ctx, map, from * w, (col + 1) * w, row * h, rng)
        }
    paintPlatforms(ctx, map, 'fortissimo', { keys, damask, spruce })
    paintScrolls(ctx, map)
    paintFringes(ctx, map, rng)
    paintNosing(ctx, map)
}

function paintCourse(ctx: Ctx, map: MapGrid, from: number, end: number, y: number, rng: Rng) {
    const h = map.tileH
    rect(ctx, '#1d0e10', from, y, end - from, h)
    for (let x = from; x < end; ) {
        const width = end - x < 50 ? end - x : 22 + Math.floor(rng() * 22)
        ctx.save()
        ctx.translate(x, y)
        paintPanel(ctx, width, h, rng)
        if (width >= 24 && rng() < INLAY_CHANCE)
            INLAYS[Math.floor(rng() * INLAYS.length)]!(ctx, width, h)
        ctx.restore()
        x += width
    }
}

function paintPanel(ctx: Ctx, w: number, h: number, rng: Rng) {
    const tone = shade(WOODS[Math.floor(rng() * WOODS.length)]!, rng() * 0.12 - 0.08)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.2)],
        [0.2, tone],
        [1, shade(tone, -0.36)],
    ])
    ctx.fillRect(0.4, 0.4, w - 0.8, h - 0.8)
    rect(ctx, shade(tone, -0.34), 2.6, 2.8, w - 5.2, h - 5.8)
    ctx.fillStyle = vGradient(ctx, 3, h - 3, [
        [0, shade(tone, -0.06)],
        [1, shade(tone, 0.08)],
    ])
    ctx.fillRect(3.4, 3.8, w - 6.4, h - 7.2)
    ctx.save()
    ctx.beginPath()
    ctx.rect(3.4, 3.8, w - 6.4, h - 7.2)
    ctx.clip()
    const bow = (rng() - 0.5) * 5
    for (let i = 0; i < 6; i++) {
        const y = 2.6 + i * 2 + rng()
        stroke(
            ctx,
            `M2 ${y}Q${w * (0.3 + rng() * 0.4)} ${y + bow} ${w - 2} ${y + rng() * 1.6}`,
            rng() < 0.6 ? '#1c0a0c42' : '#ffc99a24',
            0.35 + rng() * 0.6,
        )
    }
    ctx.restore()
    rect(ctx, '#ffd0a052', 0.8, 0.8, w - 1.6, 0.6)
    rect(ctx, '#ffd0a02e', 3.4, h - 3.6, w - 6.4, 0.5)
}

function diamonds(ctx: Ctx, w: number, h: number) {
    const half = Math.floor((w - 10) / 14) * 7
    for (let x = w / 2 - half + 3.5; x < w / 2 + half; x += 7) {
        fill(
            ctx,
            F.varnishDark,
            `M${x - 3.2} ${h / 2}L${x} 4.6L${x + 3.2} ${h / 2}L${x} ${h - 4.6}Z`,
        )
        fill(ctx, '#c98a4e', `M${x - 1.8} ${h / 2}L${x} 6L${x + 1.8} ${h / 2}L${x} ${h - 6}Z`)
    }
}

function soundHoles(ctx: Ctx, w: number, h: number) {
    rect(ctx, F.varnishDark, 3, 3.4, w - 6, h - 6.4)
    ctx.fillStyle = vGradient(ctx, 3, h - 3, [
        [0, '#a35732'],
        [1, '#7e3d25'],
    ])
    ctx.fillRect(3.6, 4, w - 7.2, h - 7.6)
    for (const side of [-1, 1]) {
        const x = w / 2 + side * 5
        stroke(
            ctx,
            `M${x + side} 5Q${x - side * 1.6} 5.4 ${x} ${h / 2}T${x - side} ${h - 5}`,
            '#2a0f0c',
            1.1,
        )
        disc(ctx, '#2a0f0c', x + side * 1.2, 5.5, 0.9)
        disc(ctx, '#2a0f0c', x - side * 1.2, h - 5.5, 0.9)
    }
}

function rosette(ctx: Ctx, w: number, h: number) {
    const x = w / 2,
        y = h / 2
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        disc(ctx, i % 2 ? '#b77b36' : '#8a5628', x + Math.cos(a) * 3, y + Math.sin(a) * 3, 1.5)
    }
    disc(ctx, '#e0ab58', x, y, 1.6)
    stroke(
        ctx,
        `M${x - 6} ${y}h-4m2 -1.4l-2 1.4 2 1.4M${x + 6} ${y}h4m-2 -1.4l2 1.4 -2 1.4`,
        '#a26e34',
        0.8,
    )
}

function stave(ctx: Ctx, w: number) {
    for (let i = 0; i < 5; i++) rect(ctx, '#c48f5096', 4.4, 4.7 + i * 1.6, w - 8.8, 0.4)
    for (let x = 9, i = 0; x < w - 7; x += 6, i++) {
        const y = 6 + ((i * 5) % 4) * 1.5
        disc(ctx, '#d9a25a', x, y, 1.1)
        rect(ctx, '#d9a25a', x + 0.7, y - 3, 0.5, 3)
    }
}

function keys(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#1b1218', 0.6, 1.6, w - 1.2, h - 2)
    for (let x = 2, i = 0; x + KEY <= w - 1.6; x += KEY, i++) {
        rect(ctx, '#d3c4ae', x, 3, KEY - 0.5, h - 5.4)
        rect(ctx, '#efe4cf', x, 3, KEY - 0.5, h - 7)
        if (!BLACK_KEYS.includes(i % 7) || x + KEY * 2 > w - 1.6) continue
        rect(ctx, '#1b1218', x + KEY - 1.7, 3, 2.8, h - 9.4)
        rect(ctx, '#5e4b58', x + KEY - 1.1, 3.4, 0.7, h - 11.4)
    }
}

function damask(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#6a1a2c', 0.6, 1.6, w - 1.2, h - 2)
    for (let x = 8; x < w; x += 16) {
        stroke(
            ctx,
            `M${x} 12.6V9M${x} 9Q${x - 5} 9 ${x - 4} 5.4Q${x - 1} 6 ${x} 9Q${x + 1} 6 ${x + 4} 5.4Q${x + 5} 9 ${x} 9M${x - 7} 12Q${x - 5} 9 ${x - 7} 5M${x + 7} 12Q${x + 5} 9 ${x + 7} 5`,
            '#a83a4e',
            0.9,
        )
        disc(ctx, '#c98a4a', x, 5.4, 0.9)
    }
    for (const x of [0.6, w - 4]) {
        rect(ctx, '#a8733a', x, 1.6, 3.4, h - 2)
        rect(ctx, '#e6b867', x + 0.8, 3, 0.7, h - 5)
    }
}

function spruce(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 1, h, [
        [0, '#c4703c'],
        [0.4, '#aa5930'],
        [1, '#7c3a20'],
    ])
    ctx.fillRect(0.6, 1.6, w - 1.2, h - 2)
    for (let i = 0; i < 7; i++)
        rect(ctx, i % 2 ? '#5a22122e' : '#ffc78a2e', 1.4, 3.6 + i * 1.6, w - 2.8, 0.45)
    stroke(ctx, `M2.4 3.6H${w - 2.4}V${h - 2.6}H2.4Z`, '#4a1f14', 0.6)
    for (let x = 16; x < w; x += 32) {
        ctx.save()
        ctx.translate(x - 16, 0)
        for (const side of [-1, 1]) {
            const at = 16 + side * 5
            stroke(
                ctx,
                `M${at + side} 5Q${at - side * 1.6} 5.4 ${at} 8.4T${at - side} 12`,
                '#34130d',
                1.1,
            )
            disc(ctx, '#34130d', at + side * 1.2, 5.5, 0.9)
            disc(ctx, '#34130d', at - side * 1.2, 11.6, 0.9)
        }
        ctx.restore()
    }
}

function paintScrolls(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate(side === 1 ? from * w + 2 : (to + 1) * w - 2, (row + 1) * h)
            ctx.scale(side, 1)
            fill(ctx, '#4a2620', 'M0 0H20Q9 1.6 7.6 8Q7 13.4 3.4 13.6Q0 13.4 0 10Z')
            stroke(ctx, 'M0 0H20Q9 1.6 7.6 8Q7 13.4 3.4 13.6', '#a8693f', 0.9)
            stroke(
                ctx,
                'M3.6 9.4Q5.6 9.2 5.4 11Q4.6 12.6 2.8 11.8Q1.4 9.8 3 7.6Q6 4.6 13 2',
                '#d0934e',
                0.8,
            )
            ctx.restore()
        }
}

function paintFringes(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (row === 0 || to - from < 1 || rng() > 0.34) continue
        const y = (row + 1) * h
        rect(ctx, '#74203a', from * w, y - 2.4, (to - from + 1) * w, 3)
        rect(ctx, '#c08a42', from * w, y + 0.2, (to - from + 1) * w, 0.7)
        for (let x = from * w + 1.4; x < (to + 1) * w; x += 2.8)
            rect(ctx, x % 5 < 2.5 ? '#c08a42' : '#8f6030', x - 0.6, y + 0.8, 1.3, 3.6)
    }
}

function paintNosing(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const x = from * w,
            y = row * h,
            width = (to - from + 1) * w
        rect(ctx, '#2a1210', x, y, width, 3.2)
        rect(ctx, '#c58d42', x, y, width, 2.4)
        rect(ctx, '#ffe3a4', x, y, width, 0.9)
        if (materialAt(map, 'fortissimo', from, row) !== materials.fortissimo[0]) continue
        for (let at = x + 8; at < x + width; at += 16) disc(ctx, '#7a4c22', at, y + 1.6, 0.6)
    }
}

function stroke(ctx: Ctx, path: string, color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}
