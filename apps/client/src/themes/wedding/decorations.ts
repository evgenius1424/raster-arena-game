import { disc, fill, glow, rect, stroke } from '../canvas'

type Ctx = CanvasRenderingContext2D

export const FURNITURE = [flowerArch, champagneTower, gifts, chair]

export const HANGING = [
    {
        width: 26,
        length: 32,
        weight: 0.7,
        paint(c: Ctx) {
            stroke(c, 'M13 0V9', '#e9d3c0', 1)
            const blooms = ['#f3b3c0', '#fbeee4', '#d97f95', '#fbeee4', '#f3b3c0']
            disc(c, '#4c7d57', 13, 18, 9)
            for (let i = 0; i < 16; i++) {
                const a = i * 2.4
                const r = Math.sqrt(i / 16) * 8.4
                bloom(
                    c,
                    13 + Math.cos(a) * r,
                    18 + Math.sin(a) * r,
                    2.7,
                    blooms[i % blooms.length]!,
                )
            }
            stroke(c, 'M11 26Q10 29 11.4 31.4M15 26Q16.4 28.6 15 31.4', '#f3b3c0', 1.4)
        },
    },
    {
        width: 20,
        length: 28,
        weight: 0.9,
        paint(c: Ctx) {
            stroke(c, 'M10 0V7', '#c79a4c', 1)
            glow(c, 10, 17, 10, '#ffca7a', 0.5)
            fill(c, '#ffe2a052', 'M5 11H15L16.4 24H3.6Z')
            stroke(c, 'M5 11H15L16.4 24H3.6ZM10 11V14', '#c79a4c', 1.3)
            fill(c, '#c79a4c', 'M6 11Q6 6.4 10 6.4Q14 6.4 14 11Z')
            rect(c, '#fbeee4', 8.4, 18, 3.2, 5.4)
            fill(c, '#fff3c8', 'M10 12.8Q12 16 10 17.6Q8 16 10 12.8Z')
        },
    },
    {
        width: 34,
        length: 24,
        weight: 0.8,
        paint(c: Ctx) {
            stroke(c, 'M17 0V4', '#f3b3c0', 1.2)
            for (const side of [-1, 1]) {
                c.save()
                c.translate(17, 5)
                c.rotate(side * 0.42)
                fill(c, '#d5a547', 'M-7 15Q-5 13 -4.6 6Q-4 0 0 0Q4 0 4.6 6Q5 13 7 15Z')
                stroke(c, 'M-3 12Q-2.6 4 0 2.4', '#ffe6a6', 1.1)
                rect(c, '#94672c', -7.4, 14, 14.8, 1.6)
                disc(c, '#94672c', 0, 17, 1.8)
                c.restore()
            }
            fill(c, '#f3b3c0', 'M17 5Q9 0 9 5Q9 10 17 6Q25 10 25 5Q25 0 17 5Z')
            disc(c, '#d97f95', 17, 5.4, 1.7)
        },
    },
]

export function candle(ctx: Ctx, x: number, y: number) {
    rect(ctx, '#c79a4c', x - 3.4, y - 1.6, 6.8, 1.6)
    fill(
        ctx,
        '#ffe2a058',
        `M${x - 3} ${y - 1.6}L${x - 3.6} ${y - 11}H${x + 3.6}L${x + 3} ${y - 1.6}Z`,
    )
    rect(ctx, '#f6e6d6', x - 1.5, y - 6, 3, 4.4)
    fill(
        ctx,
        '#fff0bc',
        `M${x} ${y - 10.4}Q${x + 1.6} ${y - 7.6} ${x} ${y - 6.4}Q${x - 1.6} ${y - 7.6} ${x} ${y - 10.4}Z`,
    )
    stroke(ctx, `M${x - 3} ${y - 1.6}L${x - 3.6} ${y - 11}`, '#fff4d870', 0.6)
}

function flowerArch(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.8
    const arch = `M${x - 17} ${y}V${y - 34}Q${x - 17} ${y - 54} ${x} ${y - 54}Q${x + 17} ${y - 54} ${x + 17} ${y - 34}V${y}`
    stroke(ctx, arch, '#8a7a6a', 2.4)
    stroke(
        ctx,
        `M${x - 12} ${y}V${y - 34}Q${x - 12} ${y - 49} ${x} ${y - 49}Q${x + 12} ${y - 49} ${x + 12} ${y - 34}V${y}`,
        '#6d6256',
        1,
    )
    for (let i = 0; i < 26; i++) {
        const t = i / 25
        const a = Math.PI * (1 - t)
        const bx = x + Math.cos(a) * 17 + Math.sin(i * 7) * 1.6
        const by = y - 36 - Math.sin(a) * 18 + Math.cos(i * 5) * 1.6
        disc(ctx, '#3f6b4e', bx, by, 3)
        if (i % 2) bloom(ctx, bx, by, 2.2, ['#d995a6', '#e9d8ce', '#b9687e'][i % 3]!)
    }
    ctx.restore()
}

function champagneTower(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.78
    fill(ctx, '#a89a96', `M${x - 17} ${y - 16}H${x + 17}L${x + 20} ${y}H${x - 20}Z`)
    for (let i = -2; i <= 2; i++)
        stroke(ctx, `M${x + i * 7} ${y - 15}L${x + i * 8} ${y}`, '#7e7072', 0.9)
    for (let row = 0; row < 4; row++)
        for (let i = 0; i < 4 - row; i++) {
            const gx = x + (i - (3 - row) / 2) * 8
            const gy = y - 17 - row * 8
            stroke(ctx, `M${gx} ${gy}v-3.6M${gx - 2} ${gy}h4`, '#cfd8d4', 0.8)
            fill(
                ctx,
                '#d9b566',
                `M${gx - 3.6} ${gy - 7.4}H${gx + 3.6}Q${gx + 3} ${gy - 3.4} ${gx} ${gy - 3.4}Q${gx - 3} ${gy - 3.4} ${gx - 3.6} ${gy - 7.4}Z`,
            )
            stroke(ctx, `M${gx - 3.6} ${gy - 7.6}h7.2`, '#f4ecd6', 0.8)
        }
    ctx.restore()
}

function gifts(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.8
    for (const [dx, dy, w, h, box, band] of [
        [-15, 0, 18, 13, '#7f4a5e', '#d8a9b4'],
        [4, 0, 14, 17, '#3f6f74', '#cfe0d8'],
        [-12, -13, 13, 10, '#a98a52', '#f0e0c0'],
    ] as const) {
        rect(ctx, box, x + dx, y + dy - h, w, h)
        rect(ctx, '#00000022', x + dx + w * 0.7, y + dy - h, w * 0.3, h)
        rect(ctx, band, x + dx + w / 2 - 1.2, y + dy - h, 2.4, h)
        fill(
            ctx,
            band,
            `M${x + dx + w / 2} ${y + dy - h}q-6 -5 -5 -.6q1 2 5 .6q6 -5 5 -.6q-1 2 -5 .6Z`,
        )
    }
    ctx.restore()
}

function chair(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.globalAlpha = 0.8
    stroke(
        ctx,
        `M${x - 7} ${y}V${y - 30}Q${x} ${y - 34} ${x + 7} ${y - 30}V${y}M${x - 7} ${y - 13}H${x + 7}M${x - 2.4} ${y - 14}V${y - 31}M${x + 2.4} ${y - 14}V${y - 31}`,
        '#b9ab98',
        1.7,
    )
    fill(
        ctx,
        '#c08593',
        `M${x} ${y - 22}q-9 -7 -8 0q1 6 8 0q9 -7 8 0q-1 6 -8 0ZM${x - 1} ${y - 21}l-3 10h3l1 -9l2 9h3Z`,
    )
    ctx.restore()
}

function bloom(ctx: Ctx, x: number, y: number, r: number, color: string) {
    disc(ctx, '#6d3a4c70', x, y + 0.4, r)
    disc(ctx, color, x, y, r * 0.88)
    disc(ctx, '#7a2c4650', x, y, r * 0.34)
}
