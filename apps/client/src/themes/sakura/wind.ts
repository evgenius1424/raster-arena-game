import { createArt } from '../canvas'
import type { BreezeArt, LiveMap, MapGrid, Point } from '../types'

export interface Cuts {
    density: number
    pieces: BreezeArt[]
    map: MapGrid
    stands: Point[]
    layered: boolean
}

export function cut(
    base: CanvasRenderingContext2D,
    cuts: Cuts | undefined,
    kind: BreezeArt['kind'],
    x: number,
    y: number,
    width: number,
    height: number,
    reach = 0,
) {
    if (!cuts) return base
    const { density, pieces } = cuts
    const { canvas, ctx } = createArt(width, height, density)
    const pin = canvas.height / density / 2
    ctx.translate(canvas.width / density / 2 - x, pin - y)
    ctx.globalAlpha = base.globalAlpha
    pieces.push({
        kind,
        x,
        y,
        pin,
        canvas,
        density,
        reach: kind === 'reflection' ? undefined : reach,
        depth: kind === 'reflection' ? 0.6 : undefined,
    })
    return ctx
}

export function isCovered({ map, stands }: Cuts, x: number, y: number, w: number, h: number) {
    return (
        touchesTile(map, x, y, w, h) ||
        stands.some((p) => x < p.x + 16 && x + w > p.x - 16 && y < p.y && y + h > p.y - 45)
    )
}

// Lamps light the baked map, so light what was cut out of it in the same way.
export function lightCuts({ breeze = [], lamps, scenery }: LiveMap) {
    for (const { art, x, y } of lamps) {
        const { width, height } = art.canvas
        const pool = art.canvas.getContext('2d')!
        const left = x - art.pivot.x
        const top = y - art.pivot.y
        for (const piece of breeze) {
            const { canvas, density } = piece
            const dx = Math.round((left - piece.x) * density + canvas.width / 2)
            const dy = Math.round((top - piece.y + piece.pin) * density)
            if (scenery && piece.depth) continue
            if (dx > canvas.width || dy > canvas.height || dx + width < 0 || dy + height < 0)
                continue
            const ctx = canvas.getContext('2d')!
            const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
            const glow = pool.getImageData(-dx, -dy, canvas.width, canvas.height).data
            for (let i = 0; i < glow.length; i++)
                if (i % 4 < 3) image.data[i]! += (glow[i]! * glow[i | 3]!) / 255
            ctx.putImageData(image, 0, 0)
        }
    }
}

export function touchesTile(
    { solid, tileW, tileH }: MapGrid,
    x: number,
    y: number,
    w: number,
    h: number,
) {
    for (let col = Math.floor(x / tileW); col * tileW < x + w; col++)
        for (let row = Math.floor(y / tileH); row * tileH < y + h; row++)
            if (solid(col, row)) return true
    return false
}
