import { createRandom } from '../../core/random'
import { createArt, grain, rect } from '../canvas'
import { paintContacts } from '../grid'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid } from '../types'
import { paintCrust } from './crust'
import { paintBay } from './naples'

export function bakePizzaMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.35, (c) =>
        paintBay(c, map, createRandom(seed ^ 0xe01), density, live),
    )
    ctx.globalAlpha = 0.26
    paintContacts(ctx, map)
    ctx.globalAlpha = 1
    paintCrust(ctx, map, createRandom(seed ^ 0xe07), density, live)
    grain(ctx, 0, 0, w, h, 0.085, density, !!live?.scenery)
    return canvas
}

export function pizzaBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#18353c', 0, 0, w, h)
    return canvas
}
