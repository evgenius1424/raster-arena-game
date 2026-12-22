import { createArt } from './canvas'
import type { LiveMap, MapGrid } from './types'

type Paint = (ctx: CanvasRenderingContext2D) => void

export interface Opening {
    x: number
    y: number
    width: number
    height: number
}

const OPENING = { width: 208, height: 216, stepX: 304, stepY: 268, top: 22 }

export function sceneryLayer(
    ctx: CanvasRenderingContext2D,
    map: MapGrid,
    density: number,
    live: LiveMap | undefined,
    depth: number,
    paint: Paint,
) {
    if (!live?.scenery) return paint(ctx)
    const layerDensity = Math.max(1, density / 2)
    const art = createArt(map.cols * map.tileW, map.rows * map.tileH, layerDensity)
    paint(art.ctx)
    live.scenery.push({ canvas: art.canvas, density: layerDensity, depth })
}

export function wallOpenings(map: MapGrid): Opening[] {
    const width = map.cols * map.tileW
    const height = map.rows * map.tileH
    const across = Math.floor((width - OPENING.width) / OPENING.stepX / 2)
    const openings = []
    for (let y = OPENING.top; y + OPENING.height < height; y += OPENING.stepY)
        for (let i = -across; i <= across; i++)
            openings.push({
                x: width / 2 + i * OPENING.stepX - OPENING.width / 2,
                y,
                width: OPENING.width,
                height: OPENING.height,
            })
    return openings
}

export function cutOpenings(
    ctx: CanvasRenderingContext2D,
    openings: Opening[],
    outline: (opening: Opening) => Path2D,
) {
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    for (const opening of openings) ctx.fill(outline(opening))
    ctx.restore()
}

export function insideOpening(openings: Opening[], x: number, y: number, margin = 0) {
    return openings.some(
        (o) =>
            Math.abs(x - o.x - o.width / 2) < o.width / 2 + margin &&
            Math.abs(y - o.y - o.height / 2) < o.height / 2 + margin,
    )
}
