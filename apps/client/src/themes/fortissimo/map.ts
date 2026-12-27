import { createRandom, type Rng } from '../../core/random'
import { createArt, grain, radial, rect } from '../canvas'
import { forEachSolid, openFloors, paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool } from '../props'
import { lightSolids } from '../solidLight'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import { FURNITURE, HANGING, footlight } from './furniture'
import { paintHouse, paintStage } from './hall'
import { panelling } from './panelling'

type Ctx = CanvasRenderingContext2D

const FOOTLIGHT_CHANCE = 0.4
const FOOTLIGHT_REACH = 34

export function bakeFortissimoMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.3, (c) =>
        paintStage(c, w, h, createRandom(seed ^ 0xb40)),
    )
    sceneryLayer(ctx, map, density, live, 0.5, (c) =>
        paintHouse(c, w, h, createRandom(seed ^ 0xb41)),
    )
    const lamps = paintFootlights(ctx, map, createRandom(seed ^ 0xb42), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xb43), FURNITURE)
    paintContacts(ctx, map)
    panelling(ctx, map, createRandom(seed ^ 0xb44))
    paintTeams(ctx, map)
    lightSolids(
        ctx,
        map,
        lamps.map(({ x, y }) => ({
            x,
            y,
            color: '#ffca78',
            reach: FOOTLIGHT_REACH,
            strength: 0.37,
        })),
    )
    grain(ctx, 0, 0, w, h, 0.1, density, !!live?.scenery)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    return canvas
}

export function fortissimoBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#1c0b14', 0, 0, w, h)
    return canvas
}

function paintFootlights(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const { tileW: w, tileH: h } = map
    const open = openFloors(map)
    const lamps: Point[] = []
    for (const { row, from, to } of surfaces(map).floors) {
        if (to - from < 2 || rng() > FOOTLIGHT_CHANCE) continue
        const col = rng() < 0.5 ? from : to
        if (map.reserved?.(col, row - 1) || open[col] === row) continue
        const x = (col + 0.5) * w,
            y = row * h
        lampPool(ctx, map, density, live, { x, y: y - 5 }, FOOTLIGHT_REACH, true, (c) => {
            c.fillStyle = radial(c, x, y - 5, FOOTLIGHT_REACH, [
                [0, '#ffc06a40'],
                [0.4, '#ffa84a20'],
                [1, '#ff983a00'],
            ])
            c.fillRect(
                x - FOOTLIGHT_REACH,
                y - 5 - FOOTLIGHT_REACH,
                FOOTLIGHT_REACH * 2,
                FOOTLIGHT_REACH * 2,
            )
        })
        footlight(ctx, x, y)
        lamps.push({ x, y: y - 5 })
    }
    return lamps
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        rect(ctx, team === 'red' ? '#d5404e' : '#3a72e0', col * w, row * h + 3, w, h - 5)
        rect(ctx, team === 'red' ? '#ff9c9c' : '#93c2ff', col * w, row * h + 3, w, 2)
    })
}
