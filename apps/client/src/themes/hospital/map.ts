import { createRandom, type Rng } from '../../core/random'
import { createArt, disc, grain, radial, rect } from '../canvas'
import { forEachSolid, openFloors, paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool } from '../props'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import { FURNITURE, HANGING } from './furniture'
import { H } from './palette'
import { paintGallery, paintTheatre } from './theatre'
import { tiling } from './tiling'

type Ctx = CanvasRenderingContext2D

const LAMP_CHANCE = 0.42
const LAMP_REACH = 40

export function bakeHospitalMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.3, (c) =>
        paintGallery(c, w, h, createRandom(seed ^ 0xc40)),
    )
    sceneryLayer(ctx, map, density, live, 0.5, (c) =>
        paintTheatre(c, map, w, h, createRandom(seed ^ 0xc41)),
    )
    const lamps = paintNightLights(ctx, map, createRandom(seed ^ 0xc42), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xc43), FURNITURE)
    paintContacts(ctx, map)
    tiling(ctx, map, createRandom(seed ^ 0xc44))
    paintTeams(ctx, map)
    grain(ctx, 0, 0, w, h, 0.07, density, !!live?.scenery)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    return canvas
}

export function hospitalBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, H.deep, 0, 0, w, h)
    return canvas
}

function paintNightLights(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const { tileW: w, tileH: h } = map
    const open = openFloors(map)
    const lamps: Point[] = []
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (row === 0 || rng() > LAMP_CHANCE) continue
        const col = from + Math.floor(rng() * (to - from + 1))
        if (map.reserved?.(col, row + 1) || open[col] === row) continue
        const x = (col + 0.5) * w,
            y = (row + 1) * h
        lampPool(ctx, map, density, live, { x, y: y + 4 }, LAMP_REACH, true, (c) => {
            c.fillStyle = radial(c, x, y + 4, LAMP_REACH, [
                [0, '#fff0c44a'],
                [0.4, '#ffe2a01e'],
                [1, '#ffd99000'],
            ])
            c.fillRect(x - LAMP_REACH, y + 4 - LAMP_REACH, LAMP_REACH * 2, LAMP_REACH * 2)
        })
        rect(ctx, '#38525a', x - 9, y - 0.4, 18, 2.4)
        rect(ctx, '#fff6dc', x - 7.4, y + 1.6, 14.8, 1.8)
        disc(ctx, '#89a3a8', x - 8.4, y + 1.8, 0.9)
        disc(ctx, '#89a3a8', x + 8.4, y + 1.8, 0.9)
        lamps.push({ x, y: y + 4 })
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
