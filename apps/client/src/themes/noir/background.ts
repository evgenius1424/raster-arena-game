import { createRng } from '@game/sprites'
import { createArt, rgba, vGradient } from '../canvas'

export function noirBackground(w: number, h: number, d: number) {
    const { canvas, ctx } = createArt(w, h, d)
    ctx.fillStyle = vGradient(ctx, 0, h, [[0, '#1b222b'], [1, '#0d1116']])
    ctx.fillRect(0, 0, w, h)
    return canvas
}

export function paintCity(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
    const light = (globalThis as any).__noirDark ? ['#1a2028', '#12161c'] : ['#7d8b9a', '#4a5663']
    ctx.fillStyle = vGradient(ctx, 0, h, [[0, light[0]], [1, light[1]]])
    ctx.fillRect(0, 0, w, h)
    const rng = createRng(seed ^ 9)
    const layers = (globalThis as any).__noirDark ? ['#171c23', '#13181e', '#0f1318'] : ['#6f7d8c', '#5f6c7a', '#4f5b68']
    layers.forEach((color, i) => {
        let x = -20
        while (x < w) {
            const bw = 34 + rng() * 56, top = h * (0.1 + i * 0.2 + rng() * 0.24)
            ctx.fillStyle = color; ctx.fillRect(x, top, bw, h - top)
            if (rng() < 0.4) ctx.fillRect(x + bw * 0.4, top - 16, 2, 16)
            for (let y = top + 8; y < h; y += 11) for (let k = x + 5; k < x + bw - 6; k += 9)
                if (rng() < 0.035) { ctx.fillStyle = rgba('#ffdca0', 0.2 + i * 0.12); ctx.fillRect(k, y, 4, 5) }
                else if (rng() < 0.4) { ctx.fillStyle = rgba('#1c2530', 0.1); ctx.fillRect(k, y, 4, 5) }
            x += bw + rng() * 8
        }
    })
}
