import { disc, fill, radial, rect } from '../canvas'

type Ctx = CanvasRenderingContext2D

export const FURNITURE = [doubleBass, musicStand, chair, musicStand]

export const HANGING = [
    {
        width: 30,
        length: 30,
        weight: 1,
        paint(c: Ctx) {
            rect(c, '#8f6230', 1, 0, 28, 2)
            fill(c, '#701d33', 'M3 2H27V24L15 29.4L3 24Z')
            stroke(c, 'M5 3V22.8L15 27.2L25 22.8V3', '#c08a42', 0.9)
            stroke(
                c,
                'M10 17Q8.4 8 12.6 7.4M20 17Q21.6 8 17.4 7.4M10.4 17.4H19.6M13.4 8V17M15 8V17M16.6 8V17',
                '#d9a252',
                1,
            )
        },
    },
    {
        width: 24,
        length: 34,
        weight: 0.9,
        paint(c: Ctx) {
            stroke(c, 'M12 0V14', '#8f6230', 1)
            c.fillStyle = radial(c, 12, 22, 12, [
                [0, '#ffd68a66'],
                [1, '#ffb85a00'],
            ])
            c.fillRect(0, 10, 24, 24)
            stroke(c, 'M3 20Q12 29 21 20M12 14V26M7 18Q12 22 17 18', '#b98240', 1.4)
            for (const x of [3, 7.6, 12, 16.4, 21]) {
                rect(c, '#f6ead0', x - 0.8, 15.4 + (x === 12 ? 1 : 0), 1.6, 4)
                disc(c, '#ffe6ad', x, 14.6 + (x === 12 ? 1 : 0), 1.2)
            }
            for (const [x, y] of [
                [6, 24.6],
                [12, 28.4],
                [18, 24.6],
            ] as const)
                fill(c, '#f3dcae', `M${x} ${y}l1 2.4l-1 1.6l-1 -1.6Z`)
        },
    },
    {
        width: 12,
        length: 28,
        weight: 0.6,
        paint(c: Ctx) {
            stroke(c, 'M6 0V12', '#a8733a', 1.4)
            disc(c, '#c08a42', 6, 13, 3)
            rect(c, '#e2b468', 3.4, 15.4, 5.2, 1.4)
            for (let i = 0; i < 5; i++)
                rect(c, i % 2 ? '#8f6030' : '#c08a42', 2.6 + i * 1.4, 16.6, 1.3, 10)
        },
    },
]

export function footlight(ctx: Ctx, x: number, y: number) {
    fill(
        ctx,
        '#5a3420',
        `M${x - 5} ${y}Q${x - 5} ${y - 6} ${x} ${y - 6.6}Q${x + 5} ${y - 6} ${x + 5} ${y}Z`,
    )
    stroke(
        ctx,
        `M${x} ${y}V${y - 6}M${x} ${y}L${x - 3} ${y - 5}M${x} ${y}L${x + 3} ${y - 5}M${x - 5} ${y}Q${x - 5} ${y - 6} ${x} ${y - 6.6}Q${x + 5} ${y - 6} ${x + 5} ${y}`,
        '#c08a42',
        0.8,
    )
}

function musicStand(ctx: Ctx, x: number, y: number) {
    stroke(
        ctx,
        `M${x} ${y - 24}V${y - 5}M${x - 7} ${y}L${x} ${y - 7}L${x + 7} ${y}`,
        '#4a343c',
        1.6,
    )
    fill(ctx, '#5c4048', `M${x - 11} ${y - 38}L${x + 11} ${y - 38}L${x + 12} ${y - 23}H${x - 12}Z`)
    fill(ctx, '#a8957e', `M${x - 9} ${y - 39}L${x - 0.6} ${y - 38}V${y - 25}L${x - 9.6} ${y - 25}Z`)
    fill(ctx, '#978471', `M${x + 9} ${y - 39}L${x + 0.6} ${y - 38}V${y - 25}L${x + 9.6} ${y - 25}Z`)
    for (let i = 0; i < 4; i++)
        stroke(
            ctx,
            `M${x - 7.6} ${y - 36 + i * 2.8}h5.4M${x + 2.2} ${y - 36 + i * 2.8}h5.4`,
            '#6b5850',
            0.6,
        )
}

function chair(ctx: Ctx, x: number, y: number) {
    stroke(
        ctx,
        `M${x - 7} ${y}V${y - 13}M${x + 7} ${y}V${y - 13}M${x - 6} ${y - 6}H${x + 6}`,
        '#7c5530',
        1.6,
    )
    fill(
        ctx,
        '#5e1d30',
        `M${x - 7} ${y - 16}Q${x - 9} ${y - 32} ${x} ${y - 33}Q${x + 9} ${y - 32} ${x + 7} ${y - 16}Z`,
    )
    stroke(
        ctx,
        `M${x - 7} ${y - 16}Q${x - 9} ${y - 32} ${x} ${y - 33}Q${x + 9} ${y - 32} ${x + 7} ${y - 16}`,
        '#9a6c38',
        1.6,
    )
    fill(ctx, '#74253a', `M${x - 9} ${y - 12}Q${x} ${y - 18} ${x + 9} ${y - 12}Z`)
}

function doubleBass(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.12)
    stroke(ctx, 'M0 0V-8', '#5c4048', 1.4)
    fill(
        ctx,
        '#62301f',
        'M0 -3Q-11 -3 -11 -13Q-11 -19 -6.6 -21Q-9 -24 -8 -29Q-6 -34 0 -36Q6 -34 8 -29Q9 -24 6.6 -21Q11 -19 11 -13Q11 -3 0 -3Z',
    )
    stroke(ctx, 'M-9 -13Q-9 -18 -5 -20M-6.4 -28Q-5 -32 -1 -33.6', '#8a5236', 1.1)
    stroke(ctx, 'M-4 -21Q-6 -18 -4 -15T-5 -10M4 -21Q6 -18 4 -15T5 -10', '#2c100c', 0.9)
    rect(ctx, '#2c1a20', -1.2, -54, 2.4, 40)
    fill(ctx, '#5a2a1a', 'M-2 -53Q-3 -59 1 -59Q4 -57 2 -53Z')
    stroke(ctx, 'M-3.6 -55H3.6', '#2c1a20', 1.2)
    ctx.restore()
}

function stroke(ctx: Ctx, path: string, color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}
