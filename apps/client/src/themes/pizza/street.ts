import type { Rng } from '../../core/random'
import { disc, fill, glow, rect, rgba, shade, vGradient } from '../canvas'
import type { Point } from '../types'
import { line, type Ctx } from './draw'

export interface Ledge extends Point {
    width: number
}

type Facade = (ctx: Ctx, w: number, h: number, wall: string, rng: Rng) => void

const WALLS = ['#4d2f30', '#43302f', '#3f2a32', '#523634', '#3d3233']
const FACADES: Facade[] = [balconies, pizzeria, laundry, terrace, shuttered]
const LAMP = '#e8a35a'

export function paintStreet(ctx: Ctx, w: number, h: number, rng: Rng): Ledge[] {
    const tall = Math.min(h, 640) * 0.13
    const ledges: Ledge[] = []
    let next = Math.floor(rng() * FACADES.length)
    for (let x = -14; x < w;) {
        const width = 58 + rng() * 34
        const height = tall * (0.72 + rng() * 0.62) + 12
        const wall = WALLS[next % WALLS.length]!
        ctx.save()
        ctx.translate(x, h - height)
        ctx.fillStyle = vGradient(ctx, 0, height, [
            [0, shade(wall, 0.08)],
            [1, shade(wall, -0.34)],
        ])
        ctx.fillRect(0, 0, width, height)
        rect(ctx, rgba('#1a0f14', 0.35), width - 5, 0, 5, height)
        for (let i = 0; i < 5; i++)
            fill(
                ctx,
                rgba('#8a5a4c', 0.18),
                `M${rng() * width} ${rng() * height}q6 -3 10 1t-3 6q-8 2 -7 -7Z`,
            )
        FACADES[next++ % FACADES.length]!(ctx, width, height, wall, rng)
        cornice(ctx, width, rng)
        ctx.restore()
        ledges.push({ x: x + width / 2, y: h - height - 2.4, width })
        x += width
    }
    return ledges
}

function cornice(ctx: Ctx, w: number, rng: Rng) {
    if (rng() < 0.6) {
        for (let x = -1; x < w; x += 4) {
            fill(ctx, '#7a4033', `M${x} 1.4V-1.4Q${x + 2} -3.6 ${x + 4} -1.4V1.4Z`)
            line(ctx, '#a3604a', `M${x + 0.4} -1.4Q${x + 2} -3.2 ${x + 3.6} -1.4`, 0.5)
        }
        rect(ctx, '#2c1a1e', -1, 1.2, w + 2, 1)
    } else {
        rect(ctx, '#7a5548', -1, -2.4, w + 2, 3.4)
        rect(ctx, '#a37762', -1, -2.4, w + 2, 0.7)
        for (let x = 2; x < w; x += 5) rect(ctx, '#33211f', x, 1, 2, 1.6)
    }
}

function window(ctx: Ctx, x: number, y: number, lit: boolean, shutter = '#40544c') {
    fill(ctx, '#7a5548', `M${x - 5} ${y + 13}V${y}Q${x} ${y - 5.4} ${x + 5} ${y}V${y + 13}Z`)
    fill(
        ctx,
        lit ? '#c98348' : '#20181d',
        `M${x - 3.6} ${y + 12}V${y + 0.4}Q${x} ${y - 3.6} ${x + 3.6} ${y + 0.4}V${y + 12}Z`,
    )
    if (lit)
        fill(
            ctx,
            '#eab26c',
            `M${x - 3.6} ${y + 5}V${y + 0.4}Q${x} ${y - 3.6} ${x + 3.6} ${y + 0.4}V${y + 5}Z`,
        )
    line(ctx, '#33211f', `M${x} ${y - 1.6}V${y + 12}M${x - 3.6} ${y + 5}H${x + 3.6}`, 0.7)
    for (const side of [-1, 1]) {
        rect(ctx, shutter, side < 0 ? x - 10 : x + 5.4, y, 4.6, 12.4)
        for (let i = 1; i < 12; i += 2)
            rect(ctx, shade(shutter, -0.3), side < 0 ? x - 9.4 : x + 6, y + i, 3.4, 0.7)
    }
}

function balcony(ctx: Ctx, x: number, y: number, half: number) {
    rect(ctx, '#7a5548', x - half - 1, y, half * 2 + 2, 2.2)
    rect(ctx, '#a37762', x - half - 1, y, half * 2 + 2, 0.6)
    line(ctx, '#17121a', `M${x - half} ${y - 7.6}H${x + half}`, 1)
    for (let at = x - half; at <= x + half; at += 2.6)
        line(ctx, '#17121a', `M${at} ${y}V${y - 7.4}`, 0.6)
    for (let at = x - half + 3; at < x + half; at += 6.4) {
        rect(ctx, '#8f4a35', at - 2, y - 3, 4, 3)
        for (const [dx, dy, color] of [
            [-1.6, -4.2, '#4c6a45'],
            [1.6, -4.4, '#4c6a45'],
            [0, -5.4, '#5b7a4c'],
            [-0.8, -5.2, '#b04a3c'],
            [1.2, -5.6, '#b04a3c'],
        ] as const)
            disc(ctx, color, at + dx, y + dy, 1)
    }
}

function balconies(ctx: Ctx, w: number, h: number, _wall: string, rng: Rng) {
    for (let y = 13; y < h - 12; y += 29) {
        const lit = rng() < 0.5
        if (lit) glow(ctx, w * 0.5, y + 5, 20, LAMP, 0.2)
        window(ctx, w * 0.5, y, lit)
        balcony(ctx, w * 0.5, y + 14.4, 14)
    }
}

function shuttered(ctx: Ctx, w: number, h: number, _wall: string, rng: Rng) {
    for (let y = 12; y < h - 12; y += 24)
        for (const at of [0.27, 0.73]) window(ctx, w * at, y, rng() < 0.3, '#5b4038')
}

function laundry(ctx: Ctx, w: number, h: number, wall: string, rng: Rng) {
    shuttered(ctx, w, h, wall, rng)
    const y = 28
    line(ctx, '#17121a', `M3 ${y}Q${w / 2} ${y + 6} ${w - 3} ${y}`, 0.6)
    const clothes = [
        ['#b8a48c', 'M0 0H9V11H0Z'],
        ['#8f4238', 'M0 0H8L10 3L8 4.4V11H1V4.4L-1 3Z'],
        ['#c7b196', 'M0 0H6V4L7 11H4L3 5L2 11H-1L0 4Z'],
        ['#4d6470', 'M0 0H10V9H0Z'],
    ] as const
    for (let x = 8, i = Math.floor(rng() * 4); x < w - 14; x += 13, i++) {
        const [color, path] = clothes[i % 4]!
        const t = x / w
        ctx.save()
        ctx.translate(x, y + 12 * t * (1 - t) * 1.9)
        fill(ctx, color, path)
        line(ctx, shade(color, -0.3), 'M2.4 1V9M6 1V8', 0.5)
        line(ctx, '#d9b27c', 'M1 -.6V1M6 -.6V1', 0.8)
        ctx.restore()
    }
}

function pizzeria(ctx: Ctx, w: number, h: number) {
    const [x, y] = [w / 2, h - 34]
    glow(ctx, x, y + 14, 44, LAMP, 0.42)
    fill(ctx, '#7a5548', `M${x - 21} ${h}V${y + 6}Q${x} ${y - 14} ${x + 21} ${y + 6}V${h}Z`)
    ctx.fillStyle = vGradient(ctx, y - 4, h, [
        [0, '#5b2a1f'],
        [0.4, '#c97838'],
        [1, '#7a3423'],
    ])
    ctx.fill(new Path2D(`M${x - 18} ${h}V${y + 7}Q${x} ${y - 10} ${x + 18} ${y + 7}V${h}Z`))
    fill(
        ctx,
        '#4b2a24',
        `M${x - 11} ${h}V${y + 22}Q${x - 10} ${y + 9} ${x} ${y + 8}Q${x + 10} ${y + 9} ${x + 11} ${y + 22}V${h}Z`,
    )
    for (let a = 0; a < 7; a++) {
        const turn = Math.PI + (a / 6) * Math.PI
        rect(
            ctx,
            a % 2 ? '#9c5a40' : '#7d4433',
            x + Math.cos(turn) * 8.6 - 1.2,
            y + 21 + Math.sin(turn) * 10 - 1.2,
            2.4,
            2.4,
        )
    }
    fill(
        ctx,
        '#1d0d10',
        `M${x - 6} ${y + 25}Q${x - 6} ${y + 15} ${x} ${y + 14.6}Q${x + 6} ${y + 15} ${x + 6} ${y + 25}Z`,
    )
    fill(
        ctx,
        '#f08a35',
        `M${x - 5} ${y + 25}Q${x - 4} ${y + 18} ${x - 1} ${y + 22}Q${x} ${y + 15} ${x + 2} ${y + 21}Q${x + 4} ${y + 19} ${x + 5} ${y + 25}Z`,
    )
    fill(
        ctx,
        '#ffdc8c',
        `M${x - 2.6} ${y + 25}Q${x - 1} ${y + 20} ${x} ${y + 23}Q${x + 1.4} ${y + 20} ${x + 2.8} ${y + 25}Z`,
    )
    for (let i = 0; i < 8; i++) {
        const left = x - 26 + i * 6.5
        fill(
            ctx,
            i % 2 ? '#b8a07c' : '#8f3426',
            `M${left + 1.4} ${y - 5}H${left + 6.4}L${left + 6.5} ${y + 5}Q${left + 3.2} ${y + 8.4} ${left} ${y + 5}Z`,
        )
    }
    line(ctx, '#3a1c1c', `M${x - 26} ${y - 5}H${x + 27}`, 1)
}

function terrace(ctx: Ctx, w: number, h: number, _wall: string, rng: Rng) {
    for (let x = 12; x < w - 8; x += 19) window(ctx, x, 16, rng() < 0.6, '#47564a')
    line(ctx, '#17121a', `M0 8Q${w / 4} 13 ${w / 2} 8T${w} 8`, 0.5)
    for (let i = 1; i < 9; i++) {
        const x = (i / 9) * w
        const y = 9 + 2 * Math.abs(Math.sin((i / 9) * Math.PI * 2))
        glow(ctx, x, y + 1.6, 6, LAMP, 0.5)
        disc(ctx, '#ffd9a0', x, y + 1.6, 0.9)
    }
    for (let x = 9; x < w - 6; x += 17) planter(ctx, x, 45, rng)
    line(ctx, '#17121a', `M0 45.4H${w}`, 1)
    line(ctx, rgba('#d99a72', 0.5), `M0 44.6H${w}`, 0.5)
    for (let x = 14; x < w - 8; x += 24)
        window(ctx, x, Math.min(56, h - 16), rng() < 0.4, '#47564a')
}

function planter(ctx: Ctx, x: number, y: number, rng: Rng) {
    for (let i = 0; i < 7; i++) {
        const lean = (i - 3) * 1.7 + rng() - 0.5
        const tall = 4 + rng() * 4 - Math.abs(i - 3) * 0.6
        line(
            ctx,
            i % 2 ? '#3d5a3a' : '#547449',
            `M${x} ${y - 4}Q${x + lean * 0.3} ${y - 4 - tall} ${x + lean} ${y - 4 - tall}`,
            1.1,
        )
        disc(ctx, i % 3 ? '#5f8050' : '#c98a3c', x + lean, y - 4 - tall, 0.9)
    }
    fill(ctx, '#7d3f30', `M${x - 4} ${y - 4.6}H${x + 4}L${x + 3} ${y}H${x - 3}Z`)
}
