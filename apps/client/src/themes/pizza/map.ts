import { createRandom, type Rng } from '../../core/random'
import { createArt, glow, grain, rect } from '../canvas'
import { paintContacts, surfaces } from '../grid'
import { addProps, lampPool } from '../props'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import { paintBay } from './bay'
import { paintCrust } from './crust'
import type { Ctx } from './draw'
import { FURNITURE, HANGING, pendant } from './kitchen'
import { addCheese, addSprouts } from './melt'
import { addNeighbours } from './neighbours'
import { paintOven, placeOven } from './oven'
import { findPies } from './pies'
import { paintStreet } from './street'

const FAR = 0.3
const NEAR = 0.6
const LAMP_CHANCE = 0.2
const LAMP_REACH = 46

export function bakePizzaMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    const breeze = live ? (live.breeze = []) : undefined
    const random = (salt: number) => createRandom(seed ^ salt)
    sceneryLayer(ctx, map, density, live, FAR, (c) => paintBay(c, map, random(0xe01), FAR, live))
    sceneryLayer(ctx, map, density, live, NEAR, (c) => {
        const ledges = paintStreet(c, w, h - map.tileH, random(0xe03))
        addNeighbours(c, map, ledges, NEAR, density, random(0xe04), live)
    })
    const pies = findPies(map)
    const oven = placeOven(map)
    const lamps = paintLamps(ctx, map, random(0xe05), density, live)
    furnish(ctx, map, oven, random(0xe06))
    ctx.globalAlpha = 0.34
    paintContacts(ctx, map)
    ctx.globalAlpha = 1
    paintCrust(ctx, map, pies, random(0xe07))
    if (oven) paintOven(ctx, oven, density, random(0xe0b), live)
    addSprouts(ctx, breeze, map, density, random(0xe08))
    grain(ctx, 0, 0, w, h, 0.06, density, !!live)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    if (live) addCheese(live, map, pies, density, random(0xe0a))
    return canvas
}

export function pizzaBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#151327', 0, 0, w, h)
    return canvas
}

function paintLamps(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        const x = ((from + to + 1) * map.tileW) / 2
        const col = Math.floor(x / map.tileW)
        if (to <= from || row === 0 || rng() > LAMP_CHANCE) continue
        if (map.solid(col, row + 2) || map.reserved?.(col, row + 1)) continue
        const y = (row + 1) * map.tileH + 9
        lampPool(ctx, map, density, live, { x, y }, LAMP_REACH, true, (c) =>
            glow(c, x, y + 4, LAMP_REACH - 4, '#ffb768', 0.3),
        )
        pendant(ctx, x, y)
        lamps.push({ x, y })
    }
    return lamps
}

function furnish(ctx: Ctx, map: MapGrid, oven: Point | null, rng: Rng) {
    const bays = surfaces(map)
        .bays.filter(({ from, to }) => to - from >= 2)
        .map((bay) => ({ ...bay, rank: rng() }))
    bays.sort((a, b) => b.to - b.from - (a.to - a.from) || a.rank - b.rank)
    let next = 0
    for (const { row, from, to } of bays) {
        const col = firstClear(map, row, from + 1, to - 1)
        const [x, y] = [(col + 0.5) * map.tileW, row * map.tileH]
        if (col < 0 || (oven && Math.hypot(x - oven.x, y - oven.y) < 90)) continue
        FURNITURE[next]!(ctx, x, y)
        if (++next === FURNITURE.length) return
    }
}

function firstClear(map: MapGrid, row: number, from: number, to: number) {
    for (let col = from; col <= to; col++) if (isClear(map, col, row)) return col
    return -1
}

function isClear(map: MapGrid, col: number, row: number) {
    for (let r = row - 3; r < row; r++)
        for (let c = col - 1; c <= col + 1; c++)
            if (map.reserved?.(c, r) || map.solid(c, r)) return false
    return true
}
