import { disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { flame, leaf, line, type Ctx } from './draw'
import { W } from './palette'

const TREE = 'M12 24V14M12 18L8 14M12 17L16 13M12 14Q6.4 12 9 8Q12 4 15 8Q17.6 12 12 14Z'
const STAR = 'M12 6L13.6 12L19 14L13.6 16L12 22L10.4 16L5 14L10.4 12Z'
const MOON = 'M15.6 7.4A7 7 0 1 0 15.6 20.4A8 8 0 0 1 15.6 7.4Z'

export const HANGING = [
    banner('#2c5a4c', TREE),
    chime(28),
    banner('#3a3a78', MOON),
    birdcage(),
    banner('#6a2f44', STAR),
    chime(24),
]

export function lantern(ctx: Ctx, x: number, y: number) {
    line(ctx, '#101a33', `M${x} ${y}v5`, 1.8)
    line(ctx, '#b9c9e2', `M${x} ${y}v5`, 0.7)
    ctx.save()
    ctx.translate(x, y + 5)
    fill(ctx, '#16213d', 'M-5.4 3Q-1 2 0 -1.6Q1 2 5.4 3L4.4 10Q0 16 -4.4 10Z')
    ctx.fillStyle = vGradient(ctx, 3, 13, [
        [0, '#fff3c4'],
        [0.6, '#ffc865'],
        [1, '#d98a3c'],
    ])
    ctx.fill(new Path2D('M-3.8 4H3.8L3.2 9.4Q0 13 -3.2 9.4Z'))
    line(ctx, '#c3d2ea', 'M-5.2 3.2Q-1 2.2 0 -1Q1 2.2 5.2 3.2M-4.2 10Q0 15 4.2 10', 0.8)
    line(ctx, '#3a4a6d', 'M-1.6 4Q-2.4 8 0 12.4M1.6 4Q2.4 8 0 12.4', 0.7)
    disc(ctx, '#c3d2ea', 0, 15, 0.9)
    ctx.restore()
}

export function cauldron(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = radial(ctx, 0, -22, 30, [
        [0, rgba('#7dff9a', 0.24)],
        [1, rgba('#7dff9a', 0)],
    ])
    ctx.fillRect(-30, -52, 60, 52)
    for (const [fx, tall] of [
        [-7, 6],
        [0, 8],
        [7, 6],
    ] as const)
        flame(ctx, 1, fx, 0, tall)
    line(ctx, '#0e1628', 'M-10 -6L-13 0M10 -6L13 0', 2.4)
    ctx.fillStyle = hGradient(ctx, -15, 15, [
        [0, '#5c6a86'],
        [0.35, '#36415a'],
        [1, '#161d30'],
    ])
    ctx.fill(new Path2D('M-13 -22Q-20 -5 -6 -3H6Q20 -5 13 -22Z'))
    line(ctx, '#0e1628', 'M-13 -22Q-20 -5 -6 -3H6Q20 -5 13 -22', 0.9)
    fill(ctx, '#7dff9a', 'M-12 -22Q0 -26 12 -22Q0 -18.6 -12 -22Z')
    line(ctx, '#8b9bb8', 'M-14 -22.4Q0 -27.4 14 -22.4M-14 -21.6Q0 -17 14 -21.6', 1.3)
    for (const [bx, by, r] of [
        [-5, -23, 2],
        [3, -23.6, 2.6],
        [7, -28, 1.4],
        [-1, -31, 1.7],
        [4, -36, 1.1],
    ] as const) {
        disc(ctx, '#9cffb4aa', bx, by, r)
        disc(ctx, '#f0fff2', bx - r * 0.3, by - r * 0.3, r * 0.3)
    }
    line(ctx, '#a9794f', 'M4 -24L15 -40', 1.6)
    ctx.restore()
}

export function lectern(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = radial(ctx, 0, -32, 26, [
        [0, rgba('#b9a0ff', 0.3)],
        [1, rgba('#b9a0ff', 0)],
    ])
    ctx.fillRect(-26, -58, 52, 52)
    fill(ctx, '#2f2029', 'M-9 0L-6 -4H6L9 0Z')
    ctx.fillStyle = hGradient(ctx, -4, 4, [
        [0, '#9a6d49'],
        [1, '#4c3127'],
    ])
    ctx.fill(new Path2D('M-2 -4Q-4 -12 -1.6 -20H1.6Q4 -12 2 -4Z'))
    fill(ctx, '#6b4733', 'M-13 -21L13 -21L10 -17H-10Z')
    fill(ctx, '#4a2f6b', 'M-15 -29L0 -23L15 -29V-24L0 -19L-15 -24Z')
    fill(ctx, '#efe4c8', 'M-14 -31Q-6 -31 0 -25Q6 -31 14 -31V-27Q6 -27 0 -21.6Q-6 -27 -14 -27Z')
    line(ctx, '#a08c68', 'M-11 -29.6Q-6 -29 -2 -25.6M11 -29.6Q6 -29 2 -25.6M0 -25V-22', 0.6)
    for (const [sx, sy, r] of [
        [-6, -37, 1],
        [2, -42, 1.4],
        [8, -36, 0.8],
        [-2, -49, 0.8],
    ] as const)
        line(ctx, '#e2d4ff', `M${sx - r * 2} ${sy}h${r * 4}M${sx} ${sy - r * 2}v${r * 4}`, 0.6)
    ctx.restore()
}

export function mushrooms(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = radial(ctx, 0, -10, 26, [
        [0, rgba('#6fe9ff', 0.3)],
        [1, rgba('#6fe9ff', 0)],
    ])
    ctx.fillRect(-26, -36, 52, 36)
    for (const [mx, tall, size] of [
        [-9, 9, 5],
        [8, 7, 4.4],
        [0, 16, 7.4],
        [14, 4, 2.8],
    ] as const) {
        fill(
            ctx,
            '#c9dff0',
            `M${mx - 1.3} 0Q${mx - 0.6} ${-tall / 2} ${mx - 1} ${-tall}H${mx + 1}Q${mx + 0.8} ${-tall / 2} ${mx + 1.5} 0Z`,
        )
        ctx.fillStyle = vGradient(ctx, -tall - size, -tall + 1, [
            [0, '#b6f4ff'],
            [1, '#2f8fb8'],
        ])
        ctx.fill(
            new Path2D(
                `M${mx - size} ${-tall + 0.8}Q${mx - size * 0.8} ${-tall - size} ${mx} ${-tall - size}Q${mx + size * 0.8} ${-tall - size} ${mx + size} ${-tall + 0.8}Q${mx} ${-tall - 1} ${mx - size} ${-tall + 0.8}Z`,
            ),
        )
        disc(ctx, '#eafdff', mx - size * 0.35, -tall - size * 0.45, size * 0.14)
        disc(ctx, '#eafdff', mx + size * 0.3, -tall - size * 0.55, size * 0.1)
    }
    ctx.restore()
}

export function armillary(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    fill(ctx, '#3b2a2a', 'M-8 0L-5 -5H5L8 0Z')
    line(ctx, '#e0b866', 'M0 -5V-13', 2)
    ctx.translate(0, -25)
    for (const [rx, ry, turn] of [
        [12, 12, 0],
        [12, 4, 0.4],
        [4, 12, 0.4],
        [12, 3.4, -0.7],
    ] as const) {
        ctx.beginPath()
        ctx.ellipse(0, 0, rx, ry, turn, 0, Math.PI * 2)
        ctx.strokeStyle = '#3f2c20'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.strokeStyle = '#e0b866'
        ctx.lineWidth = 1
        ctx.stroke()
    }
    disc(ctx, '#7fb7f2', 0, 0, 3.6)
    disc(ctx, '#e6f4ff', -1, -1.2, 1.1)
    ctx.restore()
}

function banner(color: string, emblem: string) {
    return {
        width: 24,
        length: 40,
        weight: 0.85,
        hem: 22,
        paint(ctx: Ctx) {
            const cloth = 'M3 3H21V33L16.4 30L12 38L7.6 30L3 33Z'
            ctx.fillStyle = hGradient(ctx, 3, 21, [
                [0, shade(color, 0.1)],
                [0.3, shade(color, -0.12)],
                [0.6, shade(color, 0.14)],
                [1, shade(color, -0.35)],
            ])
            ctx.fill(new Path2D(cloth))
            line(ctx, W.goldDark, cloth, 1.6)
            line(ctx, W.gold, cloth, 0.7)
            line(ctx, '#e9d9a6', emblem, 1)
            rect(ctx, '#4a3326', 0, 0, 24, 3)
            rect(ctx, W.gold, 0, 0.4, 24, 0.7)
            for (const at of [1, 23]) disc(ctx, W.gold, at, 1.5, 1.4)
        },
    }
}

function chime(length: number) {
    return {
        width: 22,
        length,
        weight: 0.7,
        paint(ctx: Ctx) {
            line(ctx, '#8fa5c6', 'M11 0V6M3 6H19', 1)
            for (const [i, x] of [4, 8.6, 13.4, 18].entries()) {
                const end = length - 5 - (i % 2) * 5
                line(ctx, '#7f95b6', `M${x} 6V${end - 6}`, 0.4)
                leaf(ctx, x, end - 6, 7, Math.PI / 2, i % 2 ? '#a9d7cb' : '#c6d6ee')
            }
        },
    }
}

function birdcage() {
    return {
        width: 24,
        length: 36,
        weight: 1.1,
        paint(ctx: Ctx) {
            line(ctx, '#c9a35a', 'M12 0V7', 1)
            fill(ctx, '#d9dfec', 'M8.4 30V22Q8.4 18 12 18Q15.6 18 15.6 22V30Q12 32 8.4 30Z')
            fill(ctx, '#aeb8cf', 'M8.4 23Q7.4 27 9.4 30L10.4 24ZM15.6 23Q16.6 27 14.6 30L13.6 24Z')
            for (const x of [10.6, 13.4]) {
                disc(ctx, '#ffd36a', x, 21.6, 1.2)
                disc(ctx, '#141b30', x, 21.6, 0.6)
            }
            fill(ctx, '#d99a3c', 'M12 22.4L11.4 23.6L12 24.6L12.6 23.6Z')
            line(
                ctx,
                '#e0b866',
                'M4 32V16Q4 7 12 7Q20 7 20 16V32M8 32V15Q8 9 12 7Q16 9 16 15V32M12 7V32M4 17H20',
                0.7,
            )
            rect(ctx, '#8a6524', 2.6, 31.6, 18.8, 2.4)
            rect(ctx, '#e0b866', 2.6, 31.6, 18.8, 0.7)
        },
    }
}
