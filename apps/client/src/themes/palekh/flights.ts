import { createArt, disc, fill, rect } from '../canvas'
import type { Flyover } from '../types'
import { P } from './palette'

type Ctx = CanvasRenderingContext2D

const FIREBIRD = { width: 108, height: 66 }
const YAGA = { width: 62, height: 66 }
const SCALE = 0.55
const CROSS_MS = 30000
const EVERY_MS = 120000

export function paintFlights(height: number, density: number): Flyover[] {
    return [
        flight(FIREBIRD, height * 0.2, 9000, density, drawFirebird),
        flight(YAGA, height * 0.27, 9000 + EVERY_MS / 2, density, drawYaga),
    ]
}

function flight(
    { width, height }: { width: number; height: number },
    y: number,
    firstMs: number,
    density: number,
    draw: (ctx: Ctx) => void,
): Flyover {
    const { canvas, ctx } = createArt(width * SCALE, height * SCALE, density)
    ctx.scale(SCALE, SCALE)
    draw(ctx)
    return {
        art: { canvas, density, pivot: { x: (width * SCALE) / 2, y: (height * SCALE) / 2 } },
        y,
        bob: 5,
        crossMs: CROSS_MS,
        everyMs: EVERY_MS,
        firstMs,
    }
}

function drawFirebird(ctx: Ctx) {
    for (const [path, color, width, eye] of [
        ['M66 36 Q44 34 28 47 T4 52', '#c9441f', 5, [6, 52]],
        ['M66 35 Q40 26 24 34 T3 34', '#ec7a22', 5, [5, 34]],
        ['M66 38 Q48 44 38 55 T18 62', '#f2a02e', 4.4, [20, 61]],
    ] as const) {
        stroke(ctx, path, color, width)
        stroke(ctx, path, '#ffd978', 1.1)
        disc(ctx, color, eye[0], eye[1], 4)
        disc(ctx, '#ffe9a6', eye[0], eye[1], 2.4)
        disc(ctx, '#1f8f8a', eye[0], eye[1], 1.1)
    }
    wing(ctx, 68, 32, -0.5, '#b93a1c', 0.86)
    fill(
        ctx,
        '#f08a26',
        'M60 36 Q68 26 80 28 Q86 20 92 21 Q97 22 97 27 Q92 30 90 35 Q84 46 70 43 Q62 41 60 36Z',
    )
    stroke(ctx, 'M66 38 Q76 42 86 34', '#ffd978', 1)
    fill(ctx, '#ffe08a', 'M96.4 24 L104 26.4 L96.6 28Z')
    disc(ctx, P.ink, 93.4, 24.6, 0.9)
    for (const [dx, dy] of [
        [-5, -9],
        [-1, -11],
        [3, -9],
    ] as const) {
        stroke(ctx, `M91 21 L${91 + dx} ${21 + dy}`, '#ffcf5c', 0.9)
        disc(ctx, '#ffe9a6', 91 + dx, 21 + dy, 1.4)
    }
    wing(ctx, 74, 34, 0.12, '#e2571f', 1)
}

function wing(ctx: Ctx, x: number, y: number, turn: number, color: string, scale: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.scale(scale, scale)
    for (let i = 0; i < 7; i++) {
        ctx.save()
        ctx.rotate(-2.5 + i * 0.2)
        const length = 31 - i * 2.4
        fill(
            ctx,
            i % 2 ? '#f2992c' : color,
            `M0 -2 Q${length * 0.6} -4.6 ${length} 0 Q${length * 0.6} 3.6 0 2Z`,
        )
        stroke(ctx, `M4 0 H${length - 4}`, '#ffdf8a', 0.7)
        ctx.restore()
    }
    disc(ctx, '#ffb53c', -2, -2, 4)
    ctx.restore()
}

function drawYaga(ctx: Ctx) {
    stroke(ctx, 'M10 60 L30 26', '#a8733c', 2)
    fill(ctx, '#d9a650', 'M12 53 L17 57 L9 66 L1 65 L4 61 L1 58 L7 58Z')
    stroke(ctx, 'M10.6 55 L15.4 58.6', P.vermilion, 1.6)
    fill(ctx, '#4d6e3a', 'M22 41 Q17 27 27 20 Q38 17 43 27 Q46 34 46 41Z')
    stroke(ctx, 'M24 38 Q22 29 28 24', '#6d934d', 1.4)
    stroke(ctx, 'M56 6 L51 41', '#c78b4a', 3.4)
    stroke(ctx, 'M55.6 5 L54.8 11', P.gold, 4.6)
    stroke(ctx, 'M31 27 Q38 36 50 29', '#6d934d', 6)
    disc(ctx, '#d8a07a', 52, 28.4, 2.8)
    fill(
        ctx,
        '#d8a07a',
        'M36 9 Q43 7 45.4 11 Q52 12.4 52 18.6 Q49 16.4 45.6 17 L44.4 19 L48.4 22.6 Q43 26 38.4 22Z',
    )
    disc(ctx, '#b97a5c', 48.4, 13.6, 0.8)
    stroke(ctx, 'M41 10.6 L45 12', '#e8e2d4', 1.3)
    disc(ctx, P.ink, 43.2, 13.4, 0.9)
    stroke(ctx, 'M42.4 19.6 Q44 20.4 45.6 19.4', '#7c3a2c', 0.8)
    fill(ctx, '#d9d3c4', 'M35 10 Q40 5.6 44.6 9.4 Q39 11 38.6 21 Q34 17 35 10Z')
    fill(ctx, '#c03a2c', 'M26 22 Q22 5 35 3.6 Q43 3.8 44.6 9 Q37 9 37 20 L38 25 Q31 27.4 26 22Z')
    fill(ctx, '#8e2a24', 'M27 21 L15 16 L18.6 21.4 L13 25 L28 25Z')
    for (const [x, y] of [
        [29, 10],
        [34.6, 7],
        [31.4, 15],
        [30, 20.6],
    ] as const)
        disc(ctx, '#ffd978', x, y, 1.1)
    fill(ctx, '#7a4a2a', 'M18 40 H52 L46.4 64 H23.6Z')
    fill(ctx, '#a86c3a', 'M18 40 H27 L30 64 H23.6Z')
    rect(ctx, '#d9a650', 16.6, 38, 36.8, 4.2)
    rect(ctx, '#ffe19a', 16.6, 38, 36.8, 1.2)
    rect(ctx, '#d9a650', 22, 57, 26, 2.4)
    for (let x = 24.4; x < 48; x += 7)
        fill(ctx, '#e9bd62', `M${x} 45.4 l2.6 3.8 l-2.6 3.8 l-2.6 -3.8Z`)
}

function stroke(ctx: Ctx, path: string, color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}
