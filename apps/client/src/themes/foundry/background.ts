import { createArt, radial, rgba, vGradient } from '../canvas'

export function foundryBackground(
    width: number,
    height: number,
    density: number,
): HTMLCanvasElement {
    const { canvas, ctx } = createArt(width, height, density)
    ctx.fillStyle = vGradient(ctx, 0, height, [
        [0, '#0c0f18'],
        [1, '#05060a'],
    ])
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = rgba('#26304a', 0.35)
    ctx.lineWidth = 1
    for (let x = 0; x < width; x += 48) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
        ctx.stroke()
    }
    for (let y = 0; y < height; y += 48) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
        ctx.stroke()
    }
    ctx.fillStyle = radial(ctx, width / 2, height / 2, Math.max(width, height) * 0.7, [
        [0, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,0.65)'],
    ])
    ctx.fillRect(0, 0, width, height)
    return canvas
}
