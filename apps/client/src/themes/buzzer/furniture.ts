import { disc, fill, rect } from '../canvas'
import { ballSeams, line, type Ctx } from './draw'

export const FURNITURE = [ballRack, mopBucket]

export const HANGING = [
    { width: 18, length: 30, weight: 0.5, paint: sneakers },
    { width: 26, length: 32, weight: 0.9, paint: pennant },
]

export function cageLamp(ctx: Ctx, x: number, y: number) {
    line(ctx, '#56648a', `M${x} ${y}v5`, 1.4)
    fill(
        ctx,
        '#3b486b',
        `M${x - 6} ${y + 9}Q${x - 5} ${y + 4.4} ${x} ${y + 4.4}Q${x + 5} ${y + 4.4} ${x + 6} ${y + 9}Z`,
    )
    rect(ctx, '#8696ba', x - 6.4, y + 8.6, 12.8, 1.2)
    fill(ctx, '#ffeec4', `M${x - 4} ${y + 9.8}Q${x} ${y + 15.6} ${x + 4} ${y + 9.8}Z`)
    line(
        ctx,
        '#7484aa',
        `M${x - 5} ${y + 9.8}Q${x} ${y + 18.4} ${x + 5} ${y + 9.8}M${x} ${y + 9.8}V${y + 14.4}`,
        0.7,
    )
}

function sneakers(ctx: Ctx) {
    line(ctx, '#d8d2c6', 'M9 0Q8 8 5 14M9 0Q10.6 8 12.6 17', 0.9)
    shoe(ctx, 1, 13, '#b5484e')
    shoe(ctx, 7, 18, '#c45258')
}

function shoe(ctx: Ctx, x: number, y: number, color: string) {
    ctx.save()
    ctx.translate(x, y)
    fill(ctx, color, 'M1 0H5.4Q5.6 3 8 3.8Q10.4 4.6 10 7H.4Q-.2 3 1 0Z')
    rect(ctx, '#e6e0d4', 0.2, 6.8, 10, 1.8)
    line(ctx, '#e6e0d4', 'M5 2.6l1.6 -1M6.2 3.8l1.4 -1M1.4 5Q4 3.4 7 5.4', 0.8)
    ctx.restore()
}

function pennant(ctx: Ctx) {
    rect(ctx, '#7484aa', 1, 0, 24, 1.8)
    fill(ctx, '#9c3f45', 'M3 1.8H23V22L13 31L3 22Z')
    line(ctx, '#d9b878', 'M5 3V21L13 28.2L21 21V3', 0.9)
    disc(ctx, '#d27a3c', 13, 13, 5)
    line(ctx, '#4a1f12', ballSeams(13, 13, 4.8), 0.8)
}

function ballRack(ctx: Ctx, x: number, y: number) {
    line(ctx, '#56648a', `M${x - 17} ${y}V${y - 25}M${x + 17} ${y}V${y - 25}`, 2)
    for (const dy of [4, 15]) {
        line(ctx, '#7484aa', `M${x - 18} ${y - dy}H${x + 18}`, 1.6)
        for (let i = -1; i <= 1; i++) {
            if (dy === 15 && i === 1) continue
            const at = x + i * 10.6
            disc(ctx, i ? '#a4552c' : '#96502c', at, y - dy - 5.4, 4.9)
            line(ctx, '#3c1a12', ballSeams(at, y - dy - 5.4, 4.7), 0.8)
        }
    }
}

function mopBucket(ctx: Ctx, x: number, y: number) {
    line(ctx, '#8d6a48', `M${x + 3} ${y - 10}L${x + 13} ${y - 44}`, 1.8)
    fill(ctx, '#4f7a86', `M${x - 11} ${y - 14}H${x + 9}L${x + 7} ${y - 2}H${x - 9}Z`)
    rect(ctx, '#7fa8b2', x - 11.6, y - 15, 21.2, 1.8)
    line(ctx, '#7fa8b2', `M${x - 10} ${y - 14}Q${x - 1} ${y - 27} ${x + 8} ${y - 14}`, 0.8)
    fill(ctx, '#a9a596', `M${x - 1} ${y - 18}q5 -3 8 0l1 5h-10Z`)
    for (const at of [-7, 5]) disc(ctx, '#2b3350', x + at, y - 1.6, 1.8)
}
