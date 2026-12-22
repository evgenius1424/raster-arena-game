import { createRandom } from '../../core/random'
import { disc, fill, radial, rect, shade } from '../canvas'
import { P } from './palette'

type Ctx = CanvasRenderingContext2D

const CORD = '#8d6a45'
const MOSS = '#56793d'
const CLAY = '#e9e1d2'
const CLAY_SHADE = '#c4b9a6'
const GLAZE = '#dbe2e2'
const COBALT = '#2f5a9c'

interface Leaves {
    dark: string
    mid: string
    light: string
}

export const HANGING = [
    {
        width: 34,
        length: 31,
        weight: 0.55,
        paint(c: Ctx) {
            rect(c, CORD, 16.7, 0, 0.6, 14)
            for (let i = 0; i < 9; i++) {
                c.save()
                c.translate(17, 18)
                c.rotate(-Math.PI + (i * Math.PI) / 8)
                fill(c, i % 2 ? '#e0b26c' : '#f1cf90', 'M2 -1 L12 -2.2 Q15.6 0 12 2.2 L2 1Z')
                rect(c, '#a8753a', 4, -0.25, 8, 0.5)
                c.restore()
            }
            fill(c, '#f1cf90', 'M12 18 Q17 14 22 18 Q21 25 17 30 Q13 25 12 18Z')
            fill(c, '#d9a55c', 'M17 15.6 Q22 17 21.6 20 Q20 26 17 30Z')
            disc(c, '#f1cf90', 17, 14.6, 2.6)
            disc(c, P.ink, 18, 14.2, 0.6)
        },
    },
    {
        width: 26,
        length: 32,
        weight: 0.7,
        paint(c: Ctx) {
            for (const [x, y] of [
                [8, 17],
                [18, 20],
            ] as const) {
                c.strokeStyle = CORD
                c.lineWidth = 0.9
                c.stroke(new Path2D(`M13 0 Q12 8 ${x} ${y - 6}`))
                const shoe = `M${x - 4} ${y - 7} H${x + 3.4} L${x + 4} ${y + 2} Q${x + 5} ${y + 10} ${x} ${y + 11} Q${x - 5} ${y + 10} ${x - 4.4} ${y + 2}Z`
                fill(c, P.bast, shoe)
                c.save()
                c.clip(new Path2D(shoe))
                c.strokeStyle = P.bastDark
                c.lineWidth = 0.8
                for (let i = -14; i < 20; i += 3.4)
                    c.stroke(
                        new Path2D(`M${x - 6} ${y - 8 + i} l14 9 M${x + 6} ${y - 8 + i} l-14 9`),
                    )
                c.restore()
                rect(c, '#6b4a22', x - 3, y - 6, 5.6, 4)
            }
        },
    },
]

export function birch(ctx: Ctx, x: number, y: number) {
    const rng = createRandom(0x9a1 ^ (x * 7 + y))
    const trunk = `M${x - 3.6} ${y} Q${x - 1} ${y - 26} ${x - 3} ${y - 54} H${x + 0.6} Q${x + 3} ${y - 26} ${x + 3.4} ${y}Z`
    ctx.strokeStyle = '#b9b0a4'
    ctx.lineWidth = 1.5
    ctx.stroke(
        new Path2D(
            `M${x - 1} ${y - 30} Q${x - 9} ${y - 36} ${x - 14} ${y - 45} M${x} ${y - 38} Q${x + 8} ${y - 42} ${x + 13} ${y - 51}`,
        ),
    )
    fill(ctx, '#cfc8bb', trunk)
    ctx.save()
    ctx.clip(new Path2D(trunk))
    rect(ctx, '#958d86', x + 1, y - 56, 4, 56)
    for (let i = 0; i < 13; i++)
        rect(
            ctx,
            '#322a2c',
            x - 4 + rng() * 6,
            y - 3 - i * 4 - rng() * 2,
            1.6 + rng() * 2.6,
            0.8 + rng() * 0.7,
        )
    ctx.restore()
    const leaves = { dark: '#6a4a16', mid: '#a8761f', light: '#dca43a' }
    for (const [dx, dy, size, turn] of [
        [-15, 48, 9, -0.5],
        [14, 54, 9, 0.5],
        [-8, 58, 9, -0.2],
        [6, 62, 10, 0.2],
        [-2, 52, 8, 0],
    ] as const)
        leafFan(ctx, x + dx, y - dy, size, turn, leaves)
}

export function leshy(ctx: Ctx, x: number, y: number) {
    const bark = '#4d3626'
    ctx.strokeStyle = bark
    ctx.lineWidth = 3
    ctx.stroke(
        new Path2D(
            `M${x - 8} ${y - 26} Q${x - 18} ${y - 32} ${x - 19} ${y - 44} M${x - 17} ${y - 34} l-7 -4 M${x + 8} ${y - 28} Q${x + 17} ${y - 34} ${x + 16} ${y - 48} M${x + 16} ${y - 38} l7 -5`,
        ),
    )
    fill(
        ctx,
        bark,
        `M${x - 17} ${y} Q${x - 10} ${y - 4} ${x - 10} ${y - 16} L${x - 11} ${y - 36} L${x - 5} ${y - 32} L${x - 1} ${y - 39} L${x + 4} ${y - 33} L${x + 11} ${y - 38} L${x + 10} ${y - 16} Q${x + 11} ${y - 4} ${x + 18} ${y}Z`,
    )
    ctx.strokeStyle = '#7a5a3a'
    ctx.lineWidth = 0.9
    ctx.stroke(
        new Path2D(
            `M${x - 8} ${y - 33} V${y - 26} M${x + 8} ${y - 34} V${y - 27} M${x - 6} ${y - 4} Q${x - 5} ${y - 9} ${x - 7} ${y - 12} M${x + 7} ${y - 3} Q${x + 5} ${y - 8} ${x + 7} ${y - 13}`,
        ),
    )
    for (const k of [-1, 1]) {
        ctx.fillStyle = radial(ctx, x + k * 4.4, y - 24, 8, [
            [0, '#c9ff7a70'],
            [1, '#c9ff7a00'],
        ])
        ctx.fillRect(x + k * 4.4 - 8, y - 32, 16, 16)
        disc(ctx, '#1b120e', x + k * 4.4, y - 24, 3)
        disc(ctx, '#c6f06c', x + k * 4.4, y - 24, 1.8)
        disc(ctx, '#1b120e', x + k * 4.4 + 0.5, y - 24, 0.7)
    }
    fill(
        ctx,
        '#6b4a30',
        `M${x - 1.8} ${y - 24} L${x + 1.8} ${y - 24} L${x + 3} ${y - 16} H${x - 2.6}Z`,
    )
    for (const [dx, length] of [
        [-7, 8],
        [-4, 12],
        [-1, 14],
        [2, 14],
        [5, 11],
        [8, 7],
    ] as const)
        fill(
            ctx,
            dx % 2 ? MOSS : shade(MOSS, -0.22),
            `M${x + dx - 2} ${y - 15} h3.6 l-1 ${length}Z`,
        )
    fill(
        ctx,
        MOSS,
        `M${x - 9} ${y - 28.6} q4 -3 8 .4 l-1 1.4 q-3 -2 -7 0Z M${x + 1} ${y - 28.2} q4 -3.4 8 -.4 l-1 1.8 q-3 -2 -6 0Z`,
    )
    for (const [dx, dy, turn] of [
        [-20, 46, -0.4],
        [16, 50, 0.3],
        [-25, 39, -1],
        [24, 44, 1],
    ] as const)
        leafFan(ctx, x + dx, y - dy, 5.4, turn, {
            dark: '#24402a',
            mid: '#3f6b3c',
            light: '#7fa658',
        })
    toadstool(ctx, x + 15, y, 0.6)
}

export function toyHorse(ctx: Ctx, x: number, y: number) {
    shadow(ctx, x, y, 17)
    fill(
        ctx,
        CLAY,
        `M${x - 13} ${y} L${x - 12} ${y - 16} Q${x - 12} ${y - 24} ${x - 3} ${y - 23} Q${x + 3} ${y - 23} ${x + 4} ${y - 32} Q${x + 5} ${y - 41} ${x + 11} ${y - 42} L${x + 12} ${y - 45} L${x + 14.6} ${y - 41} L${x + 20} ${y - 36} Q${x + 20} ${y - 32.6} ${x + 16} ${y - 33} L${x + 12.6} ${y - 34} Q${x + 13} ${y - 24} ${x + 11} ${y - 16} L${x + 12} ${y} H${x + 5} L${x + 4} ${y - 12} H${x - 5} L${x - 6} ${y}Z`,
    )
    fill(
        ctx,
        CLAY_SHADE,
        `M${x - 6} ${y} L${x - 5} ${y - 12} H${x + 4} L${x + 5} ${y} L${x + 3} ${y - 9} H${x - 4}Z`,
    )
    ctx.strokeStyle = '#e0922e'
    ctx.lineWidth = 3
    ctx.stroke(
        new Path2D(
            `M${x + 10} ${y - 42} Q${x + 3} ${y - 38} ${x + 2} ${y - 26} M${x - 11} ${y - 21} Q${x - 18} ${y - 19} ${x - 17} ${y - 8}`,
        ),
    )
    for (const [dx, dy, color] of [
        [-8, 17, '#c8402f'],
        [-1, 18, '#2f6fae'],
        [6, 19, '#c8402f'],
        [8.6, 28, '#3f8a5a'],
    ] as const)
        spot(ctx, x + dx, y - dy, 2.4, color)
    for (const [from, to] of [
        [-12.6, -6],
        [5, 11.8],
    ] as const)
        for (const dy of [4, 8]) rect(ctx, '#c8402f', x + from, y - dy, to - from, 1.4)
    disc(ctx, P.ink, x + 14, y - 38, 0.9)
}

export function toyLady(ctx: Ctx, x: number, y: number) {
    shadow(ctx, x, y, 15)
    fill(
        ctx,
        CLAY,
        `M${x - 14} ${y} Q${x - 12} ${y - 18} ${x - 4} ${y - 25} H${x + 4} Q${x + 12} ${y - 18} ${x + 14} ${y}Z`,
    )
    for (const [row, color] of ['#c8402f', '#2f6fae', '#e0922e'].entries())
        for (let i = -1; i <= 1; i++)
            spot(ctx, x + i * (8 - row * 2.2), y - 5 - row * 6.4, 2.1 - row * 0.3, color)
    rect(ctx, '#3f8a5a', x - 13.6, y - 1.8, 27.2, 1.8)
    fill(
        ctx,
        '#c8402f',
        `M${x - 5} ${y - 24} Q${x - 6} ${y - 34} ${x} ${y - 35} Q${x + 6} ${y - 34} ${x + 5} ${y - 24}Z`,
    )
    ctx.strokeStyle = '#c8402f'
    ctx.lineWidth = 3
    ctx.stroke(
        new Path2D(
            `M${x - 4} ${y - 32} Q${x - 13} ${y - 29} ${x - 7} ${y - 23} M${x + 4} ${y - 32} Q${x + 13} ${y - 29} ${x + 7} ${y - 23}`,
        ),
    )
    disc(ctx, CLAY, x, y - 39, 5)
    fill(
        ctx,
        '#e0922e',
        `M${x - 7} ${y - 41} Q${x - 6} ${y - 50} ${x} ${y - 50.6} Q${x + 6} ${y - 50} ${x + 7} ${y - 41} Q${x} ${y - 45} ${x - 7} ${y - 41}Z`,
    )
    for (const side of [-1, 1]) {
        disc(ctx, '#e58a72', x + side * 2.6, y - 37.4, 1.2)
        disc(ctx, P.ink, x + side * 1.8, y - 39.6, 0.6)
    }
}

export function gzhelTeapot(ctx: Ctx, x: number, y: number) {
    shadow(ctx, x, y, 14)
    ctx.strokeStyle = GLAZE
    ctx.lineWidth = 3
    ctx.stroke(new Path2D(`M${x + 9} ${y - 18} Q${x + 21} ${y - 20} ${x + 11} ${y - 6}`))
    fill(
        ctx,
        GLAZE,
        `M${x - 9} ${y - 9} Q${x - 15} ${y - 12} ${x - 16} ${y - 22} L${x - 20} ${y - 23} Q${x - 20} ${y - 8} ${x - 8} ${y - 4}Z`,
    )
    fill(
        ctx,
        GLAZE,
        `M${x - 7} ${y} L${x - 6} ${y - 2} Q${x - 14} ${y - 8} ${x - 9} ${y - 17} Q${x - 5} ${y - 22} ${x} ${y - 22} Q${x + 5} ${y - 22} ${x + 9} ${y - 17} Q${x + 14} ${y - 8} ${x + 6} ${y - 2} L${x + 7} ${y}Z`,
    )
    fill(
        ctx,
        COBALT,
        `M${x - 7} ${y - 20} Q${x} ${y - 27} ${x + 7} ${y - 20} Q${x} ${y - 22} ${x - 7} ${y - 20}Z`,
    )
    disc(ctx, COBALT, x, y - 26, 1.7)
    for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5 - Math.PI / 2
        disc(ctx, COBALT, x + Math.cos(angle) * 2.6, y - 11 + Math.sin(angle) * 2.6, 1.9)
    }
    disc(ctx, GLAZE, x, y - 11, 1.3)
    for (const side of [-1, 1])
        fill(
            ctx,
            '#7297c4',
            `M${x + side * 5} ${y - 10} Q${x + side * 7} ${y - 15} ${x + side * 10} ${y - 13} Q${x + side * 9} ${y - 9} ${x + side * 5} ${y - 10}Z`,
        )
    rect(ctx, COBALT, x - 7, y - 1.4, 14, 1.4)
}

export function toadstools(ctx: Ctx, x: number, y: number) {
    ctx.fillStyle = radial(ctx, x, y - 14, 26, [
        [0, '#ff7a4830'],
        [1, '#ff7a4800'],
    ])
    ctx.fillRect(x - 26, y - 40, 52, 40)
    toadstool(ctx, x - 11, y, 0.8)
    toadstool(ctx, x + 2, y, 1.3)
    toadstool(ctx, x + 14, y, 0.65)
}

export function leafFan(
    ctx: Ctx,
    x: number,
    y: number,
    size: number,
    turn: number,
    { dark, mid, light }: Leaves,
) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    disc(ctx, dark, 0, 0, size * 0.72)
    for (const [ring, color] of [mid, light].entries()) {
        const reach = size * (1 - ring * 0.34)
        const count = 7 - ring * 2
        for (let i = 0; i < count; i++) {
            const angle = -Math.PI * 0.5 + (i / (count - 1) - 0.5) * Math.PI * (1.25 - ring * 0.25)
            ctx.save()
            ctx.rotate(angle)
            fill(
                ctx,
                color,
                `M${reach * 0.2} 0 Q${reach * 0.62} ${-reach * 0.24} ${reach} 0 Q${reach * 0.62} ${reach * 0.24} ${reach * 0.2} 0Z`,
            )
            ctx.restore()
        }
    }
    ctx.restore()
}

function toadstool(ctx: Ctx, x: number, y: number, k: number) {
    fill(
        ctx,
        '#d9cdb6',
        `M${x - 2.6 * k} ${y} L${x - 1.8 * k} ${y - 13 * k} H${x + 1.8 * k} L${x + 2.8 * k} ${y}Z`,
    )
    fill(
        ctx,
        '#f3ead6',
        `M${x - 4 * k} ${y - 9 * k} Q${x} ${y - 7 * k} ${x + 4 * k} ${y - 9 * k} L${x + 2 * k} ${y - 12 * k} H${x - 2 * k}Z`,
    )
    fill(
        ctx,
        '#b5322a',
        `M${x - 9 * k} ${y - 12 * k} Q${x - 7 * k} ${y - 21 * k} ${x} ${y - 21 * k} Q${x + 7 * k} ${y - 21 * k} ${x + 9 * k} ${y - 12 * k} Q${x} ${y - 9.6 * k} ${x - 9 * k} ${y - 12 * k}Z`,
    )
    for (const [dx, dy, r] of [
        [-4.6, 14, 1.2],
        [-1, 17.6, 1.4],
        [3.4, 15, 1.3],
        [6.4, 13, 0.8],
        [-0.6, 13, 0.9],
    ] as const)
        disc(ctx, '#f0e2c8', x + dx * k, y - dy * k, r * k)
}

function shadow(ctx: Ctx, x: number, y: number, half: number) {
    ctx.fillStyle = '#10181c40'
    ctx.beginPath()
    ctx.ellipse(x, y, half, 1.6, 0, 0, Math.PI * 2)
    ctx.fill()
}

function spot(ctx: Ctx, x: number, y: number, r: number, color: string) {
    disc(ctx, color, x, y, r)
    disc(ctx, CLAY, x, y, r * 0.5)
    disc(ctx, '#e0a83c', x, y, r * 0.3)
}
