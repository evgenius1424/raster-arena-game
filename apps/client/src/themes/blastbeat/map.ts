import { createRandom, type Rng } from '../../core/random'
import { createArt, disc, fill, grain, radial, rect } from '../canvas'
import { paintContacts, surfaces } from '../grid'
import { addProps, lampPool } from '../props'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import { emblem, paintAbbey, paintGig } from './abbey'
import { line, type Ctx } from './draw'
import { paintLake, paintRoadside } from './lake'
import { fadeBorder, mossCaps, paintMasonry, stageCaps, type Stonework } from './masonry'

interface Scene {
    far(ctx: Ctx, map: MapGrid, rng: Rng): void
    near(ctx: Ctx, map: MapGrid, rng: Rng): void
    work: Stonework
}

const FAR = 0.3
const NEAR = 0.55
const LAMP_CHANCE = 0.45
const LAMP_REACH = 46

export const ABBEY: Scene = {
    far: paintAbbey,
    near: paintGig,
    work: {
        material: 'blastbeat',
        tones: ['#a89ca2', '#9c9098', '#b0a4a4', '#968a94', '#a4989a'],
        mortar: '#2a1f2a',
        deep: '#1a0e16',
        caps: stageCaps,
    },
}

export const LAKE: Scene = {
    far: paintLake,
    near: paintRoadside,
    work: {
        material: 'breakdown',
        tones: ['#a3a79c', '#969b92', '#acae9e', '#8f968e', '#9da298'],
        mortar: '#1c2a26',
        deep: '#0c1f1c',
        caps: mossCaps,
    },
}

const HANGING = [
    { width: 26, length: 46, weight: 0.4, paint: pennant },
    { width: 40, length: 34, weight: 0.7, paint: cymbal },
]

export function bakeScene({ far, near, work }: Scene) {
    return (map: MapGrid, seed: number, density: number, live?: LiveMap) => {
        const w = map.cols * map.tileW
        const h = map.rows * map.tileH
        const { canvas, ctx } = createArt(w, h, density)
        sceneryLayer(ctx, map, density, live, FAR, (c) => far(c, map, createRandom(seed ^ 0xb01)))
        sceneryLayer(ctx, map, density, live, NEAR, (c) => near(c, map, createRandom(seed ^ 0xb02)))
        const lamps = paintLamps(ctx, map, createRandom(seed ^ 0xb03), density, live)
        ctx.globalAlpha = 0.7
        paintContacts(ctx, map)
        ctx.globalAlpha = 1
        paintMasonry(ctx, map, createRandom(seed ^ 0xb05), work)
        fadeBorder(ctx, map, work.deep)
        grain(ctx, 0, 0, w, h, 0.1, density, !!live?.scenery)
        addProps(ctx, map, seed, density, live, lamps, HANGING)
        return canvas
    }
}

export function plainBackground(color: string) {
    return (w: number, h: number, density: number) => {
        const { canvas, ctx } = createArt(w, h, density)
        rect(ctx, color, 0, 0, w, h)
        return canvas
    }
}

function paintLamps(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        const x = ((from + to + 1) * map.tileW) / 2
        const col = Math.floor(x / map.tileW)
        if (row === 0 || to <= from || rng() > LAMP_CHANCE || map.solid(col, row + 2)) continue
        const top = (row + 1) * map.tileH
        const y = top + 12
        lampPool(ctx, map, density, live, { x, y }, LAMP_REACH, true, (c) => {
            c.fillStyle = radial(c, x, y, LAMP_REACH, [
                [0, '#ffe0b070'],
                [0.25, '#ffc88a34'],
                [0.6, '#ffb87412'],
                [1, '#ffb87400'],
            ])
            c.fillRect(x - LAMP_REACH, y - LAMP_REACH, LAMP_REACH * 2, LAMP_REACH * 2)
        })
        lamps.push({ x, y })
        parCan(ctx, x, top)
    }
    return lamps
}

function parCan(ctx: Ctx, x: number, y: number) {
    line(ctx, '#17111a', `M${x} ${y}v4M${x - 5} ${y + 9}V${y + 4}H${x + 5}v5`, 1.4)
    fill(ctx, '#17111a', `M${x - 4} ${y + 3.6}h8l1.800 8.800h-11.600Z`)
    fill(ctx, '#4c4656', `M${x - 3.2} ${y + 4.4}h2l-.8 7.200h-2.600Z`)
    fill(ctx, '#ffe6bc', `M${x - 5} ${y + 11.6}h10l-1 2.200h-8Z`)
}

function pennant(ctx: Ctx) {
    rect(ctx, '#17111a', 1, 0, 24, 2.6)
    fill(ctx, '#17111a', 'M2 2H24V42L13 36L2 42Z')
    fill(ctx, '#7c1f30', 'M3 2.600H23V40L13 34.400L3 40Z')
    line(ctx, '#c9b08a', 'M4.600 4.400V37M21.400 4.400V37', 0.8)
    ctx.save()
    ctx.translate(13, 17)
    ctx.scale(0.82, 0.82)
    emblem(ctx, '#e6d4b4')
    disc(ctx, '#7c1f30', -1.6, -0.6, 1)
    disc(ctx, '#7c1f30', 1.6, -0.6, 1)
    ctx.restore()
}

function cymbal(ctx: Ctx) {
    line(ctx, '#17111a', 'M20 0V24', 1.6)
    line(ctx, '#8a8494', 'M20 0V24', 0.6)
    fill(ctx, '#17111a', 'M1 27Q14 25 17 21.600H23Q26 25 39 27Q30 30.600 20 30.600Q10 30.600 1 27Z')
    fill(
        ctx,
        '#c08f42',
        'M2.600 26.800Q14 25.600 17.400 22.400H22.600Q26 25.600 37.400 26.800Q29 29.600 20 29.600Q11 29.600 2.600 26.800Z',
    )
    line(ctx, '#ffe2a0', 'M8 26.600Q15 26 18 23.600M12 28.200Q18 28.800 24 28.400', 0.7)
}
