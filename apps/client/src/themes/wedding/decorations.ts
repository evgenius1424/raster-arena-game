import { disc, fill, glow, rect, stroke, vGradient } from '../canvas'

type Ctx = CanvasRenderingContext2D

export const FURNITURE = [hoop, martiniTower, oliveTree, speakers, lounge]

export const HANGING = [
    {
        width: 24,
        length: 30,
        weight: 0.8,
        paint(c: Ctx) {
            stroke(c, 'M12 0V8', '#b9a5a4', 0.9)
            mirrorBall(c, 12, 17, 9)
        },
    },
    {
        width: 26,
        length: 28,
        weight: 0.8,
        paint(c: Ctx) {
            stroke(c, 'M13 0V8', '#8c7468', 1)
            glow(c, 13, 18, 13, '#ffc288', 0.4)
            fill(c, '#a87c56', 'M9 8H17Q25 12 23 22Q13 25 3 22Q1 12 9 8Z')
            for (const bow of [-9, -4.5, 0, 4.5, 9])
                stroke(c, `M13 8Q${13 + bow * 1.3} 13 ${13 + bow} 23`, '#e0b98a', 0.9)
            stroke(c, 'M4 13Q13 15.6 22 13M2.6 18Q13 21 23.4 18', '#6f4c38', 0.8)
            fill(c, '#ffe6bc', 'M8 23Q13 27 18 23Z')
        },
    },
    {
        width: 30,
        length: 34,
        weight: 0.6,
        paint(c: Ctx) {
            stroke(c, 'M15 0V6', '#b9a5a4', 0.9)
            c.strokeStyle = '#d2a55c'
            c.lineWidth = 1.2
            c.beginPath()
            c.arc(15, 18, 12, 0, Math.PI * 2)
            c.stroke()
            for (let i = 0; i < 9; i++) {
                const a = 0.5 + i * 0.22
                const [x, y] = [15 + Math.cos(a) * 12, 18 + Math.sin(a) * 12]
                pampas(c, x, y, a + (i % 2 ? 0.7 : -0.5), 8)
            }
            for (const [x, y, r, color] of [
                [18, 29, 2.8, '#c4557e'],
                [22, 27, 2.3, '#e0a06a'],
                [13.6, 29.6, 2.2, '#f0dfd2'],
            ] as const) {
                disc(c, '#4b2038', x, y + 0.5, r)
                disc(c, color, x, y, r * 0.86)
                disc(c, '#6b2744', x, y, r * 0.3)
            }
        },
    },
]

export function candle(ctx: Ctx, x: number, y: number) {
    fill(ctx, '#d9b08a50', `M${x - 4} ${y}V${y - 11}Q${x} ${y - 12} ${x + 4} ${y - 11}V${y}Z`)
    rect(ctx, '#f0e2d4', x - 2.2, y - 5.4, 4.4, 5)
    fill(
        ctx,
        '#ffe9b4',
        `M${x} ${y - 10}Q${x + 1.7} ${y - 7} ${x} ${y - 5.6}Q${x - 1.7} ${y - 7} ${x} ${y - 10}Z`,
    )
    stroke(ctx, `M${x - 4} ${y}V${y - 11}M${x + 4} ${y}V${y - 11}`, '#ffe9d670', 0.6)
}

function mirrorBall(c: Ctx, x: number, y: number, r: number) {
    disc(c, '#342c42', x, y, r + 0.8)
    disc(c, '#7f7896', x, y, r)
    const tones = ['#5f5a7a', '#9a93b4', '#c9c4dc', '#b48fae', '#7fa3bd', '#f4f0ff']
    for (let row = -3; row <= 3; row++) {
        const dy = (row / 3.6) * r
        const half = Math.sqrt(r * r - dy * dy) - 0.5
        const count = Math.max(2, Math.round(half * 0.9))
        for (let i = 0; i < count; i++) {
            const a = (Math.PI * (i + 0.5)) / count
            const size = (Math.sin(a) * Math.PI * half) / count
            rect(
                c,
                tones[(i * 5 + row * 7 + 28) % tones.length]!,
                x - Math.cos(a) * half - size / 2 + 0.2,
                y + dy - r * 0.12,
                Math.max(0.5, size - 0.5),
                r * 0.24,
            )
        }
    }
    disc(c, '#ffffff', x - r * 0.4, y - r * 0.4, 1)
    rect(c, '#b9a5a4', x - 1.4, y - r - 1.6, 2.8, 2)
}

function hoop(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.82
    ctx.strokeStyle = '#a9824e'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y - 26, 24, 0, Math.PI * 2)
    ctx.stroke()
    rect(ctx, '#7b5c40', x - 14, y - 2.4, 28, 2.4)
    for (let i = 0; i < 13; i++) {
        const a = 1.7 + i * 0.16
        pampas(
            ctx,
            x + Math.cos(a) * 24,
            y - 26 + Math.sin(a) * 24,
            a + (i % 2 ? 0.8 : -0.4),
            11 + (i % 3) * 3,
        )
    }
    for (const [a, r, color] of [
        [1.95, 3.6, '#a84a6c'],
        [2.35, 4.2, '#c98a62'],
        [2.7, 3.4, '#d9c4ba'],
        [3.05, 3.8, '#a84a6c'],
        [3.4, 2.8, '#c98a62'],
    ] as const) {
        const [bx, by] = [x + Math.cos(a) * 23, y - 26 + Math.sin(a) * 23]
        disc(ctx, '#3f2036', bx, by + 0.6, r)
        disc(ctx, color, bx, by, r * 0.88)
        disc(ctx, '#5b2744', bx, by, r * 0.3)
    }
    ctx.restore()
}

function pampas(ctx: Ctx, x: number, y: number, angle: number, length: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    fill(
        ctx,
        '#b99a84',
        `M0 -.4Q${length * 0.5} ${-length * 0.24} ${length} 0Q${length * 0.5} ${length * 0.2} 0 .4Z`,
    )
    stroke(ctx, `M0 0Q${length * 0.5} ${-length * 0.1} ${length * 0.9} 0`, '#e6d0ba', 0.8)
    ctx.restore()
}

function martiniTower(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.84
    for (let i = 0; i < 9; i++)
        rect(ctx, i % 2 ? '#7d6470' : '#8f7480', x - 18 + i * 4, y - 15, 4, 15)
    rect(ctx, '#d9c4bc', x - 20, y - 17, 40, 2.4)
    for (let row = 0; row < 3; row++)
        for (let i = 0; i < 3 - row; i++) {
            const gx = x + (i - (2 - row) / 2) * 11
            const gy = y - 17 - row * 10.4
            stroke(ctx, `M${gx} ${gy}v-5M${gx - 2.6} ${gy - 0.3}h5.2`, '#cbbcc8', 0.8)
            fill(ctx, '#3d2422', `M${gx - 4.8} ${gy - 9.8}H${gx + 4.8}L${gx} ${gy - 4.6}Z`)
            rect(ctx, '#dbb98f', gx - 4.8, gy - 10, 9.6, 1.5)
            disc(ctx, '#3d2422', gx - 0.7, gy - 9.5, 0.6)
            disc(ctx, '#3d2422', gx + 0.8, gy - 9.5, 0.6)
        }
    ctx.restore()
}

function oliveTree(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.84
    stroke(
        ctx,
        `M${x} ${y - 14}Q${x - 3} ${y - 24} ${x + 1} ${y - 33}M${x - 1} ${y - 24}Q${x + 7} ${y - 29} ${x + 8} ${y - 36}`,
        '#6f5a58',
        2,
    )
    for (let i = 0; i < 34; i++) {
        const a = i * 2.4
        const r = Math.sqrt(i / 34) * 14
        const [lx, ly] = [x + 2 + Math.cos(a) * r, y - 41 + Math.sin(a) * r * 0.82]
        disc(ctx, ['#59705f', '#6f8670', '#4b6056'][i % 3]!, lx, ly, 2.8)
        if (i % 3 === 0) stroke(ctx, `M${lx - 2} ${ly + 1}l4 -2`, '#a3b397', 0.8)
        if (i % 7 === 0) disc(ctx, '#3f2f48', lx + 1, ly + 2, 1.2)
    }
    ctx.fillStyle = vGradient(ctx, y - 15, y, [
        [0, '#c08a72'],
        [1, '#84564f'],
    ])
    ctx.fill(new Path2D(`M${x - 10} ${y - 15}H${x + 10}L${x + 7.6} ${y}H${x - 7.6}Z`))
    rect(ctx, '#d3a38a', x - 11, y - 16, 22, 2.6)
    ctx.restore()
}

function speakers(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.86
    for (const [dx, h] of [
        [-15, 34],
        [2, 26],
    ] as const) {
        rect(ctx, '#3a3247', x + dx, y - h, 14, h)
        rect(ctx, '#6b5f7c', x + dx, y - h, 14, 0.9)
        for (const [cy, r] of [
            [y - 7.4, 5.2],
            [y - h + 5.4, 3],
        ] as const) {
            disc(ctx, '#211b2c', x + dx + 7, cy, r)
            disc(ctx, '#584d68', x + dx + 7, cy, r * 0.66)
            disc(ctx, '#2c2438', x + dx + 7, cy, r * 0.28)
        }
    }
    disc(ctx, '#ff7fae', x + 4.4, y - 14.6, 0.8)
    ctx.restore()
}

function lounge(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.84
    fill(
        ctx,
        '#a8695f',
        `M${x - 19} ${y - 3}V${y - 15}Q${x - 19} ${y - 24} ${x - 10} ${y - 24}H${x + 10}Q${x + 19} ${y - 24} ${x + 19} ${y - 15}V${y - 3}Z`,
    )
    for (let i = -2; i <= 2; i++) stroke(ctx, `M${x + i * 6.4} ${y - 23}V${y - 12}`, '#7f4a4b', 0.9)
    fill(
        ctx,
        '#c4877a',
        `M${x - 15} ${y - 3}V${y - 10}Q${x - 15} ${y - 13} ${x - 12} ${y - 13}H${x + 12}Q${x + 15} ${y - 13} ${x + 15} ${y - 10}V${y - 3}Z`,
    )
    fill(ctx, '#e2cfc2', `M${x - 12} ${y - 13}l2 -8l8 1.6l-2 7.4Z`)
    rect(ctx, '#d2a55c', x - 15, y - 3, 2, 3)
    rect(ctx, '#d2a55c', x + 13, y - 3, 2, 3)
    ctx.restore()
}
