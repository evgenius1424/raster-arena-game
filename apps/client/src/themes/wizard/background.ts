import { createRandom } from '../../core/random'
import { createArt, radial, rgba, vGradient } from '../canvas'

export function wizardBackground(
    width: number,
    height: number,
    density: number,
): HTMLCanvasElement {
    const { canvas, ctx } = createArt(width, height, density)
    const rng = createRandom(4242)
    ctx.fillStyle = vGradient(ctx, 0, height, [
        [0, '#120c26'],
        [0.6, '#0b0a1a'],
        [1, '#06050c'],
    ])
    ctx.fillRect(0, 0, width, height)
    for (let i = 0; i < (width * height) / 900; i++) {
        ctx.fillStyle = rgba('#ffffff', 0.15 + rng() * 0.6)
        const s = rng() < 0.1 ? 1.4 : 0.8
        ctx.fillRect(rng() * width, rng() * height * 0.8, s, s)
    }
    const mx = width * 0.82
    const my = height * 0.18
    ctx.fillStyle = radial(ctx, mx, my, 90, [
        [0, 'rgba(200,210,255,0.22)'],
        [1, 'rgba(200,210,255,0)'],
    ])
    ctx.fillRect(mx - 90, my - 90, 180, 180)
    ctx.fillStyle = radial(ctx, mx - 4, my - 4, 22, [
        [0, '#fbf6e6'],
        [1, '#c9c3dd'],
    ])
    ctx.beginPath()
    ctx.arc(mx, my, 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0e0a1e'
    let x = 0
    ctx.beginPath()
    ctx.moveTo(0, height)
    while (x < width) {
        const w = 20 + rng() * 50
        const h = height * (0.12 + rng() * 0.22)
        ctx.lineTo(x, height - h)
        if (rng() < 0.35) {
            ctx.lineTo(x + w * 0.2, height - h)
            ctx.lineTo(x + w * 0.5, height - h - 26)
            ctx.lineTo(x + w * 0.8, height - h)
        }
        ctx.lineTo(x + w, height - h)
        x += w
    }
    ctx.lineTo(width, height)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = radial(ctx, width / 2, height / 2, Math.max(width, height) * 0.7, [
        [0, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,0.6)'],
    ])
    ctx.fillRect(0, 0, width, height)
    return canvas
}
