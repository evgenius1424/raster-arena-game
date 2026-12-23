import { disc, fill, rect } from '../canvas'
import { ballSeams, line, type Ctx } from './draw'

export const FURNITURE = [ballRack, bench, mopBucket, scorersTable]

export const HANGING = [
    { width: 26, length: 30, weight: 0.7, paint: hoop },
    { width: 18, length: 30, weight: 0.5, paint: sneakers },
    { width: 26, length: 32, weight: 0.9, paint: pennant },
    { width: 26, length: 30, weight: 0.7, paint: hoop },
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

function hoop(ctx: Ctx) {
    line(ctx, '#56648a', 'M13 0V7M5 7H21', 2)
    line(ctx, '#aab6d0', 'M12.6 0V7', 0.7)
    fill(ctx, '#c9d3e8', 'M5 3H21V11H5Z')
    line(ctx, '#7484aa', 'M5 3H21V11H5Z', 1)
    line(ctx, '#d4622c', 'M9.4 5H16.6V9.4H9.4Z', 0.9)
    line(
        ctx,
        '#d8e0f0c8',
        'M4 13L7.6 28M22 13L18.4 28M4 13L11 28M22 13L15 28M9 13L18.4 28M17 13L7.6 28M13 13L18 22M13 13L8 22M5.4 18.6H20.6M6.6 23.6H19.4',
        0.75,
    )
    line(ctx, '#7a2f14', 'M3.4 12.6H22.6', 3)
    line(ctx, '#ef7030', 'M3.4 12.2H22.6', 1.7)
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

function bench(ctx: Ctx, x: number, y: number) {
    line(ctx, '#56648a', `M${x - 15} ${y}V${y - 9}M${x + 15} ${y}V${y - 9}`, 2)
    rect(ctx, '#8d5f38', x - 20, y - 12, 40, 3.4)
    rect(ctx, '#bd8a56', x - 20, y - 12, 40, 1)
    fill(ctx, '#c2bcb0', `M${x + 4} ${y - 13}h9v9.600q-4.500 1.600 -9 0Z`)
    line(ctx, '#7d8fb8', `M${x + 4} ${y - 6.4}h9M${x + 4} ${y - 8.2}h9`, 0.8)
    fill(ctx, '#6a86b0', `M${x - 13} ${y - 12}v-7h4v7ZM${x - 12.2} ${y - 19}h2.400v-1.800h-2.400Z`)
}

function mopBucket(ctx: Ctx, x: number, y: number) {
    line(ctx, '#8d6a48', `M${x + 3} ${y - 10}L${x + 13} ${y - 44}`, 1.8)
    fill(ctx, '#4f7a86', `M${x - 11} ${y - 14}H${x + 9}L${x + 7} ${y - 2}H${x - 9}Z`)
    rect(ctx, '#7fa8b2', x - 11.6, y - 15, 21.2, 1.8)
    line(ctx, '#7fa8b2', `M${x - 10} ${y - 14}Q${x - 1} ${y - 27} ${x + 8} ${y - 14}`, 0.8)
    fill(ctx, '#a9a596', `M${x - 1} ${y - 18}q5 -3 8 0l1 5h-10Z`)
    for (const at of [-7, 5]) disc(ctx, '#2b3350', x + at, y - 1.6, 1.8)
}

function scorersTable(ctx: Ctx, x: number, y: number) {
    rect(ctx, '#2d3a5e', x - 21, y - 14, 42, 14)
    rect(ctx, '#8d5f38', x - 23, y - 16, 46, 2.6)
    rect(ctx, '#bd8a56', x - 23, y - 16, 46, 0.8)
    line(ctx, '#66759f', `M${x - 18} ${y - 4}l6 -6l6 6l6 -6l6 6l6 -6l6 6`, 1)
    rect(ctx, '#0a0f1f', x - 17, y - 27, 18, 11)
    line(ctx, '#56648a', `M${x - 17} ${y - 27}h18v11h-18Z`, 1)
    line(
        ctx,
        '#c4703a',
        `M${x - 14} ${y - 25}h4v3.500h-4v3.500h4M${x - 7} ${y - 25}v3.500h4M${x - 3} ${y - 25}v7`,
        1.1,
    )
    line(ctx, '#7484aa', `M${x + 10} ${y - 16}Q${x + 9} ${y - 26} ${x + 15} ${y - 25}`, 1)
    disc(ctx, '#46547a', x + 15.6, y - 24.4, 1.9)
}
