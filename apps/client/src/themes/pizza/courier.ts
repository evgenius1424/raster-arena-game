import { createArt, disc, fill, rect } from '../canvas'
import type { Flyover } from '../types'
import { circle, line, type Ctx } from './draw'

const WIDTH = 150
const HEIGHT = 64
const EDGE = '#2a1118'

export function courierFlight(height: number, density: number): Flyover {
    const { canvas, ctx } = createArt(WIDTH, HEIGHT, density)
    ctx.globalAlpha = 0.9
    drawCourier(ctx)
    return {
        art: { canvas, density, pivot: { x: WIDTH / 2, y: HEIGHT / 2 } },
        y: height * 0.24,
        bob: 12,
        crossMs: 17000,
        everyMs: 42000,
    }
}

function drawCourier(ctx: Ctx) {
    for (const [y, sag, color, width] of [
        [46, 8, '#c98a4a', 2.6],
        [44.4, 5, '#e6b36c', 1.8],
        [48, 11, '#b9743c', 1.4],
    ] as const)
        line(ctx, color, `M96 ${y}Q70 ${y + sag} 48 ${y - 2}T4 ${y + sag * 0.4}`, width)
    for (const [x, y, r] of [
        [62, 55, 1.8],
        [34, 52, 1.5],
        [14, 56, 1.2],
    ] as const)
        disc(ctx, '#d99c58', x, y, r)
    ctx.save()
    ctx.translate(108, 54)
    for (const wheel of [-15, 17]) {
        disc(ctx, EDGE, wheel, -5.4, 5.6)
        disc(ctx, '#9a7a68', wheel, -5.4, 2.8)
        disc(ctx, EDGE, wheel, -5.4, 1.1)
    }
    const body =
        'M-23 -13Q-24 -19 -15 -19.4L-3 -18Q0 -10 5 -8.6L10 -10L14 -26L17 -26.4L20.6 -11Q22 -8 23 -7L21 -9.8Q17 -12 13 -8L11 -4.4H-5Q-8 -4.4 -9 -7Q-12 -12.6 -18 -11.4Q-21.6 -10.6 -22 -7Q-23.4 -10 -23 -13Z'
    fill(ctx, '#c07a4a', body)
    line(ctx, EDGE, body, 0.9)
    line(ctx, '#f0be82', 'M-21 -15.6Q-19.6 -18 -14 -18.2L-5 -17.2M14.4 -24L11.6 -11', 0.8)
    line(ctx, EDGE, 'M15.4 -26V-29.6L11.6 -30.6', 1.6)
    disc(ctx, '#ffe2a4', 18.4, -26.6, 1.8)
    fill(ctx, '#ffe2a42c', 'M19 -27.6L40 -35V-16L19 -25.4Z')
    for (let i = 0; i < 4; i++) {
        const y = -24.4 - i * 4.2
        rect(ctx, EDGE, -28.6 + (i % 2), y - 0.4, 17, 4.4)
        rect(ctx, '#d6a970', -28 + (i % 2), y, 15.8, 3.4)
        rect(ctx, '#a94232', -28 + (i % 2), y + 1.2, 15.8, 0.9)
    }
    fill(ctx, '#6b2f34', 'M-9 -20Q-9 -34 -2 -36L3 -33Q1 -27 0 -20Z')
    line(ctx, EDGE, 'M-9 -20Q-9 -34 -2 -36L3 -33Q1 -27 0 -20Z', 0.8)
    line(ctx, EDGE, 'M-1 -33L6 -29L12 -30.4', 3.2)
    line(ctx, '#8a3f3d', 'M-1 -33L6 -29L12 -30.4', 2)
    line(ctx, EDGE, 'M-4 -20L5 -18L5.4 -9.6', 4)
    line(ctx, '#4b3038', 'M-4 -20L5 -18L5.4 -9.6', 2.8)
    fill(ctx, '#d69a70', circle(3, -39, 4))
    fill(ctx, '#a94232', 'M-3 -38Q-3.6 -45.6 3.4 -45.4Q8.6 -45 8 -40.4L2 -40.6L.4 -36.4Z')
    line(ctx, EDGE, 'M-3 -38Q-3.6 -45.6 3.4 -45.4Q8.6 -45 8 -40.4L2 -40.6L.4 -36.4Z', 0.8)
    fill(ctx, '#b0463a', 'M-3 -34Q-14 -36 -18 -31Q-22 -34 -26 -33Q-18 -40 -2 -37Z')
    ctx.restore()
}
