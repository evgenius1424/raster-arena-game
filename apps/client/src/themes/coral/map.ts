import { createRandom, type Rng } from '../../core/random'
import { createArt, grain, radial, rect, rgba } from '../canvas'
import { paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool } from '../props'
import { lightSolids } from '../solidLight'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import type { Ctx } from './draw'
import { FURNITURE, HANGING, jellyfish } from './furniture'
import { DOLPHINS, drawDolphins, paintKingdom } from './kingdom'
import { fadeBorder, paintMasonry } from './masonry'
import { paintReef } from './reef'

const FAR = 0.3
const NEAR = 0.6
const LAMP_CHANCE = 0.5
const LAMP_REACH = 44
const JELLIES = ['#8fd6cf', '#f0c078', '#9fc4e0']

export function bakeCoralMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, FAR, (c) =>
        paintKingdom(c, map, createRandom(seed ^ 0xc01)),
    )
    sceneryLayer(ctx, map, density, live, NEAR, (c) =>
        paintReef(c, map, createRandom(seed ^ 0xc02), NEAR, live),
    )
    const lamps = paintJellies(ctx, map, createRandom(seed ^ 0xc03), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xc04), FURNITURE)
    ctx.globalAlpha = 0.6
    paintContacts(ctx, map)
    ctx.globalAlpha = 1
    paintMasonry(ctx, map, createRandom(seed ^ 0xc05))
    lightSolids(
        ctx,
        map,
        lamps.map(({ x, y }, i) => ({
            x,
            y,
            color: JELLIES[i % JELLIES.length]!,
            reach: LAMP_REACH,
            strength: 0.23,
        })),
    )
    fadeBorder(ctx, map)
    grain(ctx, 0, 0, w, h, 0.08, density, !!live?.scenery)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    if (live) live.flyover = dolphinPod(h, density)
    return canvas
}

export function coralBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#0c3049', 0, 0, w, h)
    return canvas
}

function dolphinPod(height: number, density: number) {
    const { width, height: tall } = DOLPHINS
    const { canvas, ctx } = createArt(width, tall, density)
    drawDolphins(ctx)
    return {
        art: { canvas, density, pivot: { x: width / 2, y: tall / 2 } },
        y: height * 0.27,
        bob: 14,
        crossMs: 21000,
        everyMs: 46000,
    }
}

function paintJellies(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        const x = ((from + to + 1) * map.tileW) / 2
        const col = Math.floor(x / map.tileW)
        if (to <= from || rng() > LAMP_CHANCE || map.solid(col, row + 2)) continue
        const y = (row + 1) * map.tileH + 12
        const color = JELLIES[lamps.length % JELLIES.length]!
        lampPool(ctx, map, density, live, { x, y }, LAMP_REACH, true, (c) => {
            c.fillStyle = radial(c, x, y, LAMP_REACH, [
                [0, rgba(color, 0.24)],
                [0.3, rgba(color, 0.13)],
                [0.65, rgba(color, 0.05)],
                [1, rgba(color, 0)],
            ])
            c.fillRect(x - LAMP_REACH, y - LAMP_REACH, LAMP_REACH * 2, LAMP_REACH * 2)
        })
        lamps.push({ x, y })
        jellyfish(ctx, x, y, color)
    }
    return lamps
}
