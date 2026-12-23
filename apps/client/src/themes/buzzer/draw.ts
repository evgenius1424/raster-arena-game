export type Ctx = CanvasRenderingContext2D

export function line(ctx: Ctx, color: string, path: string, width = 0.8) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}

export function circle(x: number, y: number, r: number) {
    return `M${x - r} ${y}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0Z`
}

export function ballSeams(x: number, y: number, r: number) {
    const lean = r * 0.36
    const top = r * 0.93
    return `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}M${x - lean} ${y - top}Q${x - lean * 0.1} ${y} ${x - lean} ${y + top}M${x + lean} ${y - top}Q${x + lean * 0.1} ${y} ${x + lean} ${y + top}`
}
