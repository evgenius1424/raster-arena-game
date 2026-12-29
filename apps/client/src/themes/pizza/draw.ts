import { disc, fill, radial, rgba, shade, stroke } from '../canvas'
import { C } from './palette'

export type Ctx = CanvasRenderingContext2D

export function line(ctx: Ctx, color: string, path: string, width = 0.8) {
    stroke(ctx, path, color, width)
}

export function circle(x: number, y: number, r: number) {
    return `M${x - r} ${y}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0Z`
}

export function pepperoni(ctx: Ctx, x: number, y: number, r: number, turn = 0) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    disc(ctx, '#8a35127a', 0.3, 0.8, r * 1.1)
    ctx.fillStyle = radial(ctx, -r * 0.2, -r * 0.2, r * 1.15, [
        [0, '#cf4a30'],
        [0.62, '#b83321'],
        [0.86, '#8f2318'],
        [1, '#5e1511'],
    ])
    ctx.fill(new Path2D(circle(0, 0, r)))
    line(ctx, '#5a130f', circle(0, 0, r), r * 0.13)
    line(
        ctx,
        '#ef8a63c0',
        `M${-r * 0.74} ${-r * 0.3}A${r * 0.8} ${r * 0.8} 0 0 1 ${r * 0.2} ${-r * 0.77}`,
        r * 0.15,
    )
    ctx.fillStyle = '#ef9a55a0'
    ctx.beginPath()
    ctx.ellipse(r * 0.2, r * 0.3, r * 0.42, r * 0.24, -0.4, 0, Math.PI * 2)
    ctx.fill()
    for (const [a, reach, size] of [
        [0.4, 0.62, 0.11],
        [1.9, 0.5, 0.09],
        [2.9, 0.62, 0.12],
        [4.1, 0.3, 0.1],
        [5.2, 0.6, 0.08],
        [0, 0.1, 0.08],
    ] as const)
        disc(ctx, '#f3b795', Math.cos(a) * r * reach, Math.sin(a) * r * reach, r * size)
    ctx.restore()
}

export function basil(ctx: Ctx, x: number, y: number, size: number, turn: number, tone = C.basil) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.scale(size, size)
    fill(ctx, '#3a1a0c5c', 'M-.9 .22Q-.3 -.3 .4 -.22Q.9 -.06 1.1 .2Q.6 .7 -.1 .64Q-.6 .5 -.9 .22Z')
    fill(ctx, shade(tone, -0.16), 'M-1 0Q-.5 -.6 .2 -.5Q.8 -.36 1 0Q.6 .5 0 .48Q-.6 .4 -1 0Z')
    fill(ctx, shade(tone, 0.16), 'M-1 0Q-.5 -.6 .2 -.5Q.8 -.36 1 0Q.1 -.14 -1 0Z')
    line(ctx, rgba('#d6eba4', 0.85), 'M-1.24 .06Q-.1 -.16 .9 0', 0.08)
    line(
        ctx,
        rgba('#d6eba4', 0.5),
        'M-.4 -.06L-.1 -.34M.1 -.08L.42 -.36M-.3 0L0 .3M.24 -.02L.5 .26',
        0.05,
    )
    ctx.restore()
}

export function margherita(c: Ctx, x: number, y: number, scale = 1) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    const rim =
        'M-15 1C-16 -5 -11 -14 -5 -14Q1 -17 7 -14C14 -12 17 -2 14 5Q13 11 7 13C2 17 -9 15 -12 10Q-16 7 -15 1Z'
    line(c, C.ink, rim, 1.9)
    c.fillStyle = radial(c, -3, -5, 21, [
        [0, '#fff4c2'],
        [0.7, '#ffcb71'],
        [0.92, '#c36121'],
        [1, '#793516'],
    ])
    c.fill(new Path2D(rim))
    fill(c, '#c93415', 'M-12 1C-12 -6 -7 -12 0 -12Q11 -12 12 0C11 9 6 12 0 12Q-12 11 -12 1Z')
    fill(
        c,
        '#ffa52d',
        'M-10 -3Q-11 -7 -6 -7T0 -10C6 -13 12 -4 9 1Q11 8 4 9Q-3 13 -6 7Q-12 6 -10 -3',
    )
    fill(
        c,
        '#ffefbf',
        'M-10 -2Q-10 -6 -6 -6C0 -4 -2 -12 5 -8Q10 -7 7 -3C4 0 12 2 7 5C2 7 6 11 -2 9Q-5 8 -4 5C-3 1 -11 4 -10 -2',
    )
    line(c, '#ffffe4', 'M-9 -3Q-8 -6 -6 -5M1 -7Q3 -9 5 -7M-2 6Q0 8 2 7', 1)
    for (const [a, r] of [
        [0.1, 1],
        [0.5, 0.6],
        [0.83, 1.3],
        [1.04, 0.45],
        [1.7, 0.8],
        [2.5, 1.2],
        [3, 0.7],
        [3.3, 1],
        [3.9, 0.75],
        [4.1, 1.5],
        [4.29, 0.5],
        [5, 0.7],
        [5.6, 1.2],
        [5.76, 0.48],
    ] as const) {
        const u = Math.cos(a) * 13.45,
            v = Math.sin(a) * 13.45
        disc(c, '#9b451c', u, v, r * 1.35)
        disc(c, '#4e251c', u, v - 0.18, r * 0.88)
    }
    for (const [u, v] of [
        [-6, 5],
        [1, -5],
        [6, -4],
        [7, 2],
        [-2, 7],
        [-8, -2],
    ] as const) {
        disc(c, '#e68112', u, v, 0.98)
        disc(c, '#fffadc', u - 0.25, v - 0.4, 0.41)
    }
    basil(c, -3, -2, 4.7, 0.68)
    basil(c, 3, 1, 4.5, -0.45, '#357034')
    basil(c, -1, 3, 3.2, 2.1)
    c.restore()
}
