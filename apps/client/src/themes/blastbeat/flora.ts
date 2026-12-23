import type { Rng } from '../../core/random'
import { disc, fill, rgba, shade } from '../canvas'
import { line, type Ctx } from './draw'

export function rose(ctx: Ctx, x: number, y: number, r: number, color = '#b3202f') {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.sin(x * 12.9 + y * 4.1) * 3)
    ctx.scale(r / 5, r / 5)
    const ink = '#1d0a12'
    disc(ctx, ink, 0, 0, 5.5)
    for (const [count, away, size, tone, turn] of [
        [5, 2.7, 2.5, shade(color, -0.34), 0],
        [4, 1.7, 2.1, color, 0.5],
        [3, 0.8, 1.6, shade(color, 0.16), 0.2],
    ] as const)
        for (let i = 0; i < count; i++) {
            ctx.save()
            ctx.rotate(turn + (i / count) * Math.PI * 2)
            disc(ctx, ink, away, 0, size + 0.35)
            disc(ctx, tone, away, 0, size)
            line(ctx, shade(tone, 0.35), arc(away, 0, size * 0.78, -0.9, 0.9), 0.45)
            ctx.restore()
        }
    line(ctx, ink, 'M-1 .5Q-1 -1.200 .4 -1.100Q1.500 -.6 .8 .6Q0 1.200 -.3 .2', 0.6)
    ctx.restore()
}

export function briar(ctx: Ctx, knots: [number, number][], size = 1) {
    const points = smooth(knots)
    const path = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
    let thorns = ''
    for (let i = 3; i < points.length - 1; i += 4) {
        const [x, y] = points[i]!
        const [nx, ny] = points[i + 1]!
        const long = Math.hypot(nx - x, ny - y) || 1
        const [dx, dy] = [(nx - x) / long, (ny - y) / long]
        const side = i % 8 < 4 ? 1 : -1
        thorns += `M${x} ${y}l${(dx - dy * side * 1.6) * 1.7 * size} ${(dy + dx * side * 1.6) * 1.7 * size}`
    }
    line(ctx, '#15101a', path + thorns, 2.5 * size)
    line(ctx, '#7a6a4c', path + thorns, 1.1 * size)
    line(ctx, '#b3a272', path, 0.35 * size)
}

export function leaf(ctx: Ctx, x: number, y: number, angle: number, size: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(size, size)
    fill(ctx, '#15101a', 'M-.6 0Q3 -4 8 0Q3 4 -.6 0Z')
    fill(ctx, '#46583f', 'M.4 0Q3.200 -2.900 6.800 0Q3.200 2.900 .4 0Z')
    line(ctx, '#7d9068', 'M.6 0H6', 0.4)
    ctx.restore()
}

export function heart(x: number, y: number, s: number) {
    const at = (a: number, b: number) => `${x + a * s} ${y + b * s}`
    return `M${at(0, 1)}C${at(-0.5, 0.55)} ${at(-1.1, 0.15)} ${at(-1.1, -0.4)}C${at(-1.1, -1.05)} ${at(-0.25, -1.1)} ${at(0, -0.45)}C${at(0.25, -1.1)} ${at(1.1, -1.05)} ${at(1.1, -0.4)}C${at(1.1, 0.15)} ${at(0.5, 0.55)} ${at(0, 1)}Z`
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

function arc(x: number, y: number, r: number, from: number, to: number) {
    return `M${x + Math.cos(from) * r} ${y + Math.sin(from) * r}A${r} ${r} 0 0 1 ${x + Math.cos(to) * r} ${y + Math.sin(to) * r}`
}

function smooth(knots: [number, number][]) {
    const points: [number, number][] = []
    for (let i = 0; i < knots.length - 1; i++) {
        const [p0, p1, p2, p3] = [
            knots[i - 1] ?? knots[i]!,
            knots[i]!,
            knots[i + 1]!,
            knots[i + 2] ?? knots[i + 1]!,
        ]
        const steps = Math.max(3, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2))
        for (let k = 0; k < steps; k++) {
            const t = k / steps
            const mix = (a: number, b: number, c: number, d: number) =>
                0.5 *
                (2 * b +
                    (c - a) * t +
                    (2 * a - 5 * b + 4 * c - d) * t * t +
                    (3 * b - a - 3 * c + d) * t ** 3)
            points.push([mix(p0[0], p1[0], p2[0], p3[0]), mix(p0[1], p1[1], p2[1], p3[1])])
        }
    }
    points.push(knots.at(-1)!)
    return points
}
