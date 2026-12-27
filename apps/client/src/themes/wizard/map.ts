import { createRandom, type Rng } from '../../core/random'
import { createArt, grain, radial, rect, rgba } from '../canvas'
import { paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool } from '../props'
import { lightSolids } from '../solidLight'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import { HANGING, armillary, cauldron, lantern, lectern, mushrooms } from './decorations'
import type { Ctx } from './draw'
import { paintFrame, paintMasonry } from './masonry'
import { W } from './palette'
import { DRAGON, drawDragon, paintHeavens, paintValley } from './valley'

const LAMP_REACH = 50
const FURNITURE = [cauldron, lectern, mushrooms, armillary]

export function bakeWizardMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.3, (c) =>
        paintHeavens(c, map, createRandom(seed ^ 0xe11)),
    )
    sceneryLayer(ctx, map, density, live, 0.6, (c) =>
        paintValley(c, map, createRandom(seed ^ 0xe12)),
    )
    const lamps = paintLanterns(ctx, map, createRandom(seed ^ 0xe13), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xe14), FURNITURE)
    ctx.globalAlpha = 0.75
    paintContacts(ctx, map)
    ctx.globalAlpha = 1
    paintMasonry(ctx, map, createRandom(seed ^ 0xe15), density)
    lightSolids(
        ctx,
        map,
        lamps.map(({ x, y }) => ({ x, y, color: '#ffdb93', reach: LAMP_REACH, strength: 0.36 })),
    )
    paintFrame(ctx, w, h, density)
    grain(ctx, 0, 0, w, h, 0.1, density, !!live?.scenery)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    if (live) live.flyover = dragonFlight(h, density)
    return canvas
}

export function wizardBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, W.night, 0, 0, w, h)
    return canvas
}

function dragonFlight(height: number, density: number) {
    const { canvas, ctx } = createArt(DRAGON.width, DRAGON.height, density)
    drawDragon(ctx)
    return {
        art: { canvas, density, pivot: { x: DRAGON.width / 2, y: DRAGON.height / 2 } },
        y: height * 0.24,
        bob: 9,
        crossMs: 26000,
        everyMs: 62000,
    }
}

function paintLanterns(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        const x = ((from + to + 1) * map.tileW) / 2
        const col = Math.floor(x / map.tileW)
        if (to <= from || rng() > 0.55 || map.solid(col, row + 2)) continue
        const top = (row + 1) * map.tileH
        const y = top + 12
        lampPool(ctx, map, density, live, { x, y }, LAMP_REACH, true, (c) => {
            c.fillStyle = radial(c, x, y, LAMP_REACH, [
                [0, rgba('#ffdb93', 0.6)],
                [0.25, rgba('#ffc065', 0.28)],
                [0.6, rgba('#ffab55', 0.09)],
                [1, rgba('#ffab55', 0)],
            ])
            c.fillRect(x - LAMP_REACH, y - LAMP_REACH, LAMP_REACH * 2, LAMP_REACH * 2)
        })
        lamps.push({ x, y })
        lantern(ctx, x, top)
    }
    return lamps
}
