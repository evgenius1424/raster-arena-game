import { radial, shade } from '../canvas'

type Ctx = CanvasRenderingContext2D

const STRING = '#7d6a4c'
const TWIG = '#1b4a4a'
const BERRY = '#97434c'
const TRUNK = '#3b2c40'
const POST = '#22355c'
const PICKET = '#4a5f8a'
const SNOWCAP = '#a3c9e0'

export const HANGING = [
    {
        width: 22,
        length: 27,
        chains: 6,
        weight: 1,
        paint(c: Ctx) {
            rect(c, STRING, 10.4, 0, 1.2, 6)
            c.strokeStyle = TWIG
            c.lineWidth = 5.4
            c.beginPath()
            c.arc(11, 15, 7, 0, Math.PI * 2)
            c.stroke()
            c.strokeStyle = '#2f6d5f'
            c.lineWidth = 2
            c.setLineDash([1.6, 2])
            c.stroke()
            c.setLineDash([])
            for (let i = 0; i < 6; i++)
                disc(c, BERRY, 11 + Math.cos(i * 1.05) * 7, 15 + Math.sin(i * 1.05) * 7, 1.1)
            fill(c, '#8f3a48', 'M11 21 L5.6 18.6 L5.6 24.6Z M11 21 L16.4 18.6 L16.4 24.6Z')
            disc(c, '#a84e58', 11, 21.4, 1.7)
        },
    },
    bauble('#8d2f55', 21),
    {
        width: 16,
        length: 23,
        weight: 0.8,
        paint(c: Ctx) {
            rect(c, STRING, 5.6, 0, 1.2, 4)
            fill(c, '#7a2f4a', 'M3 5 H10 V14 Q15 14.6 14.6 18.6 Q14 21.6 9 21.4 Q3 21 3 14Z')
            fill(c, '#a3bfd6', 'M2 4 H11 V8.6 H2Z M11 14.4 Q15 15 14.4 19 L11.6 19.4Z')
        },
    },
    {
        width: 20,
        length: 26,
        weight: 0.7,
        paint(c: Ctx) {
            rect(c, STRING, 9.5, 0, 1, 7)
            c.save()
            c.translate(10, 16)
            for (let i = 0; i < 5; i++) {
                fill(c, '#b98f4c', 'M0 0 L2.6 -3.6 L0 -9.4Z')
                fill(c, '#8a6540', 'M0 0 L-2.6 -3.6 L0 -9.4Z')
                c.rotate((Math.PI * 2) / 5)
            }
            c.restore()
        },
    },
    bauble('#2c6d6a', 17),
    {
        width: 22,
        length: 20,
        weight: 0.9,
        paint(c: Ctx) {
            fill(c, TWIG, 'M11 2 L2 0 L4 6Z M11 2 L20 0 L18 6Z')
            for (const side of [-1, 1]) {
                c.save()
                c.translate(11 + side * 4, 4)
                c.rotate(side * -0.24)
                fill(c, '#a67f42', 'M-2 0 Q0 -2 2 0 Q2.4 6 5 9.4 H-5 Q-2.4 6 -2 0Z')
                rect(c, '#c9a462', -1.4, 1, 1, 6)
                disc(c, '#6b4f33', 0, 10.4, 1.5)
                c.restore()
            }
            disc(c, '#8f3a48', 11, 3, 2.4)
        },
    },
]

export function firTree(ctx: Ctx, x: number, y: number) {
    rect(ctx, TRUNK, x - 2, y - 8, 4, 8)
    for (let i = 0; i < 4; i++) {
        const top = y - 54 + i * 11,
            half = 7 + i * 3.4
        fill(
            ctx,
            i % 2 ? '#1f5a5c' : '#246464',
            `M${x} ${top} L${x + half} ${top + 17} Q${x} ${top + 13} ${x - half} ${top + 17}Z`,
        )
        fill(
            ctx,
            SNOWCAP,
            `M${x} ${top} L${x + half * 0.5} ${top + 8} L${x} ${top + 6} L${x - half * 0.5} ${top + 8}Z`,
        )
        disc(ctx, i % 2 ? '#a98a4e' : '#a5564f', x - half * 0.45, top + 12.6, 1.6)
        disc(ctx, i % 2 ? '#4f7fae' : '#a98a4e', x + half * 0.42, top + 12.8, 1.6)
    }
    fill(
        ctx,
        '#d9b765',
        `M${x} ${y - 60} l1.6 3.8 l4 .3 l-3 2.6 l1 4 l-3.6 -2.2 l-3.6 2.2 l1 -4 l-3 -2.6 l4 -.3Z`,
    )
}

export function lampPost(ctx: Ctx, x: number, y: number) {
    ctx.fillStyle = radial(ctx, x, y - 45, 26, [
        [0, '#ffd48a59'],
        [1, '#ffb75a00'],
    ])
    ctx.fillRect(x - 26, y - 71, 52, 52)
    rect(ctx, POST, x - 1.2, y - 40, 2.4, 40)
    rect(ctx, POST, x - 3, y - 4, 6, 4)
    rect(ctx, POST, x - 4, y - 50, 8, 11)
    rect(ctx, '#e9c687', x - 2.6, y - 48.6, 5.2, 8)
    fill(ctx, SNOWCAP, `M${x - 5.4} ${y - 50} L${x} ${y - 54.6} L${x + 5.4} ${y - 50}Z`)
}

export function sled(ctx: Ctx, x: number, y: number) {
    ctx.strokeStyle = '#5a4152'
    ctx.lineWidth = 1.8
    ctx.stroke(
        new Path2D(
            `M${x - 17} ${y - 1.4} H${x + 14} Q${x + 20} ${y - 2} ${x + 18} ${y - 8} M${x - 10} ${y - 2} V${y - 8} M${x + 8} ${y - 2} V${y - 8}`,
        ),
    )
    rect(ctx, '#7a4650', x - 15, y - 10, 28, 3)
    rect(ctx, '#3f6a6a', x - 10, y - 19, 10, 9)
    rect(ctx, '#8a7a56', x - 6, y - 19, 2, 9)
    rect(ctx, '#7a4a6a', x + 1, y - 16, 8, 6)
    rect(ctx, SNOWCAP, x - 11, y - 20, 12, 1.6)
}

export function fence(ctx: Ctx, x: number, y: number) {
    for (let i = -2; i <= 2; i++) {
        const at = x + i * 9
        rect(ctx, PICKET, at - 2, y - 15, 4, 15)
        rect(ctx, SNOWCAP, at - 2.6, y - 16.6, 5.2, 2.4)
    }
    rect(ctx, PICKET, x - 23, y - 11, 46, 2.4)
    rect(ctx, PICKET, x - 23, y - 5.6, 46, 2.4)
}

export function rect(c: Ctx, color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
}

export function fill(c: Ctx, color: string, path: string) {
    c.fillStyle = color
    c.fill(new Path2D(path))
}

export function disc(c: Ctx, color: string, x: number, y: number, r: number) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
}

function bauble(color: string, length: number) {
    const r = 5.4
    const y = length - r - 1
    return {
        width: 14,
        length,
        weight: 0.65,
        paint(c: Ctx) {
            rect(c, STRING, 6.6, 0, 0.8, y - r)
            rect(c, '#a67f42', 5.4, y - r - 2, 3.2, 2.6)
            c.fillStyle = radial(c, 5.4, y - 2, r * 1.9, [
                [0, shade(color, 0.32)],
                [0.5, color],
                [1, shade(color, -0.5)],
            ])
            c.beginPath()
            c.arc(7, y, r, 0, Math.PI * 2)
            c.fill()
            c.strokeStyle = shade(color, 0.3)
            c.lineWidth = 0.9
            c.stroke(new Path2D(`M2.4 ${y + 1} Q7 ${y + 3.6} 11.6 ${y + 1}`))
        },
    }
}
