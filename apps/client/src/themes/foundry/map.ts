import { createRandom, type Rng } from '../../core/random'
import { createArt, fill, grain, radial, rect, rgba, shade } from '../canvas'
import { paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool, placeProps } from '../props'
import { sceneryLayer } from '../scenery'
import type { Bulb, LiveMap, MapGrid, Point } from '../types'
import { HANGING, consoleDesk, crates, gasRack, weldingArm } from './decorations'
import { line, type Ctx } from './draw'
import { C } from './palette'
import { FREIGHTER, drawFreighter, paintSky, paintWorks } from './scenery'
import { paintFrame, paintSteel, paintTubes, tubeRuns } from './steel'

const LEDS = ['#45f3ff', '#ffb347', '#45f3ff', '#ff5fb8']
const SWAG = 32
const LONGEST_CABLE = 14
const LAMP_REACH = 46
const MACHINES = [weldingArm, consoleDesk, gasRack, crates]

export function bakeFoundryMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    const breeze = live ? (live.breeze = []) : undefined
    sceneryLayer(ctx, map, density, live, 0.3, (c) =>
        paintSky(c, map, createRandom(seed ^ 0xa11), breeze),
    )
    sceneryLayer(ctx, map, density, live, 0.6, (c) =>
        paintWorks(c, map, createRandom(seed ^ 0xa12), breeze),
    )
    const lamps = paintLamps(ctx, map, createRandom(seed ^ 0xa13), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xa14), MACHINES)
    ctx.globalAlpha = 0.75
    paintContacts(ctx, map)
    ctx.globalAlpha = 1
    paintSteel(ctx, map, createRandom(seed ^ 0xa15), breeze)
    paintFrame(ctx, w, h)
    grain(ctx, 0, 0, w, h, 0.1, density, !!live?.scenery)
    paintTubes(ctx, map, tubeRuns(map, seed))
    const hung = placeProps(map, seed, lamps, HANGING)
    paintCables(ctx, map, createRandom(seed ^ 0xa16), [...lamps, ...hung], live)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    if (live) live.flyover = freighterFlight(h, density)
    return canvas
}

export function foundryBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#0a1822', 0, 0, w, h)
    return canvas
}

function freighterFlight(height: number, density: number) {
    const { canvas, ctx } = createArt(FREIGHTER.width, FREIGHTER.height, density)
    drawFreighter(ctx)
    return {
        art: { canvas, density, pivot: { x: FREIGHTER.width / 2, y: FREIGHTER.height / 2 } },
        y: height * 0.2,
        bob: 4,
        crossMs: 36000,
        everyMs: 66000,
    }
}

function paintLamps(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (to <= from || rng() > 0.5) continue
        const x = ((from + to + 1) * map.tileW) / 2
        const top = (row + 1) * map.tileH
        const y = top + 8
        lampPool(ctx, map, density, live, { x, y }, LAMP_REACH, true, (c) => {
            c.fillStyle = radial(c, x, y, LAMP_REACH, [
                [0, rgba(C.amber, 0.55)],
                [0.25, rgba(C.amberGlow, 0.3)],
                [0.6, rgba(C.amberGlow, 0.1)],
                [1, rgba(C.amberGlow, 0)],
            ])
            c.fillRect(x - LAMP_REACH, y - LAMP_REACH, LAMP_REACH * 2, LAMP_REACH * 2)
        })
        lamps.push({ x, y })
        paintLamp(ctx, x, top)
    }
    return lamps
}

function paintLamp(ctx: Ctx, x: number, y: number) {
    rect(ctx, '#111824', x - 1.2, y, 2.4, 4)
    fill(ctx, '#111824', `M${x - 3} ${y + 2.4}H${x + 3}L${x + 9} ${y + 8}H${x - 9}Z`)
    fill(ctx, '#4d5d77', `M${x - 2.4} ${y + 3.2}H${x + 1}L${x + 2} ${y + 7}H${x - 7}Z`)
    rect(ctx, C.amber, x - 6.6, y + 8, 13.2, 2)
    rect(ctx, C.amberHot, x - 5.4, y + 8.2, 10.8, 1.2)
}

function paintCables(ctx: Ctx, map: MapGrid, rng: Rng, taken: Point[], live?: LiveMap) {
    let next = 0
    for (const { from, to, row } of surfaces(map).ceilings) {
        const y = (row + 1) * map.tileH
        const [left, right] = [from * map.tileW, (to + 1) * map.tileW]
        const busy = taken.some((p) => p.y >= y && p.y < y + map.tileH && p.x > left && p.x < right)
        if (busy || row === 0 || to - from >= LONGEST_CABLE || rng() > 0.6) continue
        for (let x = left; x < right; x += SWAG) {
            const sag = 5 + rng() * 4
            line(ctx, '#0e1521', `M${x} ${y}Q${x + SWAG / 2} ${y + sag * 2} ${x + SWAG} ${y}`, 1.7)
            line(
                ctx,
                '#6d7f9a',
                `M${x} ${y - 0.5}Q${x + SWAG / 2} ${y + sag * 2 - 0.5} ${x + SWAG} ${y - 0.5}`,
                0.5,
            )
            const bulb = { x: x + SWAG / 2, y: y + sag + 2.4, color: LEDS[next++ % LEDS.length]! }
            paintLed(ctx, bulb, !live)
            live?.bulbs.push(bulb)
        }
    }
}

function paintLed(ctx: Ctx, { x, y, color }: Bulb, lit: boolean) {
    if (lit) {
        ctx.fillStyle = radial(ctx, x, y, 7, [
            [0, rgba(color, 0.55)],
            [1, rgba(color, 0)],
        ])
        ctx.fillRect(x - 7, y - 7, 14, 14)
    }
    rect(ctx, '#0e1521', x - 2.2, y - 3, 4.4, 2)
    ctx.fillStyle = shade(color, lit ? 0.2 : -0.25)
    ctx.beginPath()
    ctx.roundRect(x - 1.5, y - 1.4, 3, 3.6, 1.3)
    ctx.fill()
}
