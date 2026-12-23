import { createArt } from './canvas'
import type { LiveMap, MapGrid, Point } from './types'

type Paint = (ctx: CanvasRenderingContext2D) => void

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

export function clearSpot(map: MapGrid, across: number, down: number): Point & { r: number } {
    const h = map.rows * map.tileH
    const r = Math.min(h * 0.112, 68)
    const reach = r * 1.2
    let best = { x: 0, y: 0, cost: Infinity }
    for (let row = map.rows * 0.3; row < map.rows * 0.56; row++)
        for (let col = 5; col < map.cols - 4; col++) {
            const x = col * map.tileW
            const y = row * map.tileH
            let cost = Math.abs(col / map.cols - across) * 9 + Math.abs(row / map.rows - down) * 9
            for (let ty = y - reach; ty <= y + reach; ty += map.tileH)
                for (let tx = x - reach; tx <= x + reach; tx += map.tileW / 2)
                    if (
                        Math.hypot(tx - x, ty - y) < reach &&
                        map.solid(Math.floor(tx / map.tileW), Math.floor(ty / map.tileH))
                    )
                        cost += 0.5
            if (cost < best.cost) best = { x, y, cost }
        }
    return { x: best.x, y: best.y, r }
}
