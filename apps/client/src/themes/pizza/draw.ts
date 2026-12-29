import type { Rng } from '../../core/random'
import { disc, fill, radial, rgba, shade, stroke } from '../canvas'
import type { Point } from '../types'
import { C } from './palette'

export type Ctx = CanvasRenderingContext2D

interface Drip extends Point {
    half: number
    end: number
}

export interface Curtain {
    path: string
    edge: string
    drips: Drip[]
}

export function line(ctx: Ctx, color: string, path: string, width = 0.8) {
    stroke(ctx, path, color, width)
}

export function circle(x: number, y: number, r: number) {
    return `M${x - r} ${y}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0Z`
}

export function curtain(
    x0: number,
    x1: number,
    top: number,
    rng: Rng,
    { base = 3, reach = 9, gap = 7, thick = 1.9, spill = false } = {},
): Curtain {
    const hem = top + base
    const drips: Drip[] = []
    const lid = spill
        ? `M${x0} ${hem}C${x0 + 1} ${top - 0.6} ${x1 - 1} ${top - 0.6} ${x1} ${hem}`
        : `M${x0} ${top}H${x1}V${hem}`
    let edge = ''
    let x = x1
    for (;;) {
        const half = thick * (0.62 + rng() * 0.75)
        const space = 2.4 + rng() * gap
        const mid = x - space - half
        if (mid - half < x0 + 1.5) break
        const end = hem + 1.5 + half + rng() ** 2.2 * reach
        edge +=
            `Q${mid + half + space * 0.45} ${hem - 0.9} ${mid + half * 1.1} ${hem + 0.9}` +
            `C${mid + half * 0.5} ${hem + 2.4} ${mid + half} ${end - half * 2} ${mid + half} ${end - half}` +
            `A${half} ${half} 0 0 1 ${mid - half} ${end - half}` +
            `C${mid - half} ${end - half * 2} ${mid - half * 0.5} ${hem + 2.4} ${mid - half * 1.1} ${hem + 0.9}`
        drips.push({ x: mid, y: hem, half, end })
        x = mid - half
    }
    edge += `Q${(x + x0) / 2} ${hem - 1} ${x0} ${hem}`
    return { path: `${lid}${edge}Z`, edge: `M${x1} ${hem}${edge}`, drips }
}

export function pourCheese(
    ctx: Ctx,
    x0: number,
    x1: number,
    top: number,
    { path, edge, drips }: Curtain,
) {
    ctx.save()
    ctx.translate(0.7, 1.5)
    fill(ctx, '#5a1c1066', path)
    ctx.restore()
    fill(ctx, '#ffdc92', path)
    ctx.save()
    ctx.clip(new Path2D(path))
    line(ctx, '#e59a3c', path, 2.1)
    line(ctx, '#fff3cb', `M${x0} ${top + 0.9}H${x1}`, 1.5)
    for (const { x, y, half, end } of drips) {
        ctx.fillStyle = radial(ctx, x - half * 0.2, end - half * 1.2, half * 1.5, [
            [0, '#fff3cb'],
            [1, '#fff3cb00'],
        ])
        ctx.fillRect(x - half, y, half * 2, end - y)
        line(ctx, '#fffbe9', `M${x - half * 0.42} ${y + 1}V${end - half * 1.1}`, half * 0.34)
    }
    ctx.restore()
    line(ctx, '#a35a1f8c', edge, 0.5)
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
