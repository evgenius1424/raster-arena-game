import { disc, fill, radial, rect, vGradient } from '../canvas'
import { ballSeams, circle, line, type Ctx } from './draw'
import { lettering } from './jumbotron'

export const NICHES = [trophy, bottles, clock, jersey, portrait, hearth, locker, trophies]

const ARCH = 'M-9 24V9Q-9 1 0 1Q9 1 9 9V24Z'
const FRAME = 'M-10.500 2H10.500V22H-10.500Z'

function trophy(ctx: Ctx) {
    alcove(ctx, '#ffcf7a')
    cup(ctx, 0, 22.5, 1)
}

function trophies(ctx: Ctx) {
    alcove(ctx, '#ffcf7a')
    rect(ctx, '#6d4a30', -8, 14, 16, 1)
    cup(ctx, -3.8, 14, 0.55)
    cup(ctx, 3.8, 14, 0.55)
    ball(ctx, -4, 20, 2.7)
    ball(ctx, 3.6, 20, 2.7)
}

function bottles(ctx: Ctx) {
    alcove(ctx, '#7fd0e8')
    for (const [row, y] of [13, 22.8].entries()) {
        if (!row) rect(ctx, '#7a8ab0', -8, y, 16, 0.9)
        for (const [i, color] of ['#c9594c', '#5f9fd0', '#d9a048', '#5fae98'].entries()) {
            const x = -5.7 + i * 3.8
            const tone = ['#c9594c', '#5f9fd0', '#d9a048', '#5fae98'][(i + row * 2) % 4]!
            fill(ctx, tone, `M${x - 1.3} ${y}v-4.500l.7 -1.200v-1h1.200v1l.7 1.200v4.500Z`)
            rect(ctx, '#ffffff70', x - 0.8, y - 4, 0.5, 3)
            rect(ctx, color, x - 0.7, y - 7.6, 1.4, 0.9)
        }
    }
}

function clock(ctx: Ctx) {
    disc(ctx, '#0b1020', 0, 13.6, 10.4)
    disc(ctx, '#8795bd', 0, 13, 10.2)
    disc(ctx, '#38466e', 0, 13, 8.9)
    disc(ctx, '#d9e4ee', 0, 13, 7.9)
    disc(ctx, '#b9cbdc', 0, 14, 6.8)
    for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        const r = i % 3 ? 6.7 : 5.8
        line(
            ctx,
            '#28345a',
            `M${Math.sin(a) * r} ${13 - Math.cos(a) * r}L${Math.sin(a) * 7.2} ${13 - Math.cos(a) * 7.2}`,
            i % 3 ? 0.5 : 1,
        )
    }
    line(ctx, '#28345a', 'M0 13L-1.800 8.500M0 13L-.6 6.800', 1)
    line(ctx, '#c9493c', 'M.4 15L-.8 6.500', 0.5)
    disc(ctx, '#c9493c', 0, 13, 0.9)
    line(ctx, '#ffffffa0', 'M-5.500 9.500Q-3.500 6.500 0 6', 0.9)
}

function jersey(ctx: Ctx) {
    frame(ctx, '#d9d0bc')
    fill(
        ctx,
        '#b03f42',
        'M-5.500 5.500L-3 4.200Q-3 7.500 0 7.500Q3 7.500 3 4.200L5.500 5.500V9Q4.500 10 5 11.500V20H-5V11.500Q-4.500 10 -5.500 9Z',
    )
    line(ctx, '#f3dfbf', 'M-3 4.200Q-3 7.500 0 7.500Q3 7.500 3 4.200M-5 19H5', 0.8)
    ctx.textAlign = 'center'
    lettering(ctx, '#f7e9d2', '01', 0, 16.6, 7.6, 9)
}

function portrait(ctx: Ctx) {
    frame(ctx, '#5f86b4')
    fill(ctx, '#3f6694', 'M-8 15Q0 11 8 15V20H-8Z')
    fill(ctx, '#e6ded0', 'M-4.600 20Q-4.500 15.500 0 15.500Q4.500 15.500 4.600 20Z')
    fill(ctx, '#efe8da', 'M-2.600 8.500Q0 6.500 2.600 8.500L1.800 14.500Q0 17 -1.800 14.500Z')
    line(
        ctx,
        '#b88f55',
        'M-2 8Q-5.500 5 -5.800 9Q-5.800 11.500 -4 11.500M2 8Q5.500 5 5.800 9Q5.800 11.500 4 11.500',
        1.7,
    )
    line(ctx, '#3f68b4', 'M-2.500 9.200H2.500', 1.2)
    for (const x of [-1.1, 1.1]) disc(ctx, '#241a20', x, 11.4, 0.45)
    line(ctx, '#241a20', 'M-.6 14.200H.6M0 15.500V17.500', 0.5)
}

function hearth(ctx: Ctx) {
    alcove(ctx, '#ff9a4a')
    for (const [x, tall] of [
        [-5, 7],
        [-1.8, 10],
        [1.8, 8],
        [5, 5.5],
    ] as const) {
        rect(ctx, '#e4d3b2', x - 1, 23 - tall, 2, tall)
        rect(ctx, '#b89c74', x + 0.3, 23 - tall, 0.7, tall)
        fill(ctx, '#ffb04a', `M${x} ${18.5 - tall}q2 3 0 4.200q-2 -1.200 0 -4.200Z`)
        disc(ctx, '#fff0b8', x, 21.8 - tall, 0.6)
    }
}

function locker(ctx: Ctx) {
    rect(ctx, '#0b1020', -11, 1.4, 22, 22.6)
    for (const x of [-10, 0.4]) {
        ctx.fillStyle = vGradient(ctx, 2, 23, [
            [0, '#5a6c9a'],
            [1, '#34436a'],
        ])
        ctx.fillRect(x, 2.2, 9.6, 21)
        line(ctx, '#8fa2d0', `M${x + 0.4} 23V2.600H${x + 9.2}`, 0.6)
        line(
            ctx,
            '#1b2544',
            `M${x + 2.4} 5.500h4.800M${x + 2.4} 7.300h4.800M${x + 2.4} 9.100h4.800M${x + 2.4} 19.500h4.800`,
            0.8,
        )
        rect(ctx, '#d9a45c', x + 7.2, 13, 1.1, 2.6)
    }
    rect(ctx, '#d9d0bc', 2.6, 11.4, 3.6, 3)
    line(ctx, '#b03f42', 'M3.300 12.500h2.200M3.300 13.500h1.400', 0.4)
}

function alcove(ctx: Ctx, light: string) {
    fill(ctx, '#0b0f1c', 'M-10.800 25V9Q-10.800 -.6 0 -.6Q10.800 -.6 10.800 9V25Z')
    line(ctx, '#7c88a8', 'M-10 24.500V9Q-10 0 0 0Q10 0 10 9V24.500', 1.5)
    line(
        ctx,
        '#0b0f1c',
        'M-10.800 16h1.700M9.100 16h1.700M-10.800 9h1.700M9.100 9h1.700M-6 2.500l-1 -1.300M6 2.500l1 -1.300M0 .8V-.7',
        0.6,
    )
    fill(ctx, '#211822', ARCH)
    ctx.save()
    ctx.clip(new Path2D(ARCH))
    ctx.fillStyle = radial(ctx, 0, 6, 17, [
        [0, `${light}b0`],
        [0.5, `${light}50`],
        [1, `${light}10`],
    ])
    ctx.fillRect(-9, 0, 18, 24)
    ctx.restore()
    rect(ctx, '#c98f50', -11, 23.4, 22, 1.8)
    rect(ctx, '#ffdfa8', -11, 23.4, 22, 0.5)
}

function frame(ctx: Ctx, ground: string) {
    rect(ctx, '#0b0f1c', -11.4, 1.6, 22.8, 21.8)
    line(ctx, '#a9763c', FRAME, 2)
    line(ctx, '#f0c987', 'M-11.200 21.500V1.300H11', 0.6)
    rect(ctx, ground, -8.6, 3.8, 17.2, 16.4)
    fill(ctx, '#ffffff28', 'M-8.600 14L1 3.800H5L-8.600 18.500Z')
}

function cup(ctx: Ctx, x: number, y: number, s: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    rect(ctx, '#4a3024', -4, -2.6, 8, 2.6)
    line(
        ctx,
        '#d9a03c',
        'M-4 -14Q-8 -14 -7 -10.500Q-6 -8 -3 -8M4 -14Q8 -14 7 -10.500Q6 -8 3 -8',
        1.1,
    )
    fill(
        ctx,
        '#e8b44a',
        'M-4.800 -16H4.800Q4.800 -8 1 -6.500V-4L3 -2.600H-3L-1 -4V-6.500Q-4.800 -8 -4.800 -16Z',
    )
    fill(ctx, '#fff0b8', 'M-3.500 -15H-2Q-2 -10 -1 -8.500Q-3.500 -10 -3.500 -15Z')
    fill(ctx, '#a8702a', 'M2.500 -15.500H4.500Q4.500 -9 1 -7.200Q2.800 -10 2.500 -15.500Z')
    rect(ctx, '#ffe9a4', -5.2, -16.6, 10.4, 1.2)
    ctx.restore()
}

function ball(ctx: Ctx, x: number, y: number, r: number) {
    disc(ctx, '#c4642c', x, y, r)
    line(ctx, '#3c1a12', circle(x, y, r) + ballSeams(x, y, r), 0.45)
}
