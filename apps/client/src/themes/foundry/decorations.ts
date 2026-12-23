import { disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { line, neon, rivet, type Ctx } from './draw'
import { C } from './palette'

const DARK = '#131d2b'
const BODY = '#2c3b50'
const EDGE = '#5f7490'
const MAGENTA = '#ff5fb8'

export const HANGING = [
    sign(MAGENTA, 'M12 6.4L7.6 13H11.4L9.6 19.4L16.4 11.4H12.4L14.4 6.4Z'),
    hook(31),
    sign(
        C.amber,
        'M12 6Q17.4 10.4 16.4 15Q15.4 19 12 19Q8.4 19 7.6 15.2Q7.4 12.6 9.4 11Q9.8 13 11 13.2Q10.4 9 12 6Z',
    ),
    {
        width: 60,
        length: 18,
        weight: 0.8,
        cable: true,
        paint(ctx: Ctx) {
            for (const x of [2, 58]) rect(ctx, DARK, x - 2, 0, 4, 3)
            line(ctx, '#0d1520', 'M2 1Q30 31 58 1', 1.8)
            line(ctx, EDGE, 'M2 .5Q30 30.5 58 .5', 0.5)
        },
    },
    sign(C.cyan, 'M7.4 8.6H17.4Q16.6 11.6 13.6 12V15.4L16 18.6H8.4L10.8 15.4V12.4Q8 11.8 7.4 8.6Z'),
    hook(26),
]

export function consoleDesk(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = radial(ctx, 0, -26, 30, [
        [0, rgba(C.cyan, 0.16)],
        [1, rgba(C.cyan, 0)],
    ])
    ctx.fillRect(-30, -56, 60, 56)
    fill(ctx, DARK, 'M-15 0L-12 -15H13L16 0Z')
    fill(ctx, BODY, 'M-13 -1L-10.6 -14H11.6L14 -1Z')
    fill(ctx, EDGE, 'M-16 -15L-13 -18.6H14L17 -15Z')
    rect(ctx, DARK, -13, -37, 26, 17)
    ctx.fillStyle = vGradient(ctx, -35, -22, [
        [0, '#1c6474'],
        [1, '#123c4a'],
    ])
    ctx.fillRect(-11.4, -35.4, 22.8, 13.8)
    line(ctx, '#5fd3de', 'M-9 -26L-5 -30L-2 -27.4L2 -32L5 -28.6L9 -31', 0.8)
    line(ctx, '#3f97a6', 'M-9 -23.6H0M2 -23.6H7', 0.7)
    rect(ctx, DARK, -1.6, -20, 3.2, 3)
    for (let i = 0; i < 6; i++) rect(ctx, i % 3 ? '#7c93ad' : '#d59a4c', -9 + i * 3.4, -17.4, 2, 1)
    line(ctx, EDGE, 'M-8 -10H9M-8.4 -7H9.4', 0.7)
    ctx.restore()
}

export function gasRack(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    for (const [i, color] of ['#3f7280', '#8a5b45', '#3f7280'].entries()) {
        const at = -12 + i * 12
        ctx.fillStyle = hGradient(ctx, at - 5, at + 5, [
            [0, shade(color, -0.2)],
            [0.3, shade(color, 0.22)],
            [1, shade(color, -0.45)],
        ])
        ctx.beginPath()
        ctx.roundRect(at - 5, -34, 10, 34, [5, 5, 1, 1])
        ctx.fill()
        rect(ctx, EDGE, at - 1.4, -38, 2.8, 4)
        rect(ctx, DARK, at - 3, -39, 6, 1.6)
        rect(ctx, '#d8e2ee40', at - 5, -24, 10, 3)
    }
    line(ctx, DARK, 'M-19 -28H19M-19 -9H19', 2.6)
    line(ctx, EDGE, 'M-19 -28.6H19M-19 -9.6H19', 0.7)
    line(ctx, DARK, 'M-19 0V-31M19 0V-31', 2)
    ctx.restore()
}

export function weldingArm(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    fill(ctx, DARK, 'M-14 0L-11 -6H7L10 0Z')
    rect(ctx, BODY, -7, -13, 10, 8)
    for (const [path, width] of [
        ['M-2 -13L-9 -32', 7],
        ['M-9 -32L10 -43', 5.4],
        ['M10 -43L16 -30', 3.6],
    ] as const) {
        line(ctx, DARK, path, width + 1.8)
        line(ctx, '#9a713e', path, width)
        line(ctx, '#c49a5c', path, width * 0.3)
    }
    for (const [jx, jy, r] of [
        [-2, -13, 4.6],
        [-9, -32, 4.4],
        [10, -43, 3.4],
    ] as const) {
        disc(ctx, DARK, jx, jy, r)
        disc(ctx, EDGE, jx, jy, r - 1.2)
        disc(ctx, DARK, jx, jy, r * 0.32)
    }
    line(ctx, EDGE, 'M16 -30L14 -25.6M16 -30L19.4 -26.4', 1.6)
    line(ctx, DARK, 'M-6 -9Q-20 -18 -13 -34T8 -47', 1)
    ctx.restore()
}

export function crates(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    for (const [cx, cy, w, h] of [
        [-17, -16, 19, 16],
        [3, -14, 16, 14],
        [-10, -29, 17, 13],
    ] as const) {
        rect(ctx, DARK, cx, cy, w, h)
        ctx.fillStyle = vGradient(ctx, cy, cy + h, [
            [0, '#40536c'],
            [1, '#26344a'],
        ])
        ctx.fillRect(cx + 1, cy + 1, w - 2, h - 2)
        line(ctx, EDGE, `M${cx + 1.6} ${cy + 1.6}H${cx + w - 1.6}`, 0.8)
        line(ctx, DARK, `M${cx + 3} ${cy + h - 3}L${cx + w - 3} ${cy + 4}`, 1.4)
        for (const at of [cx + 2.6, cx + w - 2.6]) rivet(ctx, at, cy + h - 2.8, 0.5)
    }
    rect(ctx, '#a9783c', -10, -22, 17, 2.4)
    ctx.restore()
}

function sign(color: string, glyph: string) {
    return {
        width: 24,
        length: 24,
        chains: 3,
        weight: 0.9,
        paint(ctx: Ctx) {
            line(ctx, EDGE, 'M6 0V4M18 0V4', 0.9)
            const board = 'M5 3.4H19L21.6 6V20L19 22.6H5L2.4 20V6Z'
            fill(ctx, '#111b29', board)
            line(ctx, '#51647e', board, 1)
            neon(ctx, shade(color, -0.12), glyph, 1.2, 0.7)
        },
    }
}

function hook(length: number) {
    const y = length - 31
    return {
        width: 14,
        length,
        weight: 1.1,
        paint(ctx: Ctx) {
            rect(ctx, EDGE, 6.3, 0, 1.4, 16 + y)
            rect(ctx, DARK, 2.4, 13 + y, 9.2, 8)
            rect(ctx, '#a87c42', 3.2, 13.8 + y, 7.6, 6.4)
            rect(ctx, DARK, 3.2, 16.4 + y, 7.6, 1.4)
            line(ctx, DARK, `M7 ${21 + y}A4 4 0 1 1 3 ${25 + y}`, 3.2)
            line(ctx, '#8b9bb3', `M7 ${21 + y}A4 4 0 1 1 3 ${25 + y}`, 1.8)
        },
    }
}
