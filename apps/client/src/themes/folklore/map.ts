import { weatherRandom } from '../../render/random'
import { createArt, grain, rect } from '../canvas'
import { forEachSolid, paintContacts } from '../grid'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid } from '../types'
import { masonry } from './bricks'
import { landscape, paintBird } from './scenery'
import { binding, type Ctx } from './ornament'

export function bakeFolkloreMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.48, (c) => landscape(c, map, weatherRandom(seed ^ 716)))
    paintBird(ctx, map)
    paintContacts(ctx, map)
    masonry(ctx, map, weatherRandom(seed ^ 144))
    ctx.globalAlpha = 0.8
    binding(ctx, w, h)
    ctx.globalAlpha = 1
    paintTeams(ctx, map)
    grain(ctx, 0, 0, w, h, 0.14, density, !!live?.scenery)
    return canvas
}

export function folkloreBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#110f1b', 0, 0, w, h)
    return canvas
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        rect(ctx, team === 'red' ? '#cf3a42' : '#3a72e0', col * w, row * h + 3, w, h - 5)
        rect(ctx, team === 'red' ? '#ff9c9c' : '#93c2ff', col * w, row * h + 3, w, 2)
    })
}
