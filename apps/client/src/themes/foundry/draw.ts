import { rgba, shade } from '../canvas'

export type Ctx = CanvasRenderingContext2D

export function line(ctx: Ctx, color: string, path: string, width = 0.8) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}

export function neon(ctx: Ctx, color: string, path: string, width = 1.4, power = 1) {
    const tube = new Path2D(path)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const [spread, alpha] of [
        [9, 0.07],
        [5.5, 0.11],
        [3, 0.2],
    ] as const) {
        ctx.strokeStyle = rgba(color, alpha * power)
        ctx.lineWidth = width + spread
        ctx.stroke(tube)
    }
    ctx.restore()
    ctx.strokeStyle = shade(color, -0.12 - (1 - power) * 0.3)
    ctx.lineWidth = width
    ctx.stroke(tube)
    ctx.strokeStyle = shade(color, 0.2 + power * 0.5)
    ctx.lineWidth = width * 0.42
    ctx.stroke(tube)
}

export function rivet(ctx: Ctx, x: number, y: number, r = 0.8) {
    ctx.fillStyle = '#141b28'
    ctx.beginPath()
    ctx.arc(x, y + r * 0.45, r * 1.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#a9b8d0'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
}
