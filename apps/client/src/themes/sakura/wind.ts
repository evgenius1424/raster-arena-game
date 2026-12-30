import { createArt } from '../canvas'
import type { BreezeArt, SolidGrid } from '../types'

export interface Cuts {
    density: number
    pieces: BreezeArt[]
    foreground?: SolidGrid
}

// Keep the painter in map coordinates, switching its destination only for live maps.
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
