import { fill } from '../canvas'

type Ctx = CanvasRenderingContext2D

export const CRANES = { width: 104, height: 46 }

const FLOCK = [
    [78, 15, 1],
    [47, 27, 0.8],
    [22, 14, 0.66],
] as const

export function drawCranes(ctx: Ctx) {
    for (const [x, y, scale] of FLOCK) {
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(scale, scale)
        crane(ctx)
        ctx.restore()
    }
}

function crane(ctx: Ctx) {
    line(ctx, 'M-9 1.6 L-21 3.4 M-9 2.4 L-20 4.8', '#4a4460', 0.8)
    fill(ctx, '#d9d6e4', 'M3 0 Q0 -9 -9 -14 Q-10 -6 -5 1Z')
    fill(ctx, '#33304c', 'M-9 -14 Q-12 -11 -11 -7 L-7 -6Z')
    fill(ctx, '#fdfaf5', 'M9 -1 Q3 -3.4 -4 -1.6 L-12 1.6 Q-4 4.4 4 2.4Z')
    line(ctx, 'M7 0 Q13 -0.6 17 -2.6', '#33304c', 1.9)
    fill(ctx, '#fdfaf5', 'M5 -1 Q7 9 -1 16 Q-7 10 -5 0Z')
    fill(ctx, '#33304c', 'M-1 16 Q-6 13 -6.4 7.4 L-2 8.6 L2.4 12.4Z')
    fill(ctx, '#fdfaf5', 'M15.6 -3.6 A1.7 1.7 0 1 0 19 -3.6 A1.7 1.7 0 1 0 15.6 -3.6Z')
    fill(ctx, '#d8433e', 'M16 -4.6 Q17.4 -6 18.8 -4.6Z')
    line(ctx, 'M18.8 -3.4 L22.6 -3', '#6b6275', 0.9)
}

function line(ctx: Ctx, path: string, color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}
