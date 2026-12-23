import type { Rng } from '../../core/random'
import { fill, rgba, shade } from '../canvas'
import { line, type Ctx } from './draw'

export function rose(ctx: Ctx, x: number, y: number, r: number, color = '#a81f33') {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r / 5, r / 5)
    const dark = shade(color, -0.55)
    const light = shade(color, 0.32)
    fill(
        ctx,
        dark,
        'M-5.6 .4Q-6 -4.4 -1.6 -5.4Q3.600 -6.400 5.400 -2Q6.600 3 2.600 5.200Q-3.600 6.600 -5.600 .4Z',
    )
    fill(
        ctx,
        color,
        'M-4.800 .4Q-5 -3.800 -1.200 -4.600Q3.200 -5.200 4.600 -1.600Q5.400 2.600 2 4.400Q-3.200 5.400 -4.800 .4Z',
    )
    line(
        ctx,
        dark,
        'M-3.400 -1.600Q-2.400 -4 .6 -3.600Q3.400 -2.800 2.600 0Q1.400 2.200 -.8 1.400Q-2.400 .2 -1 -1.200Q.4 -1.800 .8 -.4M-4.200 1.200Q-1.600 4 2.400 2.400M3.600 -1.800Q4.400 1 2.400 2.400',
        0.9,
    )
    line(
        ctx,
        light,
        'M-3.800 -2Q-2.400 -4.200 .6 -4.200M-3.600 2.200Q-1.600 4.200 1 4M4 -.8Q4.200 1 3.400 2.200',
        0.6,
    )
    ctx.restore()
}

export function vine(ctx: Ctx, points: [number, number][], rng: Rng, bloom = 0.3, size = 4.2) {
    for (const [color, width] of [
        ['#120d18', 2.4],
        ['#46543f', 1.2],
    ] as const) {
        let path = `M${points[0]![0]} ${points[0]![1]}`
        for (let i = 1; i < points.length; i++) {
            const [ax, ay] = points[i - 1]!
            const [bx, by] = points[i]!
            path += `Q${ax} ${(ay + by) / 2} ${(ax + bx) / 2} ${(ay + by) / 2}T${bx} ${by}`
        }
        line(ctx, color, path, width)
    }
    for (const [x, y] of points) {
        const side = rng() < 0.5 ? -1 : 1
        fill(ctx, '#120d18', `M${x - side} ${y - 1}l${side * 4.4} -1.8l${-side * 2.6} 3.4Z`)
        fill(
            ctx,
            '#55684a',
            `M${x} ${y + 1}q${side * 3} -4 ${side * 6.4} -1q${-side * 2.4} 3.600 ${-side * 6.4} 1Z`,
        )
        if (rng() < bloom) rose(ctx, x - side * 1.5, y, size * (0.8 + rng() * 0.4))
    }
}

export function chain(ctx: Ctx, x: number, y: number, length: number, color = '#6b667a') {
    for (let at = 0, i = 0; at < length; at += 4, i++) {
        const link =
            i % 2
                ? `M${x} ${y + at}v4.6`
                : `M${x - 1.5} ${y + at + 1}q1.500 -1.800 3 0v2.800q-1.500 1.800 -3 0Z`
        line(ctx, '#120d18', link, 2.2)
        line(ctx, color, link, 1)
    }
}

export function petals(ctx: Ctx, w: number, h: number, count: number, rng: Rng) {
    for (let i = 0; i < count; i++) {
        ctx.save()
        ctx.translate(rng() * w, h * (0.2 + rng() * 0.55))
        ctx.rotate(rng() * 6)
        fill(
            ctx,
            rgba('#b8283e', 0.75),
            'M-3 0Q-1.600 -2.600 2 -1.800Q3.600 0 1 1.800Q-1.800 2.200 -3 0Z',
        )
        ctx.restore()
    }
}

export function brokenHeart(
    ctx: Ctx,
    x: number,
    y: number,
    s: number,
    color: string,
    crack: string,
) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    fill(
        ctx,
        color,
        'M0 6Q-7.600 .6 -6.600 -3.200Q-5 -6.600 -1.600 -5Q-.4 -4.400 0 -3.200Q1 -5.800 3.800 -5.600Q7 -5 6.600 -1.600Q5.800 2 0 6Z',
    )
    line(ctx, crack, 'M-.2 -3.400L-1.800 -1.200L1 .4L-1 2.400L.2 5.400', 1.1)
    ctx.restore()
}
