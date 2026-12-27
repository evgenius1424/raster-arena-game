import { radial, rgba } from './canvas'
import { forEachSolid } from './grid'
import type { Point, SolidGrid } from './types'

interface Light extends Point {
    color: string
    reach: number
    strength: number
}

// Light falls on the whole solid silhouette, so it runs across the seams between plates.
export function lightSolids(ctx: CanvasRenderingContext2D, map: SolidGrid, lights: Light[]) {
    const { tileW: w, tileH: h } = map
    const mask = new Path2D()
    forEachSolid(map, (col, row) => mask.rect(col * w, row * h, w, h))
    ctx.save()
    ctx.clip(mask)
    for (const { x, y, reach, color, strength } of lights) {
        ctx.fillStyle = radial(ctx, x, y, reach, [
            [0, rgba(color, strength)],
            [0.38, rgba(color, strength * 0.46)],
            [1, rgba(color, 0)],
        ])
        ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    ctx.restore()
}
