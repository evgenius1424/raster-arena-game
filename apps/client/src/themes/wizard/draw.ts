import { radial, shade, vGradient } from '../canvas'
import { W } from './palette'

export type Ctx = CanvasRenderingContext2D

export function line(ctx: Ctx, color: string, path: string, width = 0.8) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}

export function leaf(ctx: Ctx, x: number, y: number, size: number, turn: number, color: string) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.scale(size, size)
    ctx.fillStyle = color
    ctx.fill(new Path2D('M0 0Q.4 -.5 1 0Q.4 .42 0 0Z'))
    line(ctx, shade(color, 0.4), 'M.1 -.02L.85 0', 0.08)
    ctx.restore()
}

export function outlined(ctx: Ctx, path: () => void, fill: string | CanvasGradient, line = 0.6) {
    ctx.beginPath()
    path()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = W.ink
    ctx.lineWidth = line
    ctx.stroke()
}

export function wood(ctx: Ctx, y: number, h: number, base = W.wood) {
    return vGradient(ctx, y, y + h, [
        [0, shade(base, 0.35)],
        [0.35, base],
        [1, shade(base, -0.5)],
    ])
}

export function gold(ctx: Ctx, y: number, h: number) {
    return vGradient(ctx, y, y + h, [
        [0, W.goldHi],
        [0.4, W.gold],
        [1, W.goldDark],
    ])
}

export function gem(
    ctx: Ctx,
    d: number,
    x: number,
    y: number,
    r: number,
    color: string,
    hot: string,
    blur = 5,
) {
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = blur * d
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.35, r * 1.3, [
        [0, '#ffffff'],
        [0.3, hot],
        [0.75, color],
        [1, shade(color, -0.5)],
    ])
    ctx.fill()
    ctx.restore()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 0.5
    ctx.stroke()
}

export function crystal(
    ctx: Ctx,
    d: number,
    x: number,
    y: number,
    len: number,
    half: number,
    color: string,
    hot: string,
) {
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = 4 * d
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len * 0.35, y - half)
    ctx.lineTo(x + len, y)
    ctx.lineTo(x + len * 0.35, y + half)
    ctx.closePath()
    ctx.fillStyle = vGradient(ctx, y - half, y + half, [
        [0, hot],
        [0.5, color],
        [1, shade(color, -0.45)],
    ])
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 0.5
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.beginPath()
    ctx.moveTo(x + len * 0.1, y - 0.2)
    ctx.lineTo(x + len * 0.35, y - half * 0.7)
    ctx.lineTo(x + len * 0.45, y - half * 0.5)
    ctx.closePath()
    ctx.fill()
}

export function flame(ctx: Ctx, d: number, x: number, y: number, h: number) {
    ctx.save()
    ctx.shadowColor = W.fire
    ctx.shadowBlur = 6 * d
    for (const [k, color] of [
        [1, W.fireDeep],
        [0.72, W.fire],
        [0.42, W.fireHot],
    ] as [number, string][]) {
        const hh = h * k
        const ww = hh * 0.55
        ctx.beginPath()
        ctx.moveTo(x, y - hh)
        ctx.quadraticCurveTo(x + ww, y - hh * 0.35, x + ww * 0.6, y)
        ctx.quadraticCurveTo(x, y + ww * 0.45, x - ww * 0.6, y)
        ctx.quadraticCurveTo(x - ww, y - hh * 0.35, x, y - hh)
        ctx.fillStyle = color
        ctx.fill()
    }
    ctx.restore()
}
