import { createArt } from '../canvas'
import type { Art } from '../types'

export const ink = '#15171c',
    steel = '#434954',
    brass = '#d39a48',
    wood = '#743f2a',
    rim = '#f3e7d0'

export function illustration(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    function shape(path: string, fill: string, edge = ink, width = 1) {
        const p = new Path2D(path)
        ctx.fillStyle = fill
        ctx.fill(p)
        stroke(p, edge, width)
    }
    function line(path: string, color: string, width = 1) {
        stroke(new Path2D(path), color, width)
    }
    function stroke(p: Path2D, color: string, width: number) {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke(p)
    }
    function disc(x: number, y: number, r: number, color: string, edge = ink) {
        const p = new Path2D()
        p.arc(x, y, r, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill(p)
        stroke(p, edge, 1)
    }
    return { canvas, shape, line, disc }
}

export type Pen = ReturnType<typeof illustration>
export function collection<K extends string>(
    specs: Record<K, [number, number, (pen: Pen) => void]>,
) {
    const cache = new Map<string, Art>()
    return (id: K, density: number) => {
        const key = id + ':' + density
        const cached = cache.get(key)
        if (cached) return cached
        const [w, h, draw] = specs[id]
        const pen = illustration(w, h, density)
        draw(pen)
        const art = { canvas: pen.canvas, density, pivot: { x: w / 2, y: h / 2 } }
        cache.set(key, art)
        return art
    }
}
