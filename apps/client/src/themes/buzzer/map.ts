import { createRandom, type Rng } from '../../core/random'
import { createArt, grain, radial, rect } from '../canvas'
import { paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool } from '../props'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import { paintBowl, paintRafters } from './arena'
import { paintBricks, paintTeams } from './bricks'
import type { Ctx } from './draw'
import { FURNITURE, HANGING, cageLamp } from './furniture'
import { paintLedges } from './ledges'

const RAFTERS = 0.3
const BOWL = 0.5
const LAMP_CHANCE = 0.42
const LAMP_REACH = 46
const LAMP_DROP = 11
const REFLECTION = 27

export function bakeBuzzerMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, RAFTERS, (c) =>
        paintRafters(c, map, createRandom(seed ^ 0xba1), RAFTERS, live),
    )
    sceneryLayer(ctx, map, density, live, BOWL, (c) =>
        paintBowl(c, map, createRandom(seed ^ 0xba2), BOWL, live),
    )
    const lamps = paintLamps(ctx, map, createRandom(seed ^ 0xba3), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xba4), FURNITURE)
    paintContacts(ctx, map)
    paintBricks(ctx, map, createRandom(seed ^ 0xba5))
    for (const { x, y } of lamps) {
        ctx.fillStyle = radial(ctx, x, y, REFLECTION, [
            [0, '#ffce87ac'],
            [1, '#ffad5100'],
        ])
        ctx.fillRect(x - REFLECTION, y - REFLECTION, REFLECTION * 2, REFLECTION - LAMP_DROP)
    }
    paintTeams(ctx, map)
    paintLedges(ctx, map, createRandom(seed ^ 0xba6))
    grain(ctx, 0, 0, w, h, 0.08, density, !!live?.scenery)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    return canvas
}

export function buzzerBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#0a1020', 0, 0, w, h)
    return canvas
}

function paintLamps(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        const x = ((from + to + 1) * map.tileW) / 2
        const col = Math.floor(x / map.tileW)
        if (row === 0 || to <= from || rng() > LAMP_CHANCE || map.solid(col, row + 2)) continue
        const top = (row + 1) * map.tileH
        const y = top + LAMP_DROP
        lampPool(ctx, map, density, live, { x, y }, LAMP_REACH, true, (c) => {
            c.fillStyle = radial(c, x, y, LAMP_REACH, [
                [0, '#ffe2a878'],
                [0.25, '#ffd08a38'],
                [0.6, '#ffc07412'],
                [1, '#ffc07400'],
            ])
            c.fillRect(x - LAMP_REACH, y - LAMP_REACH, LAMP_REACH * 2, LAMP_REACH * 2)
        })
        lamps.push({ x, y })
        cageLamp(ctx, x, top)
    }
    return lamps
}
