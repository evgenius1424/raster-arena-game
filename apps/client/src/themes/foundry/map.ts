import { createRandom, type Rng } from '../../core/random'
import { createArt, fill, grain, radial, rect, rgba, shade } from '../canvas'
import { paintContacts, surfaces } from '../grid'
import { addProps, furnishBays, lampPool, placeProps } from '../props'
import type { Bulb, LiveMap, MapGrid, Point } from '../types'
import { HANGING, consoleDesk, crates, gasRack, weldingArm } from './decorations'
import { line, type Ctx } from './draw'
import { C } from './palette'
import { FREIGHTER, drawFreighter, paintSky, paintWorks } from './scenery'
import { fadeBorder, paintSteel, paintTubes, tubeRuns } from './steel'

const LEDS = ['#45f3ff', '#ffb347', '#45f3ff', '#ff5fb8']
const SWAG = 32
const LONGEST_CABLE = 14
const LAMP_REACH = 46
const MACHINES = [weldingArm, consoleDesk, gasRack, crates]

export function bakeFoundryMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    const spot = crucibleSite(map)
    paintSky(ctx, map, createRandom(seed ^ 0xa11), spot, createRandom(seed ^ 0xa17))
    paintWorks(ctx, map, createRandom(seed ^ 0xa12), spot)
    const lamps = paintLamps(ctx, map, createRandom(seed ^ 0xa13), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xa14), MACHINES)
    paintContacts(ctx, map)
    paintSteel(ctx, map, createRandom(seed ^ 0xa15), spot, lamps)
    grain(ctx, 0, 0, w, h, 0.1, density)
    paintTubes(ctx, map, tubeRuns(map, seed))
    fadeBorder(ctx, map)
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

// Keep the hot opening in negative space, including on maps with narrow passages.
function crucibleSite(map: MapGrid) {
    const { tileW: w, tileH: h } = map
    const width = w * map.cols,
        height = h * map.rows
    const target = Math.min(height * 0.12, 74)
    let best = { x: width * 0.64, y: height * 0.42, r: target * 0.55 }
    let score = -Infinity
    const obstacles: Point[] = []
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++)
            if (map.solid(col, row) || map.reserved?.(col, row))
                obstacles.push({ x: (col + 0.5) * w, y: (row + 0.5) * h })
    for (let y = height * 0.24; y < height * 0.56; y += 8)
        for (let x = width * 0.18; x < width * 0.82; x += 8) {
            let distance = (target * 1.25) ** 2
            for (const p of obstacles) {
                const dx = Math.max(0, Math.abs(p.x - x) - w / 2)
                const dy = Math.max(0, Math.abs(p.y - y) - h / 2)
                distance = Math.min(distance, dx * dx + dy * dy)
            }
            const r = Math.sqrt(distance) / 1.25
            const value =
                r - 0.044 * Math.abs(x - width * 0.64) - 0.085 * Math.abs(y - height * 0.42)
            if (value > score) {
                best = { x, y, r: Math.max(target * 0.55, r) }
                score = value
            }
        }
    return best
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
                [0, rgba(C.amber, 0.46)],
                [0.25, rgba(C.amberGlow, 0.22)],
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
