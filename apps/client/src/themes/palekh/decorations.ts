import { createRandom } from '../../core/random'
import { disc, fill, radial, rect, shade } from '../canvas'
import { P } from './palette'
import { leafFan } from './scenery'

type Ctx = CanvasRenderingContext2D

const CORD = '#8d6a45'
const LINEN = '#e9dcc4'
const STITCH = '#b5382f'
const MOSS = '#56793d'

export const HANGING = [
    {
        width: 44,
        length: 27,
        weight: 1,
        cable: true,
        paint(c: Ctx) {
            rect(c, '#7a4a2a', 0, 1, 44, 2.4)
            for (const x of [3, 25]) {
                fill(c, LINEN, `M${x} 2 H${x + 16} V24 H${x}Z`)
                rect(c, '#cbb994', x, 2, 2, 22)
                for (const y of [12.4, 21]) rect(c, STITCH, x, y, 16, 1.1)
                for (let i = 0; i < 4; i++) {
                    const at = x + 2 + i * 4
                    fill(c, STITCH, `M${at} 14.4 l1.9 2.6 l-1.9 2.6 l-1.9 -2.6Z`)
                    rect(c, LINEN, at - 0.5, 16.5, 1, 1)
                }
                for (let i = 0; i < 8; i++) rect(c, STITCH, x + 0.6 + i * 2, 24, 0.8, 2.6)
            }
        },
    },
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
        width: 20,
        length: 33,
        weight: 0.9,
        paint(c: Ctx) {
            rect(c, CORD, 9.7, 0, 0.6, 10)
            fill(c, STITCH, 'M10 8 L3 4 L4 10Z M10 8 L17 4 L16 10Z M10 8 L5 16 L8 15Z')
            c.fillStyle = radial(c, 7, 16, 14, [
                [0, '#ffe9a6'],
                [0.5, '#dfa53c'],
                [1, '#8a5a20'],
            ])
            c.fill(new Path2D('M7 11 Q10 8 13 11 Q14 21 18.6 26 H1.4 Q6 21 7 11Z'))
            rect(c, '#8a5a20', 1.4, 25, 17.2, 1.8)
            rect(c, '#fff0bc', 4.6, 21.4, 10.8, 0.8)
            disc(c, '#6d4418', 10, 29, 2)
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
    {
        width: 16,
        length: 34,
        weight: 0.65,
        paint(c: Ctx) {
            rect(c, CORD, 7.7, 0, 0.6, 32)
            c.lineWidth = 2.6
            for (let i = 0; i < 5; i++) {
                const y = 8 + i * 5.2
                for (const [color, lift, width] of [
                    ['#9c5a22', 0.4, 3],
                    ['#dc9a48', 0, 2],
                ] as const) {
                    c.strokeStyle = color
                    c.lineWidth = width
                    c.beginPath()
                    c.ellipse(8 + (i % 2 ? 1.4 : -1.4), y + lift, 4.4, 3.2, 0, 0, Math.PI * 2)
                    c.stroke()
                }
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

export function stove(ctx: Ctx, x: number, y: number) {
    const wall = '#b9ab97'
    rect(ctx, wall, x - 20, y - 30, 40, 30)
    rect(ctx, '#8f8272', x + 14, y - 30, 6, 30)
    rect(ctx, wall, x + 1, y - 56, 13, 27)
    rect(ctx, '#8f8272', x + 10, y - 56, 4, 27)
    rect(ctx, '#d3c6b0', x - 1, y - 58, 17, 3)
    rect(ctx, '#d3c6b0', x - 22, y - 32, 44, 3.4)
    ctx.fillStyle = radial(ctx, x - 5, y - 8, 15, [
        [0, '#ffe08a'],
        [0.4, '#f08a2e'],
        [1, '#4a1712'],
    ])
    ctx.fill(
        new Path2D(
            `M${x - 14} ${y - 5} V${y - 14} Q${x - 5} ${y - 25} ${x + 4} ${y - 14} V${y - 5}Z`,
        ),
    )
    ctx.strokeStyle = STITCH
    ctx.lineWidth = 1.3
    ctx.stroke(
        new Path2D(
            `M${x - 15.4} ${y - 4} V${y - 14.6} Q${x - 5} ${y - 27} ${x + 5.4} ${y - 14.6} V${y - 4}`,
        ),
    )
    for (const [dx, dy] of [
        [11, 21],
        [11, 11],
        [7.4, 41],
        [7.4, 50],
    ] as const) {
        rect(ctx, '#2c7f86', x + dx - 2.8, y - dy - 2.8, 5.6, 5.6)
        fill(ctx, '#e5d8ba', `M${x + dx} ${y - dy - 2} l2 2 l-2 2 l-2 -2Z`)
    }
    fill(
        ctx,
        '#33282a',
        `M${x - 17} ${y - 32} Q${x - 19} ${y - 40} ${x - 14} ${y - 42} H${x - 8} Q${x - 3} ${y - 40} ${x - 5} ${y - 32}Z`,
    )
    rect(ctx, '#5a4a4a', x - 15, y - 43, 8, 1.8)
}

export function waystone(ctx: Ctx, x: number, y: number) {
    const face = `M${x - 14} ${y} L${x - 15} ${y - 24} Q${x - 13} ${y - 37} ${x - 2} ${y - 38} Q${x + 11} ${y - 37} ${x + 13} ${y - 25} L${x + 15} ${y}Z`
    fill(ctx, '#6b7078', face)
    ctx.save()
    ctx.clip(new Path2D(face))
    fill(
        ctx,
        '#4a4e58',
        `M${x + 5} ${y - 40} L${x + 8} ${y - 20} L${x + 4} ${y} H${x + 20} V${y - 40}Z`,
    )
    ctx.restore()
    ctx.strokeStyle = '#d9a44a'
    ctx.lineWidth = 1.1
    ctx.stroke(
        new Path2D(
            `M${x - 3} ${y - 11} V${y - 22} M${x - 3} ${y - 15} Q${x - 10} ${y - 17} ${x - 10} ${y - 25} M${x - 3} ${y - 15} Q${x + 4} ${y - 17} ${x + 4} ${y - 25} M${x - 3} ${y - 22} V${y - 30} M${x - 5} ${y - 28} l2 -2.6 l2 2.6 M${x - 12} ${y - 23} l2 -2.6 l2 2.6 M${x + 2} ${y - 23} l2 -2.6 l2 2.6`,
        ),
    )
    fill(
        ctx,
        MOSS,
        `M${x - 15} ${y - 22} Q${x - 14} ${y - 38} ${x - 1} ${y - 39} Q${x + 6} ${y - 39} ${x + 9} ${y - 35} Q${x} ${y - 37} ${x - 6} ${y - 34} Q${x - 10} ${y - 32} ${x - 11} ${y - 26}Z`,
    )
    for (let i = -16; i < 17; i += 3)
        fill(ctx, MOSS, `M${x + i} ${y} l1 ${-3 - ((i * i) % 5)} l1.6 ${3 + ((i * i) % 5)}Z`)
    ctx.strokeStyle = '#2b2226'
    ctx.lineWidth = 1.2
    disc(ctx, '#2b2226', x + 7, y - 40, 3)
    fill(
        ctx,
        '#2b2226',
        `M${x + 6} ${y - 42} Q${x - 4} ${y - 45} ${x - 9} ${y - 37} L${x - 2} ${y - 37} Q${x + 5} ${y - 36} ${x + 8} ${y - 39}Z M${x + 9.4} ${y - 41} l4 1.2 l-4 1Z`,
    )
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
