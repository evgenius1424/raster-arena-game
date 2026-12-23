import { createRandom, type Rng } from '../../core/random'
import { createArt, grain, hGradient, radial, rect, rgba, vGradient } from '../canvas'
import { forEachSolid, paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool } from '../props'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import { cabinets } from './cabinets'
import { FURNITURE, HANGING } from './furniture'
import { paintFloor, paintWindows } from './workplace'

type Ctx = CanvasRenderingContext2D

const NIGHT = '#1b1a25'
const TUBE_CHANCE = 0.5
const TUBE_REACH = 62

export function bakeOfficeMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.3, (c) =>
        paintWindows(c, w, h, createRandom(seed ^ 0xc40)),
    )
    sceneryLayer(ctx, map, density, live, 0.5, (c) =>
        paintFloor(c, w, h, createRandom(seed ^ 0xc41)),
    )
    const lamps = paintTubes(ctx, map, createRandom(seed ^ 0xc42), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xc43), FURNITURE)
    paintContacts(ctx, map)
    cabinets(ctx, map, createRandom(seed ^ 0xc44))
    paintTeams(ctx, map)
    fadeBorder(ctx, map)
    grain(ctx, 0, 0, w, h, 0.08, density, !!live?.scenery)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    return canvas
}

export function officeBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, NIGHT, 0, 0, w, h)
    return canvas
}

function paintTubes(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const { tileW: w, tileH: h } = map
    const lamps: Point[] = []
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (row === 0 || to - from < 1 || rng() > TUBE_CHANCE) continue
        const x = ((from + to + 1) * w) / 2,
            y = (row + 1) * h
        if (map.solid(Math.floor(x / w), row + 2)) continue
        lampPool(ctx, map, density, live, { x, y: y + 5 }, TUBE_REACH, true, (c) => {
            c.fillStyle = radial(c, x, y + 5, TUBE_REACH, [
                [0, '#dff6ea48'],
                [0.4, '#c4ece01c'],
                [1, '#b4e4e000'],
            ])
            c.fillRect(x - TUBE_REACH, y, TUBE_REACH * 2, TUBE_REACH)
        })
        rect(ctx, '#3c3e4a', x - 21, y, 42, 3)
        rect(ctx, '#8d919c', x - 21, y, 42, 0.7)
        rect(ctx, '#f2fff6', x - 18, y + 3, 36, 2)
        rect(ctx, '#aebdb8', x - 19.6, y + 2.6, 1.8, 2.8)
        rect(ctx, '#aebdb8', x + 17.8, y + 2.6, 1.8, 2.8)
        lamps.push({ x, y: y + 5 })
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

function fadeBorder(ctx: Ctx, map: MapGrid) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const veil: [number, string][] = [
        [0, NIGHT],
        [0.4, rgba(NIGHT, 0.8)],
        [1, rgba(NIGHT, 0.16)],
    ]
    for (const flip of [0, 1]) {
        ctx.save()
        ctx.translate(flip * w, 0)
        ctx.scale(flip ? -1 : 1, 1)
        ctx.fillStyle = hGradient(ctx, 0, map.tileW, veil)
        ctx.fillRect(0, 0, map.tileW, h)
        ctx.restore()
        ctx.save()
        ctx.translate(0, flip * h)
        ctx.scale(1, flip ? -1 : 1)
        ctx.fillStyle = vGradient(ctx, 0, map.tileH, veil)
        ctx.fillRect(0, 0, w, map.tileH)
        ctx.restore()
    }
}
