import { disc, fill, radial, rgba, shade, stroke } from '../canvas'

export type Ctx = CanvasRenderingContext2D

export function line(ctx: Ctx, color: string, path: string, width = 0.8) {
    stroke(ctx, path, color, width)
}

export function circle(x: number, y: number, r: number) {
    return `M${x - r} ${y}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0Z`
}

export function pearl(ctx: Ctx, x: number, y: number, r: number, tint = '#fbf1e6') {
    ctx.fillStyle = radial(ctx, x - r * 0.35, y - r * 0.4, r * 1.6, [
        [0, '#ffffff'],
        [0.45, tint],
        [1, shade(tint, -0.4)],
    ])
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
}

export function scallop(ctx: Ctx, x: number, y: number, r: number, color: string, edge: string) {
    ctx.save()
    ctx.translate(x, y)
    let rim = `M${-r * 0.24} 0L${-r} ${-r * 0.62}`
    const ribs = 7
    const at = (i: number) => {
        const a = Math.PI * (1.17 + (i / ribs) * 0.66)
        return [Math.cos(a) * r * 1.16, Math.sin(a) * r * 1.16] as const
    }
    rim = `M${-r * 0.22} 0L${at(0).join(' ')}`
    for (let i = 1; i <= ribs; i++) {
        const [px, py] = at(i - 0.5)
        rim += `Q${px * 1.14} ${py * 1.14} ${at(i).join(' ')}`
    }
    rim += `L${r * 0.22} 0Z`
    ctx.fillStyle = radial(ctx, 0, 0, r * 1.3, [
        [0, shade(color, -0.32)],
        [0.55, color],
        [1, shade(color, 0.42)],
    ])
    ctx.fill(new Path2D(rim))
    let ribsPath = ''
    for (let i = 1; i < ribs; i++) ribsPath += `M0 0L${at(i).join(' ')}`
    line(ctx, rgba(edge, 0.55), ribsPath, r * 0.05)
    line(ctx, edge, rim, r * 0.08)
    fill(
        ctx,
        shade(color, -0.2),
        `M${-r * 0.36} ${-r * 0.02}H${r * 0.36}L${r * 0.2} ${r * 0.2}H${-r * 0.2}Z`,
    )
    ctx.restore()
}

export function branch(
    ctx: Ctx,
    x: number,
    y: number,
    size: number,
    lean: number,
    color: string,
    depth = 4,
) {
    const [tx, ty] = [x + Math.sin(lean) * size, y - Math.cos(lean) * size]
    line(
        ctx,
        color,
        `M${x} ${y}Q${x + Math.sin(lean * 0.4) * size * 0.6} ${y - size * 0.5} ${tx} ${ty}`,
        size * 0.24,
    )
    if (depth <= 1) return disc(ctx, shade(color, 0.32), tx, ty, size * 0.16)
    branch(ctx, tx, ty, size * 0.74, lean - 0.46, color, depth - 1)
    branch(ctx, tx, ty, size * 0.68, lean + 0.52, color, depth - 1)
}
