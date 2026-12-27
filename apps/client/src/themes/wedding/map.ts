import { createRandom, type Rng } from '../../core/random'
import { createArt, disc, glow, grain, rect, shade, stroke } from '../canvas'
import { openFloors, paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool, placeProps } from '../props'
import { lightSolids } from '../solidLight'
import { sceneryLayer } from '../scenery'
import type { Bulb, LiveMap, MapGrid, Point } from '../types'
import { paintCake } from './cake'
import { FURNITURE, HANGING, candle } from './decorations'
import { paintNight, paintParty } from './garden'

type Ctx = CanvasRenderingContext2D

const CANDLE_CHANCE = 0.34
const CANDLE_REACH = 32
const STRING_CHANCE = 0.42
const SWAG = 32
const PER_SWAG = 3
const BULBS = ['#ffd68c', '#ffe7b4', '#ffc49a']

export function bakeWeddingMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.3, (c) =>
        paintNight(c, w, h, createRandom(seed ^ 0xc50)),
    )
    sceneryLayer(ctx, map, density, live, 0.5, (c) =>
        paintParty(c, w, h, createRandom(seed ^ 0xc51)),
    )
    const lamps = paintCandles(ctx, map, createRandom(seed ^ 0xc52), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xc53), FURNITURE)
    paintContacts(ctx, map)
    paintCake(ctx, map, createRandom(seed ^ 0xc54))
    lightSolids(
        ctx,
        map,
        lamps.map(({ x, y }) => ({ x, y, color: '#ffcc87', reach: CANDLE_REACH, strength: 0.22 })),
    )
    grain(ctx, 0, 0, w, h, 0.07, density, !!live?.scenery)
    const hung = placeProps(map, seed, lamps, HANGING)
    paintFairyLights(ctx, map, createRandom(seed ^ 0xc55), hung, live)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    return canvas
}

export function weddingBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#0f1f28', 0, 0, w, h)
    return canvas
}

function paintCandles(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const { tileW: w, tileH: h } = map
    const open = openFloors(map)
    const lamps: Point[] = []
    for (const { row, from, to } of surfaces(map).floors) {
        if (to - from < 2 || rng() > CANDLE_CHANCE) continue
        const col = rng() < 0.5 ? from : to
        if (map.reserved?.(col, row - 1) || open[col] === row) continue
        const x = (col + 0.5) * w
        const y = row * h - 8
        lampPool(ctx, map, density, live, { x, y }, CANDLE_REACH, true, (c) =>
            glow(c, x, y, CANDLE_REACH, '#ffbc6e', 0.26),
        )
        candle(ctx, x, row * h)
        lamps.push({ x, y })
    }
    return lamps
}

function paintFairyLights(ctx: Ctx, map: MapGrid, rng: Rng, taken: Point[], live?: LiveMap) {
    const { tileW: w, tileH: h } = map
    let next = 0
    for (const { from, to, row } of surfaces(map).ceilings) {
        const y = (row + 1) * h
        const near = (left: number, right: number) =>
            taken.some((p) => p.y >= y && p.y < y + h && p.x > left && p.x < right)
        if (to === from || rng() > STRING_CHANCE) continue
        for (let x = from * w; x < (to + 1) * w; x += SWAG) {
            if (near(x - SWAG / 2, x + SWAG * 1.5)) continue
            stroke(ctx, `M${x} ${y}Q${x + SWAG / 2} ${y + 10} ${x + SWAG} ${y}`, '#40574f', 0.8)
            for (let i = 0; i < PER_SWAG; i++) {
                const t = (i + 0.5) / PER_SWAG
                const bulb = {
                    x: x + t * SWAG,
                    y: y + 20 * t * (1 - t) + 2,
                    color: BULBS[next++ % BULBS.length]!,
                }
                paintBulb(ctx, bulb, !live)
                live?.bulbs.push(bulb)
            }
        }
    }
}

function paintBulb(ctx: Ctx, { x, y, color }: Bulb, lit: boolean) {
    if (lit) glow(ctx, x, y, 6, color, 0.5)
    disc(ctx, shade(color, lit ? 0.3 : -0.14), x, y, 1.5)
    rect(ctx, '#40574f', x - 0.7, y - 2.4, 1.4, 1.2)
}
