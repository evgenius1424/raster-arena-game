import { disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { branch, circle, line, pearl, scallop, type Ctx } from './draw'
import { C } from './palette'

export const FURNITURE = [chest, brokenColumn, giantClam, divingHelmet]

export const HANGING = [anchor(), censer(), bell(), net(), censer()]

export function jellyfish(ctx: Ctx, x: number, y: number, color: string) {
    ctx.save()
    ctx.translate(x, y)
    for (let i = 0; i < 9; i++) {
        const at = (i - 4) * 1.6
        const tall = 16 + ((i * 7) % 5) * 2.4
        const sway = i % 2 ? 1.6 : -1.4
        ctx.strokeStyle = vGradient(ctx, 0, tall, [
            [0, rgba(shade(color, 0.4), 0.75)],
            [1, rgba(color, 0)],
        ])
        ctx.lineWidth = i % 4 === 2 ? 1 : 0.45
        ctx.stroke(
            new Path2D(
                `M${at} 0q${sway} ${tall * 0.25} 0 ${tall * 0.5}t${sway * 0.6} ${tall * 0.5}`,
            ),
        )
    }
    const cap =
        'M-7.2 .8Q-8 -8 0 -9Q8 -8 7.2 .8Q5.4 -.6 3.6 .8Q1.8 -.6 0 .8Q-1.8 -.6 -3.6 .8Q-5.4 -.6 -7.2 .8Z'
    ctx.fillStyle = radial(ctx, 0, -2, 9.6, [
        [0, rgba('#fffbe8', 0.95)],
        [0.35, rgba(shade(color, 0.4), 0.62)],
        [0.8, rgba(color, 0.45)],
        [1, rgba(shade(color, 0.3), 0.85)],
    ])
    ctx.fill(new Path2D(cap))
    line(
        ctx,
        rgba('#ffffff', 0.4),
        'M-4.8 -.2Q-5 -5.6 -1 -8.4M-1.9 -.2Q-2 -5 0 -8.6M1.9 -.2Q2 -5 0 -8.6M4.8 -.2Q5 -5.6 1 -8.4',
        0.4,
    )
    line(ctx, rgba(shade(color, 0.6), 0.9), cap, 0.5)
    ctx.restore()
}

function chest(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = radial(ctx, 0, -14, 26, [
        [0, '#ffe59a40'],
        [1, '#ffe59a00'],
    ])
    ctx.fillRect(-26, -40, 52, 40)
    fill(ctx, '#43302a', 'M-14 -14L-17 -23Q-15 -29 -9 -29H12Q18 -27 16.4 -22L14 -14Z')
    fill(ctx, '#211a1c', 'M-12.6 -14L-14.6 -21H13.6L12.4 -14Z')
    line(ctx, C.gold, 'M-14 -14L-17 -23Q-15 -29 -9 -29H12Q18 -27 16.4 -22L14 -14', 1.2)
    for (const [cx, cy, color] of [
        [-9, -14, C.gold],
        [-5, -16, C.gold],
        [-1, -14.6, '#8f3a3c'],
        [3, -16.6, C.gold],
        [7, -14.4, '#5f9a94'],
        [10, -13.6, C.gold],
        [-3, -13.4, C.gold],
        [4.4, -13.6, C.gold],
    ] as const) {
        disc(ctx, shade(color, -0.3), cx, cy + 0.4, 2.4)
        disc(ctx, color, cx, cy, 2.1)
        disc(ctx, '#ffffff', cx - 0.6, cy - 0.7, 0.6)
    }
    ctx.fillStyle = vGradient(ctx, -13, 0, [
        [0, '#6f5140'],
        [1, '#43302a'],
    ])
    ctx.fillRect(-14.4, -12.6, 28.8, 12.6)
    line(ctx, '#211a1c', 'M-14 -8.4H14M-14 -4.2H14', 0.8)
    for (const at of [-11.4, 0, 11.4]) rect(ctx, C.gold, at - 1.4, -12.6, 2.8, 12.6)
    fill(ctx, C.goldHi, circle(0, -7, 2.8))
    rect(ctx, '#211a1c', -0.5, -7.8, 1, 2)
    disc(ctx, C.gold, 18, -1.3, 1.6)
    disc(ctx, C.goldHi, 21, -1, 1.2)
    ctx.restore()
}

function brokenColumn(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = hGradient(ctx, -8, 8, [
        [0, '#c9cbb8'],
        [0.4, '#98a598'],
        [1, '#4a5f62'],
    ])
    ctx.fill(new Path2D('M-8 -5L-7.4 -27L-3 -30L0 -26L4 -29L7.4 -24L8 -5Z'))
    for (const at of [-5, -1.8, 1.6, 4.8]) line(ctx, '#3f525266', `M${at} -6L${at * 0.94} -25`, 0.9)
    line(ctx, '#2b3f47', 'M-8 -5L-7.4 -27L-3 -30L0 -26L4 -29L7.4 -24L8 -5M-7.8 -16H7.8', 0.8)
    rect(ctx, '#b5b8a6', -11, -5, 22, 5)
    rect(ctx, '#dcdcc6', -11, -5, 22, 1)
    line(ctx, '#2b3f47', 'M-11 -5H11V0H-11Z', 0.7)
    fill(ctx, '#2f6d58', 'M-7.4 -26Q-3 -22 -5 -16Q-3 -11 -8 -8Z')
    branch(ctx, 3, -27, 4.6, 0.2, '#8a4246', 4)
    ctx.restore()
}

function giantClam(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    scallop(ctx, 0, -6, 17, '#8ba9a8', '#2f5560')
    fill(ctx, '#6b4a6e', 'M-14.6 -8Q0 -12.6 14.6 -8Q8 -3.6 0 -3.6Q-8 -3.6 -14.6 -8Z')
    pearl(ctx, 0, -9.6, 4.4)
    fill(
        ctx,
        '#6f9296',
        'M-16 -8Q-12 -5 -9.6 -7.4Q-6 -3.6 -3 -6Q0 -3 3 -6Q6 -3.6 9.6 -7.4Q12 -5 16 -8Q14.6 0 5 0H-5Q-14.6 0 -16 -8Z',
    )
    line(
        ctx,
        '#c3dad2',
        'M-16 -8Q-12 -5 -9.6 -7.4Q-6 -3.6 -3 -6Q0 -3 3 -6Q6 -3.6 9.6 -7.4Q12 -5 16 -8',
        1.2,
    )
    line(ctx, '#2f5560', 'M-9 -5.6L-5 -.6M-2.6 -4.6L-1.4 -.6M3 -4.6L1.8 -.6M9 -5.6L5 -.6', 0.8)
    ctx.restore()
}

function divingHelmet(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = radial(ctx, -5, -18, 24, [
        [0, '#c9d0a4'],
        [0.4, '#7f9a80'],
        [1, '#2f4f4e'],
    ])
    ctx.fill(new Path2D('M-11 -5Q-15 -26 0 -26Q15 -26 11 -5L14.6 0H-14.6Z'))
    line(ctx, '#1a2c30', 'M-11 -5Q-15 -26 0 -26Q15 -26 11 -5L14.6 0H-14.6ZM-11 -5H11', 0.9)
    for (let i = -11; i <= 11; i += 5.5) disc(ctx, '#d3c890', i, -2.4, 0.9)
    fill(ctx, '#3d5a54', circle(2, -15, 7.2))
    fill(ctx, '#123646', circle(2, -15, 5.4))
    line(ctx, '#d3c890', circle(2, -15, 6.4), 1.1)
    line(ctx, '#a89b66', 'M2 -20.4V-9.6M-3.4 -15H7.4', 0.9)
    line(ctx, '#8fc0c0', 'M-1.6 -16.6Q-1 -18.6 1 -19', 1)
    fill(ctx, '#2f6d58', 'M-13 0Q-16 -8 -12 -13Q-13 -6 -9 0Z')
    ctx.restore()
}

function anchor() {
    return {
        width: 30,
        length: 46,
        weight: 1.5,
        chains: 14,
        paint(ctx: Ctx) {
            for (let y = 1; y < 14; y += 3.6)
                line(ctx, y % 2 > 1 ? '#5f7488' : '#8ba3b5', circle(15, y + 1, 1.5), 1)
            line(ctx, '#24384e', circle(15, 17, 2.6), 2.8)
            line(ctx, '#8ba3b5', circle(15, 17, 2.6), 1.3)
            const shape = 'M15 20V42M8 24H22M4 32Q5 42 15 43Q25 42 26 32'
            line(ctx, '#24384e', shape, 5)
            line(ctx, '#6c8398', shape, 3.2)
            line(ctx, '#b6cbd8', 'M14.2 21V40M8.6 23.2H21M5 34Q7 41 14 42', 0.8)
            fill(ctx, '#6c8398', 'M1 35L4 29L8 34ZM22 34L26 29L29 35Z')
            branch(ctx, 23, 39, 2.6, 0.5, '#8a4246', 3)
        },
    }
}

function net() {
    return {
        width: 40,
        length: 36,
        weight: 0.8,
        paint(ctx: Ctx) {
            const bag = 'M2 0Q6 20 13 27Q20 33 27 27Q34 20 38 0Z'
            ctx.save()
            ctx.clip(new Path2D(bag))
            for (let i = -40; i < 44; i += 5)
                line(ctx, '#b5ad8c90', `M${i} 0l36 36M${i + 36} 0l-36 36`, 0.8)
            ctx.restore()
            line(ctx, '#8a6c4a', bag, 1.2)
            for (const [x, y, r, color] of [
                [15, 21, 5, '#5f9a8c'],
                [24.6, 20, 4.6, '#a9854f'],
                [20, 26.6, 4, '#5f8a9c'],
            ] as const) {
                ctx.fillStyle = radial(ctx, x - r * 0.4, y - r * 0.4, r * 1.6, [
                    [0, '#ffffff'],
                    [0.4, color],
                    [1, shade(color, -0.5)],
                ])
                ctx.fill(new Path2D(circle(x, y, r)))
                line(
                    ctx,
                    '#8a6c4a',
                    `M${x - r} ${y}Q${x} ${y + r * 0.7} ${x + r} ${y}M${x} ${y - r}V${y + r}`,
                    0.7,
                )
            }
        },
    }
}

function bell() {
    return {
        width: 24,
        length: 30,
        weight: 1.3,
        paint(ctx: Ctx) {
            rect(ctx, '#43302a', 5, 0, 14, 3)
            line(ctx, '#d8c49a', 'M12 3V8', 1.6)
            ctx.fillStyle = hGradient(ctx, 3, 21, [
                [0, '#b9cfae'],
                [0.4, '#6f9484'],
                [1, '#2b4a4a'],
            ])
            ctx.fill(new Path2D('M9 8H15Q18 12 18 18L21 24H3L6 18Q6 12 9 8Z'))
            line(ctx, '#16282c', 'M9 8H15Q18 12 18 18L21 24H3L6 18Q6 12 9 8ZM6 18H18M7 13H17', 0.9)
            disc(ctx, C.goldDark, 12, 26, 2)
        },
    }
}

function censer() {
    return {
        width: 26,
        length: 36,
        weight: 0.9,
        paint(ctx: Ctx) {
            line(ctx, '#13262c', 'M13 1V9L4 21M13 9L22 21M13 9V20', 1.8)
            line(ctx, '#a9966a', 'M13 1V9L4 21M13 9L22 21M13 9V20', 0.7)
            ctx.fillStyle = radial(ctx, 13, 18, 11, [
                [0, '#ffe2a0b0'],
                [1, '#f2b56a00'],
            ])
            ctx.fillRect(2, 8, 22, 20)
            fill(ctx, '#ffd48a', 'M13 13Q16 18 14.6 21H11.4Q10 18 13 13Z')
            ctx.fillStyle = hGradient(ctx, 3, 23, [
                [0, '#c9b27a'],
                [0.4, '#7f8a64'],
                [1, '#2b4a4a'],
            ])
            const bowl = 'M3 21H23Q21.6 29 15.4 30L13 34L10.6 30Q4.4 29 3 21Z'
            ctx.fill(new Path2D(bowl))
            line(ctx, '#13262c', bowl, 0.9)
            line(ctx, '#e0cf9a', 'M4 22.4H22M6.4 26Q8 24.4 9.6 26T13 26T16.4 26T19.6 26', 0.7)
        },
    }
}
