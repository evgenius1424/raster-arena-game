import { disc, fill, rect, stroke, vGradient } from '../canvas'

type Ctx = CanvasRenderingContext2D

export const FURNITURE = [desk, waterCooler, ficus, swivelChair, bin]

export const HANGING = [
    {
        width: 26,
        length: 36,
        weight: 0.8,
        paint(c: Ctx) {
            stroke(c, 'M13 0V9M4 12L13 5L22 12', '#5a5a66', 0.9)
            disc(c, '#3a3a46', 13, 22, 12.4)
            disc(c, '#efe8d8', 13, 22, 10.8)
            for (let i = 0; i < 12; i++) {
                const a = (i * Math.PI) / 6
                const [s, k] = [Math.sin(a), Math.cos(a)]
                stroke(
                    c,
                    `M${13 + s * 9.4} ${22 - k * 9.4}L${13 + s * (i % 3 ? 8.4 : 7.4)} ${22 - k * (i % 3 ? 8.4 : 7.4)}`,
                    '#3a3a46',
                    i % 3 ? 0.7 : 1.3,
                )
            }
            const hour = ((4 + 59 / 60) * Math.PI) / 6
            const minute = (59 * Math.PI) / 30
            stroke(
                c,
                `M13 22L${13 + Math.sin(hour) * 5.6} ${22 - Math.cos(hour) * 5.6}`,
                '#23232e',
                1.9,
            )
            stroke(
                c,
                `M13 22L${13 + Math.sin(minute) * 8.2} ${22 - Math.cos(minute) * 8.2}`,
                '#23232e',
                1.3,
            )
            stroke(c, 'M13 22L17 28', '#d0484a', 0.7)
            disc(c, '#d0484a', 13, 22, 1.1)
        },
    },
    {
        width: 30,
        length: 40,
        weight: 0.8,
        paint(c: Ctx) {
            stroke(c, 'M8 0L5 7M22 0L25 7', '#5a5a66', 0.8)
            rect(c, '#2f2f3a', 2, 6, 26, 33)
            rect(c, '#1c1c25', 4, 8, 22, 29)
            c.fillStyle = vGradient(c, 9, 27, [
                [0, '#7a9aae'],
                [0.6, '#d8b08c'],
                [1, '#4f7280'],
            ])
            c.fillRect(5.4, 9.4, 19.2, 17)
            fill(
                c,
                '#e8c25a',
                'M10 21Q9 17.6 12.4 18.4Q12.6 14.4 15.6 14.6Q18 15 17.6 18Q21 18.6 21 21Q19 23.6 14 23.4Q10.6 23.2 10 21Z',
            )
            fill(c, '#d9763e', 'M17.6 16.4L20.4 17L17.6 17.9Z')
            disc(c, '#1c1c25', 16.2, 16.2, 0.6)
            stroke(c, 'M7 23.6Q15 25 23 23.4', '#a9c8d0', 0.6)
            c.fillStyle = '#efe6d4'
            c.font = '700 6px Georgia, serif'
            c.textAlign = 'center'
            c.fillText('TRY', 15, 33.4)
            rect(c, '#8f8a84', 9, 35, 12, 0.5)
        },
    },
    {
        width: 34,
        length: 22,
        weight: 1,
        paint(c: Ctx) {
            stroke(c, 'M6 0V6M28 0V6', '#6a6a76', 0.9)
            rect(c, '#2f5f52', 1, 6, 32, 13)
            rect(c, '#4f8a76', 1, 6, 32, 0.9)
            c.fillStyle = '#e9f6e6'
            c.font = '700 6.4px "Trebuchet MS", sans-serif'
            c.textAlign = 'center'
            c.fillText('HOME', 14, 14.8)
            stroke(c, 'M24 12.5H30M27.6 10l2.6 2.5l-2.6 2.5', '#e9f6e6', 1.1)
        },
    },
    {
        width: 20,
        length: 34,
        weight: 0.5,
        paint(c: Ctx) {
            stroke(c, 'M10 0Q8 8 6 14M10 0Q11 10 13 19M10 0Q13 5 15.6 9', '#8a8088', 0.6)
            for (const [x, y, r, color] of [
                [5.6, 19, 5, '#b4666a'],
                [15.6, 13, 3.9, '#c9a45c'],
                [13, 25, 5.4, '#5c8a96'],
            ] as const) {
                fill(
                    c,
                    color,
                    `M${x} ${y - r}Q${x + r} ${y - r} ${x + r * 0.9} ${y + r * 0.2}Q${x + r * 0.5} ${y + r * 1.2} ${x} ${y + r * 1.3}Q${x - r * 0.6} ${y + r * 1.2} ${x - r * 0.9} ${y + r * 0.2}Q${x - r} ${y - r} ${x} ${y - r}Z`,
                )
                stroke(c, `M${x - r * 0.5} ${y - r * 0.4}q.6 -1.4 1.8 -1.4`, '#ffffff80', 0.8)
            }
        },
    },
]

function desk(ctx: Ctx, x: number, y: number) {
    rect(ctx, '#5a4438', x - 21, y - 20, 42, 2.6)
    rect(ctx, '#c79c70', x - 21, y - 20, 42, 0.8)
    rect(ctx, '#434a55', x - 19, y - 17.4, 13, 17.4)
    for (const k of [0, 1]) {
        rect(ctx, '#565f6a', x - 18, y - 16.4 + k * 8, 11, 7)
        rect(ctx, '#a4abae', x - 15, y - 13.4 + k * 8, 5, 1.1)
    }
    rect(ctx, '#434a55', x + 17, y - 17.4, 2, 17.4)
    fill(ctx, '#8f897d', `M${x - 9} ${y - 39}H${x + 9}V${y - 23}H${x - 9}Z`)
    fill(ctx, '#7a746a', `M${x - 5} ${y - 23}H${x + 5}L${x + 7} ${y - 20}H${x - 7}Z`)
    rect(ctx, '#2f5648', x - 7, y - 37, 14, 11.6)
    stroke(
        ctx,
        `M${x - 5} ${y - 34}h7M${x - 5} ${y - 31.6}h9M${x - 5} ${y - 29.2}h4`,
        '#9fe0a8',
        0.8,
    )
    rect(ctx, '#d9d2c2', x + 12, y - 25.4, 5, 5.4)
    stroke(ctx, `M${x + 17} ${y - 24.4}q2.4 0 2 2q-.4 1.4 -2 1.2`, '#d9d2c2', 1)
    ctx.fillStyle = '#a5484a'
    ctx.font = '700 3.4px "Trebuchet MS", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('#2', x + 14.5, y - 21.6)
}

function waterCooler(ctx: Ctx, x: number, y: number) {
    rect(ctx, '#8b8c90', x - 7, y - 25, 14, 25)
    rect(ctx, '#a9aaab', x - 7, y - 25, 3, 25)
    rect(ctx, '#3c404a', x - 4, y - 21, 9, 7)
    rect(ctx, '#6fa6cc', x - 3, y - 20, 2, 2.4)
    rect(ctx, '#cc6a62', x + 2, y - 20, 2, 2.4)
    fill(
        ctx,
        '#6a94aecc',
        `M${x - 3} ${y - 25}V${y - 28}Q${x - 7} ${y - 29} ${x - 7} ${y - 32}V${y - 45}Q${x} ${y - 48} ${x + 7} ${y - 45}V${y - 32}Q${x + 7} ${y - 29} ${x + 3} ${y - 28}V${y - 25}Z`,
    )
    stroke(
        ctx,
        `M${x - 6} ${y - 40}Q${x} ${y - 38.6} ${x + 6} ${y - 40}M${x - 5} ${y - 44}V${y - 32}`,
        '#c4dce6',
        0.8,
    )
    disc(ctx, '#c4dce6', x + 2, y - 34, 1)
    disc(ctx, '#c4dce6', x + 3.4, y - 37, 0.7)
}

function ficus(ctx: Ctx, x: number, y: number) {
    fill(ctx, '#7a5a4c', `M${x - 7} ${y - 12}H${x + 7}L${x + 5} ${y}H${x - 5}Z`)
    rect(ctx, '#94705e', x - 8, y - 13, 16, 2.4)
    stroke(
        ctx,
        `M${x} ${y - 13}Q${x - 2} ${y - 24} ${x + 1} ${y - 36}M${x - 0.6} ${y - 22}L${x - 7} ${y - 30}M${x} ${y - 26}L${x + 7} ${y - 33}`,
        '#5a4438',
        1.3,
    )
    for (const [dx, dy, a] of [
        [-7, -30, -0.8],
        [-10, -26, -1.6],
        [-4, -35, -0.4],
        [1, -40, 0],
        [5, -38, 0.6],
        [9, -33, 1.1],
        [10, -28, 1.8],
        [-1, -31, -0.6],
        [4, -31, 0.8],
        [-8, -36, -0.6],
        [-5, -24, -2],
        [5, -24, 2],
    ] as const) {
        ctx.save()
        ctx.translate(x + dx, y + dy)
        ctx.rotate(a)
        fill(ctx, '#4f6f58', 'M0 3Q-3.4 0 0 -6Q3.4 0 0 3Z')
        stroke(ctx, 'M0 2V-4.6', '#86a382', 0.5)
        ctx.restore()
    }
    fill(ctx, '#8c7a4a', `M${x + 9} ${y}q3 -3 6 -1q-2 2 -6 1Z`)
}

function swivelChair(ctx: Ctx, x: number, y: number) {
    stroke(
        ctx,
        `M${x} ${y - 12}V${y - 5}M${x - 8} ${y - 2}L${x} ${y - 5.4}L${x + 8} ${y - 2}`,
        '#6d727e',
        1.7,
    )
    for (const dx of [-8, 0, 8]) disc(ctx, '#23242e', x + dx, y - 1.4, 1.4)
    fill(
        ctx,
        '#3f5660',
        `M${x - 9} ${y - 12}Q${x - 10} ${y - 16} ${x - 6} ${y - 16}H${x + 9}Q${x + 11} ${y - 12} ${x + 8} ${y - 12}Z`,
    )
    fill(
        ctx,
        '#4a6570',
        `M${x - 9} ${y - 18}L${x - 11} ${y - 35}Q${x - 6} ${y - 40} ${x - 4} ${y - 35}L${x - 4} ${y - 18}Z`,
    )
    stroke(
        ctx,
        `M${x - 9.6} ${y - 34}Q${x - 7} ${y - 37} ${x - 5} ${y - 34}M${x - 7} ${y - 18}V${y - 15}`,
        '#8fa9b0',
        0.9,
    )
}

function bin(ctx: Ctx, x: number, y: number) {
    for (const [dx, dy, r] of [
        [-2, -14, 3],
        [3, -14.6, 2.8],
        [10, -2, 2.4],
        [-10, -2.2, 2.6],
    ] as const) {
        disc(ctx, '#c4bbab', x + dx, y + dy, r)
        stroke(
            ctx,
            `M${x + dx - r * 0.6} ${y + dy}l${r * 0.6} ${-r * 0.5}l${r * 0.4} ${r * 0.8}`,
            '#847c74',
            0.6,
        )
    }
    fill(ctx, '#3b3f4a', `M${x - 6.6} ${y - 13}H${x + 6.6}L${x + 5} ${y}H${x - 5}Z`)
    for (let i = -2; i < 3; i++)
        stroke(ctx, `M${x + i * 2.4} ${y - 12}L${x + i * 1.9} ${y - 1}`, '#6b7180', 0.6)
    rect(ctx, '#8a909c', x - 7, y - 13.4, 14, 1.2)
}
