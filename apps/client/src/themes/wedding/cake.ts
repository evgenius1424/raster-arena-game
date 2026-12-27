import type { Rng } from '../../core/random'
import { disc, fill, rect, shade, stroke, vGradient } from '../canvas'
import { forEachSolid, surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { MapGrid } from '../types'

type Ctx = CanvasRenderingContext2D
type Slice = (ctx: Ctx, w: number, h: number, rng: Rng) => void

interface Sponge {
    crumb: string
    filling: string
    cream: string
}

const CREAM = '#f6e5d1'
const VICTORIA: Sponge = { crumb: '#cf9f62', filling: '#b8415a', cream: '#f7e4c8' }
const LEMON: Sponge = { crumb: '#d8b06c', filling: '#e9cf7c', cream: '#fbeccb' }
const HONEY: Sponge = { crumb: '#bd8a52', filling: '#f2dcb8', cream: '#e8cda2' }
const PISTACHIO: Sponge = { crumb: '#9aa468', filling: '#efe3c0', cream: '#d9dcae' }
const CHOCOLATE: Sponge = { crumb: '#6b4032', filling: '#e8cbb0', cream: '#8c5a45' }
const RED_VELVET: Sponge = { crumb: '#94384a', filling: '#f7e6da', cream: '#e9cfc6' }
const EVERYDAY = [
    VICTORIA,
    LEMON,
    HONEY,
    VICTORIA,
    HONEY,
    LEMON,
    HONEY,
    VICTORIA,
    LEMON,
    PISTACHIO,
    CHOCOLATE,
    RED_VELVET,
]
const ICED: Slice[] = [swags, quilt, sprigs, ribbon]
const ICED_CHANCE = 0.16
const MACARONS = ['#e79db0', '#a9c99a', '#f0dca4', '#b9a5d8', '#a5cfd8']

export function paintCake(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const from = col
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            paintCourse(ctx, from * w, (col + 1) * w, row * h, h, rng)
        }
    paintPlatforms(ctx, map, 'wedding', { fondant, macarons, chocolate })
    paintTeams(ctx, map)
    paintScrolls(ctx, map)
    paintDoilies(ctx, map, rng)
    paintIcing(ctx, map, rng)
}

function paintCourse(ctx: Ctx, from: number, end: number, y: number, h: number, rng: Rng) {
    rect(ctx, '#6e472f', from, y, end - from, h)
    for (let x = from; x < end;) {
        const width = end - x < 54 ? end - x : 24 + Math.floor(rng() * 24)
        ctx.save()
        ctx.translate(x, y)
        ctx.beginPath()
        ctx.rect(0.4, 0.4, width - 0.8, h - 0.8)
        ctx.clip()
        if (width >= 24 && rng() < ICED_CHANCE) {
            iceBlock(ctx, width, h)
            ICED[Math.floor(rng() * ICED.length)]!(ctx, width, h, rng)
        } else paintSponge(ctx, width, h, EVERYDAY[Math.floor(rng() * EVERYDAY.length)]!, rng)
        ctx.restore()
        x += width
    }
    rect(ctx, '#1b2a3a22', from, y, end - from, h)
}

function paintSponge(ctx: Ctx, w: number, h: number, sponge: Sponge, rng: Rng) {
    const crumb = shade(sponge.crumb, rng() * 0.1 - 0.05)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(crumb, 0.1)],
        [0.45, crumb],
        [1, shade(crumb, -0.24)],
    ])
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < w * 0.8; i++) {
        const y = rng() * h
        disc(ctx, rng() < 0.6 ? '#4a24142e' : '#fff0cc38', rng() * w, y, 0.35 + rng() * 0.55)
    }
    const at = 6.4 + rng() * 0.8
    const wave = (y: number) => {
        let path = `M0 ${y}`
        for (let x = 0; x < w; x += 8) path += `q4 ${(rng() - 0.5) * 1.6} 8 0`
        return path
    }
    stroke(ctx, wave(at + 1.7), shade(sponge.cream, -0.08), 2)
    stroke(ctx, wave(at), sponge.filling, 1.7)
    rect(ctx, '#3a1c1026', 0, at + 2.8, w, 0.8)
    rect(ctx, '#fff4dc48', 0, 0.4, w, 0.7)
    rect(ctx, '#4a241440', w - 1.2, 0, 0.8, h)
}

function iceBlock(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#f3e4d6'],
        [0.5, '#e8d5c6'],
        [1, '#c4aba2'],
    ])
    ctx.fillRect(0, 0, w, h)
}

function swags(ctx: Ctx, w: number, h: number) {
    const count = Math.round(w / 9)
    const step = w / count
    for (let i = 0; i < count; i++) {
        const x = i * step
        stroke(ctx, `M${x} 4.6q${step / 2} 7.4 ${step} 0`, '#d97f95', 1.5)
        stroke(ctx, `M${x} 4q${step / 2} 7.4 ${step} 0`, '#f6bcc8', 0.7)
        disc(ctx, '#c9963f', x, 4.4, 1.1)
        disc(ctx, '#c9963f', x + step / 2, h - 3.4, 0.7)
    }
}

function quilt(ctx: Ctx, w: number, h: number) {
    const step = w / Math.round(w / 8)
    for (let x = -step; x < w + step; x += step)
        stroke(ctx, `M${x} 0L${x + step} ${h}M${x + step} 0L${x} ${h}`, '#b8998e', 0.6)
    for (let x = 0; x <= w; x += step) disc(ctx, '#fffaf0', x + step / 2, h / 2, 0.9)
}

function sprigs(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let x = 7; x < w - 5; x += 11) {
        const y = h / 2 + (rng() - 0.5) * 2.4
        stroke(ctx, `M${x - 4.4} ${y + 2.4}Q${x} ${y + 0.4} ${x + 4.4} ${y + 2}`, '#6d9a68', 0.9)
        fill(
            ctx,
            '#7fae78',
            `M${x - 4.6} ${y + 1.6}q2 -2.4 3 0.4q-1.8 1 -3 -.4ZM${x + 4.6} ${y + 1.4}q-2 -2.4 -3 0.4q1.8 1 3 -.4Z`,
        )
        disc(ctx, '#d97f95', x, y, 2.5)
        disc(ctx, '#f6bcc8', x - 0.4, y - 0.5, 1.5)
        disc(ctx, '#c45a76', x - 0.1, y - 0.2, 0.6)
    }
}

function ribbon(ctx: Ctx, w: number, h: number) {
    const c = w / 2
    rect(ctx, '#7fa8ae', 0, h / 2 - 2, w, 4)
    rect(ctx, '#b3d2d4', 0, h / 2 - 2, w, 0.8)
    fill(ctx, '#92bbc0', `M${c} ${h / 2}q-8 -7 -8 0q0 7 8 0q8 -7 8 0q0 7 -8 0Z`)
    disc(ctx, '#d9edec', c, h / 2, 1.4)
}

function fondant(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#f7e9dd'],
        [0.6, '#ecd8cc'],
        [1, '#c9aea8'],
    ])
    ctx.fillRect(0.6, 1, w - 1.2, h - 1.4)
    for (let x = 16; x < w; x += 32) {
        for (const side of [-1, 1])
            stroke(
                ctx,
                `M${x + side * 3.4} 9.4Q${x + side * 8} 4.6 ${x + side * 12} 8Q${x + side * 13} 11.6 ${x + side * 9.6} 11Q${x + side * 8.6} 8.8 ${x + side * 11} 8.8`,
                '#c9963f',
                0.9,
            )
        disc(ctx, '#d97f95', x, 8.8, 2.9)
        disc(ctx, '#f6bcc8', x - 0.5, 8.2, 1.8)
        disc(ctx, '#c45a76', x - 0.1, 8.6, 0.7)
    }
    for (let x = 4; x < w; x += 4) disc(ctx, '#fffaf0', x, h - 2.2, 1.1)
}

function macarons(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#4b2f31', 0.6, 1, w - 1.2, h - 1.4)
    const count = Math.round(w / 16)
    const step = w / count
    for (let i = 0; i < count; i++) {
        const x = i * step + step / 2
        const color = shade(MACARONS[i % MACARONS.length]!, -0.08)
        const half = step / 2 - 0.9
        const shell = (y: number, k: number) =>
            `M${x - half} ${y}Q${x - half} ${y - 5.4 * k} ${x} ${y - 5.4 * k}Q${x + half} ${y - 5.4 * k} ${x + half} ${y}Z`
        fill(ctx, shade(color, -0.2), shell(9.6, -1))
        rect(ctx, CREAM, x - half + 0.8, 7.6, half * 2 - 1.6, 2.4)
        fill(ctx, color, shell(7.8, 1))
        stroke(
            ctx,
            `M${x - half + 0.4} 7.7h${half * 2 - 0.8}M${x - half + 0.4} 9.9h${half * 2 - 0.8}`,
            shade(color, -0.26),
            0.9,
        )
        stroke(
            ctx,
            `M${x - half + 2.4} 5.4Q${x - half + 3.6} 3.8 ${x - 0.6} 3.7`,
            shade(color, 0.5),
            0.9,
        )
    }
}

function chocolate(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#4a2a24', 0.6, 1, w - 1.2, h - 1.4)
    const step = w / Math.round(w / 10.7)
    for (let x = 0; x < w - 1; x += step) {
        rect(ctx, '#70443a', x + 1.2, 3.6, step - 2.4, h - 6)
        rect(ctx, '#5b352d', x + 2.4, 5, step - 4.4, h - 8.4)
        rect(ctx, '#9a6655', x + 1.2, 3.6, step - 2.4, 0.8)
    }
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

function paintScrolls(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate(side === 1 ? from * w + 2 : (to + 1) * w - 2, (row + 1) * h)
            ctx.scale(side, 1)
            const vine = 'M1 13Q2 5 9 3.4Q14 2 19 .6'
            stroke(ctx, vine, '#2b5341', 1.9)
            stroke(ctx, vine, '#5c8f66', 0.9)
            for (const [x, y] of [
                [3, 8.6],
                [8.4, 5.6],
                [14.4, 3.6],
            ] as const)
                fill(ctx, '#5c8f66', `M${x} ${y}q4 -.6 4.6 3.4q-4 .4 -4.6 -3.4Z`)
            for (const [x, y, color] of [
                [2, 11.4, '#f0a9b8'],
                [6.4, 4.8, CREAM],
                [12, 2.8, '#f0a9b8'],
            ] as const) {
                disc(ctx, '#8a4358', x, y, 2.3)
                disc(ctx, color, x, y, 1.8)
                disc(ctx, '#c45a76', x, y, 0.6)
            }
            ctx.restore()
        }
}

function paintDoilies(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (row === 0) continue
        const y = (row + 1) * h
        const [left, right] = [from * w, (to + 1) * w]
        rect(ctx, '#8d98a4', left, y - 1.8, right - left, 1.8)
        rect(ctx, '#dfe6ea', left, y - 1.8, right - left, 0.7)
        if (to === from || rng() > 0.4) continue
        const count = Math.round((right - left) / 5.333)
        for (let i = 0; i < count; i++) {
            const x = left + i * 5.333
            fill(ctx, '#e9dcd8', `M${x} ${y}h5.333q0 4.6 -2.666 4.6q-2.667 0 -2.667 -4.6Z`)
            disc(ctx, '#5d5563', x + 2.67, y + 2, 0.8)
        }
    }
}

function paintIcing(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const y = row * h
        const [left, right] = [from * w, (to + 1) * w]
        const drips: [number, number, number][] = []
        for (let x = left; x < right - 1;) {
            const width = Math.min(right - x, 5 + rng() * 4)
            const long = rng() < 0.3 ? 4 + rng() * 3 : 1 + rng() * 2
            drips.push([x, right - x - width < 4 ? right - x : width, long])
            x += drips.at(-1)![1]
        }
        const coat = (drop: number) =>
            `M${left} ${y}V${y + 2.4}` +
            drips
                .map(([x, width, long]) => {
                    const end = y + 2.4 + long + drop
                    return `C${x} ${end + 1} ${x + width} ${end + 1} ${x + width} ${y + 2.4}`
                })
                .join('') +
            `V${y}Z`
        fill(ctx, '#7a4c3866', coat(1.6))
        fill(ctx, '#d9c3bd', coat(0.5))
        fill(ctx, '#f0dfd1', coat(-0.4))
        rect(ctx, '#fff3de', left, y, right - left, 1)
        for (let x = left + 10 + rng() * 40; x < right - 8; x += 40 + rng() * 60)
            topping(ctx, x, y + 2.6, rng)
    }
}

function topping(ctx: Ctx, x: number, y: number, rng: Rng) {
    if (rng() < 0.5) {
        fill(
            ctx,
            '#c8354c',
            `M${x - 2.4} ${y - 1}Q${x} ${y - 2.4} ${x + 2.4} ${y - 1}Q${x + 2} ${y + 2.6} ${x} ${y + 3.4}Q${x - 2} ${y + 2.6} ${x - 2.4} ${y - 1}Z`,
        )
        fill(
            ctx,
            '#5c8f66',
            `M${x - 2.2} ${y - 1.4}L${x} ${y - 0.4}L${x + 2.2} ${y - 1.4}L${x} ${y - 2}Z`,
        )
        for (const [dx, dy] of [
            [-0.9, 0.6],
            [0.9, 0.6],
            [0, 1.9],
        ] as const)
            disc(ctx, '#ffd6a0', x + dx, y + dy, 0.3)
        return
    }
    disc(ctx, '#d97f95', x, y + 0.4, 2.3)
    disc(ctx, '#f6bcc8', x - 0.4, y, 1.4)
    disc(ctx, '#c45a76', x, y + 0.2, 0.5)
    disc(ctx, '#fff2d6', x - 1.1, y - 0.65, 0.45)
}
