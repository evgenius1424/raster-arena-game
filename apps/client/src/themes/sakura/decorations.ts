import { createRandom } from '../../core/random'
import { disc, fill, radial, rect, shade } from '../canvas'
import { blossom } from './landscape'

type Ctx = CanvasRenderingContext2D

const CORD = '#6a4a52'
const STONE = '#7d84a0'
const STONE_DARK = '#5c6382'
const STONE_LIT = '#a9aec4'
const TRUNK = '#5b4152'

export const HANGING = [
    {
        width: 40,
        length: 23,
        weight: 1,
        cable: true,
        paint(c: Ctx) {
            rect(c, '#6b4a45', 0, 1, 40, 2.4)
            for (let i = 0; i < 4; i++) {
                const x = 1.4 + i * 9.4
                fill(c, '#46588e', `M${x} 3 H${x + 8.8} V21 Q${x + 4.4} 22.8 ${x} 21Z`)
                rect(c, '#6478ae', x, 3, 1.4, 17.6)
            }
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI / 2 + (i * Math.PI * 2) / 5
                disc(c, '#f1dfe2', 20 + Math.cos(a) * 3.6, 12.4 + Math.sin(a) * 3.6, 2.5)
            }
            disc(c, '#46588e', 20, 12.4, 1.3)
        },
    },
    {
        width: 26,
        length: 34,
        weight: 0.75,
        paint(c: Ctx) {
            const rng = createRandom(0x5a1)
            c.strokeStyle = TRUNK
            c.lineWidth = 1.8
            c.stroke(new Path2D('M2 1 Q13 5 24 1'))
            for (const [x, length] of [
                [6, 20],
                [13, 31],
                [20, 23],
            ] as const) {
                for (let y = 3; y < length; y += 1.7) {
                    const half = 3.4 * (1 - y / (length + 2)) + 0.5
                    for (let k = 0; k < 2; k++)
                        disc(
                            c,
                            ['#8a76bb', '#a994d2', '#cbbce6'][Math.floor(rng() * 3)]!,
                            x + (rng() - 0.5) * 2 * half,
                            y,
                            1.5,
                        )
                }
            }
            for (const x of [4, 10, 16, 22])
                fill(c, '#7d9a68', `M${x} 1 q3 1 3.4 5 q-4 -1 -3.4 -5Z`)
        },
    },
    {
        width: 14,
        length: 32,
        weight: 0.6,
        paint(c: Ctx) {
            rect(c, CORD, 6.6, 0, 0.8, 21)
            c.fillStyle = radial(c, 5, 6, 9, [
                [0, '#ffffffe6'],
                [0.5, '#b9e0e6d0'],
                [1, '#7fb4c8d0'],
            ])
            c.fill(new Path2D('M2.6 11.6 Q0.6 3.6 7 3.4 Q13.4 3.6 11.4 11.6Z'))
            fill(c, '#d6697f', 'M4 8.6 q2.6 -2.6 4 0 l2 -1.4 v2.8 l-2 -1.2 q-1.8 2 -4 -.2Z')
            disc(c, '#c99a4c', 7, 13.4, 1.1)
            rect(c, '#f6ecdc', 5, 19, 4, 12.4)
            rect(c, '#d98aa4', 5, 22, 4, 2.4)
        },
    },
    {
        width: 18,
        length: 33,
        weight: 0.85,
        paint(c: Ctx) {
            rect(c, CORD, 8.6, 0, 0.8, 5)
            c.fillStyle = radial(c, 6.6, 9, 11, [
                [0, '#e8788b'],
                [1, '#93375a'],
            ])
            c.beginPath()
            c.arc(9, 12, 7, 0, Math.PI * 2)
            c.fill()
            c.strokeStyle = '#efd08e'
            c.lineWidth = 0.9
            c.stroke(
                new Path2D(
                    'M2.4 10 Q9 16 15.6 10 M2.4 14 Q9 8 15.6 14 M9 5 V19 M5 6.4 Q11 12 5 17.6 M13 6.4 Q7 12 13 17.6',
                ),
            )
            rect(c, '#c99a4c', 7.6, 19, 2.8, 2)
            for (let i = 0; i < 4; i++) rect(c, '#b34a66', 6.8 + i * 1.2, 21, 0.8, 10 + (i % 2))
        },
    },
    {
        width: 16,
        length: 36,
        weight: 0.55,
        paint(c: Ctx) {
            rect(c, CORD, 7.7, 0, 0.6, 32)
            for (const [i, color] of ['#e7a0b4', '#8fa8d6', '#efe6d8', '#d9b566'].entries()) {
                const y = 6 + i * 8.4
                fill(c, color, `M8 ${y} L1.4 ${y - 4} L6 ${y + 3}Z`)
                fill(c, shade(color, -0.2), `M8 ${y} L14.6 ${y - 4} L10 ${y + 3}Z`)
                fill(c, shade(color, 0.3), `M8 ${y} L5.4 ${y + 3} L10.6 ${y + 3}Z`)
            }
        },
    },
]

export function stoneLantern(ctx: Ctx, x: number, y: number) {
    ctx.fillStyle = radial(ctx, x, y - 27, 24, [
        [0, '#ffe0a076'],
        [1, '#ffd08a00'],
    ])
    ctx.fillRect(x - 24, y - 51, 48, 48)
    fill(ctx, STONE_DARK, `M${x - 11} ${y} L${x - 9} ${y - 5} H${x + 9} L${x + 11} ${y}Z`)
    fill(ctx, STONE, `M${x - 3.4} ${y - 5} L${x - 2.6} ${y - 18} H${x + 2.6} L${x + 3.4} ${y - 5}Z`)
    fill(ctx, STONE_DARK, `M${x - 5} ${y - 18} L${x - 9} ${y - 22} H${x + 9} L${x + 5} ${y - 18}Z`)
    rect(ctx, STONE, x - 6, y - 32, 12, 10)
    rect(ctx, '#ffe3a6', x - 3.2, y - 30, 6.4, 6.6)
    rect(ctx, STONE_DARK, x - 0.5, y - 30, 1, 6.6)
    fill(
        ctx,
        STONE_DARK,
        `M${x - 14} ${y - 31} Q${x - 5} ${y - 34} ${x - 3} ${y - 40} H${x + 3} Q${x + 5} ${y - 34} ${x + 14} ${y - 31} L${x + 12} ${y - 29.6} H${x - 12}Z`,
    )
    rect(ctx, STONE_LIT, x - 11.4, y - 31.6, 22.8, 1)
    disc(ctx, STONE, x, y - 42, 2.4)
    rect(ctx, '#8da273', x - 11, y - 1.8, 8, 1.8)
}

export function cherryTree(ctx: Ctx, x: number, y: number) {
    const rng = createRandom(0x5a2 ^ (x * 7 + y))
    ctx.strokeStyle = TRUNK
    for (const [path, width] of [
        [
            `M${x - 2} ${y} Q${x + 5} ${y - 14} ${x - 2} ${y - 27} Q${x - 7} ${y - 36} ${x - 14} ${y - 40}`,
            4.6,
        ],
        [`M${x} ${y - 20} Q${x + 8} ${y - 28} ${x + 17} ${y - 34}`, 2.8],
        [`M${x - 3} ${y - 28} Q${x} ${y - 38} ${x + 5} ${y - 44}`, 2.2],
    ] as const) {
        ctx.lineWidth = width
        ctx.stroke(new Path2D(path))
    }
    for (const [dx, dy, rx, ry] of [
        [16, 38, 14, 8],
        [-15, 42, 15, 9],
        [2, 51, 17, 9],
    ] as const)
        blossom(ctx, x + dx, y - dy, rx, ry, ['#c983a4', '#e6a9c0', '#f8d4de'], rng)
}

export function bambooGrove(ctx: Ctx, x: number, y: number) {
    for (const [dx, height, color] of [
        [-15, 54, '#90a37f'],
        [-7, 66, '#a3b187'],
        [2, 58, '#8a9d78'],
        [11, 69, '#a3b187'],
        [18, 50, '#90a37f'],
    ] as const) {
        const at = x + dx
        rect(ctx, color, at - 1.6, y - height, 3.2, height)
        rect(ctx, shade(color, 0.3), at - 1, y - height, 0.8, height)
        for (let k = 9; k < height; k += 11) rect(ctx, shade(color, -0.32), at - 2, y - k, 4, 1)
        for (const [side, k] of [
            [1, 0.95],
            [-1, 0.82],
            [1, 0.62],
        ] as const) {
            const top = y - height * k
            const leaf = shade(color, side > 0 ? -0.14 : -0.24)
            fill(
                ctx,
                leaf,
                `M${at} ${top} q${side * 7} -4 ${side * 13} 2 q${-side * 7} 1.6 ${-side * 13} -2Z`,
            )
            fill(
                ctx,
                leaf,
                `M${at} ${top} q${side * 6} 1 ${side * 9} 8 q${-side * 6} -2 ${-side * 9} -8Z`,
            )
        }
    }
}

export function drum(ctx: Ctx, x: number, y: number) {
    ctx.strokeStyle = '#5f3c42'
    ctx.lineWidth = 2.6
    ctx.stroke(
        new Path2D(
            `M${x - 13} ${y - 1.4} L${x + 7} ${y - 13} M${x + 13} ${y - 1.4} L${x - 7} ${y - 13}`,
        ),
    )
    fill(
        ctx,
        '#9a5648',
        `M${x - 12} ${y - 31} Q${x} ${y - 36} ${x + 12} ${y - 31} Q${x + 16} ${y - 21} ${x + 12} ${y - 11} Q${x} ${y - 6} ${x - 12} ${y - 11} Q${x - 16} ${y - 21} ${x - 12} ${y - 31}Z`,
    )
    disc(ctx, '#6d3d3f', x, y - 21, 11.4)
    disc(ctx, '#ecdcc2', x, y - 21, 9.8)
    disc(ctx, '#dcc6a8', x, y - 21, 4.6)
    for (let i = 0; i < 14; i++)
        disc(
            ctx,
            '#d9b566',
            x + Math.cos(i * 0.449) * 10.7,
            y - 21 + Math.sin(i * 0.449) * 10.7,
            0.8,
        )
}

export function foldingScreen(ctx: Ctx, x: number, y: number) {
    for (let i = 0; i < 4; i++) {
        const left = x - 30 + i * 15
        const lean = i % 2 ? 2.4 : 0
        const panel = `M${left} ${y - 35 + lean} L${left + 15} ${y - 35 + 2.4 - lean} V${y - 2.4 + lean} L${left} ${y - lean}Z`
        fill(ctx, i % 2 ? '#d8bc84' : '#ead3a0', panel)
        ctx.strokeStyle = '#6b4348'
        ctx.lineWidth = 1.3
        ctx.stroke(new Path2D(panel))
    }
    ctx.strokeStyle = '#8b6a5e'
    ctx.lineWidth = 2
    ctx.stroke(
        new Path2D(
            `M${x - 28} ${y - 8} Q${x - 14} ${y - 26} ${x + 2} ${y - 20} T${x + 27} ${y - 28}`,
        ),
    )
    for (const [dx, dy, r] of [
        [-22, 17, 3.4],
        [-12, 24, 4],
        [3, 22, 3.6],
        [13, 20, 3],
        [24, 28, 3.6],
    ] as const) {
        disc(ctx, '#d58ea6', x + dx, y - dy, r)
        disc(ctx, '#f3c6d0', x + dx - 0.8, y - dy - 1, r * 0.6)
    }
}
