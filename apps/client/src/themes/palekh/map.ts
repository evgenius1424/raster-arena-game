import { createRandom, type Rng } from '../../core/random'
import { createArt, disc, fill, grain, radial, rect, rgba, shade, vGradient } from '../canvas'
import { forEachSolid, paintContacts, solidRuns, surfaces } from '../grid'
import { materialAt, materials, paintPlatforms } from '../materials'
import { addProps, furnishBays, lampPool, placeProps } from '../props'
import { sceneryLayer } from '../scenery'
import type { Bulb, LiveMap, MapGrid, Point } from '../types'
import { HANGING, birch, leshy, stove, toadstools, waystone } from './decorations'
import { paintFlights } from './flights'
import { P } from './palette'
import { leafFan, paintLand, paintSky } from './scenery'

type Ctx = CanvasRenderingContext2D

const LOG = 8
const LOGS = ['#5b3a2b', '#64412e', '#553628', '#6a4732', '#5f3c30']
const LACE = 8
const SWAG = 32
const PER_SWAG = 2
const LONGEST_STRING = 14
const BERRIES = ['#ff7a3c', '#ffc34a', '#ff5a48', '#ffd98a']
const FLOWERS = ['#ff8a5c', '#ffd35c', '#f4e6d0', '#6fc6e8', '#e86a8a']
const GRASS = ['#3f7440', '#5b9348', '#2f5c3c', '#7fae52']
const FURNITURE = [birch, leshy, toadstools, stove, waystone, birch]

export function bakePalekhMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.3, (c) => paintSky(c, w, h, createRandom(seed ^ 0xb40)))
    sceneryLayer(ctx, map, density, live, 0.6, (c) =>
        paintLand(c, w, h, createRandom(seed ^ 0xb41)),
    )
    const lamps = paintLamps(ctx, map, createRandom(seed ^ 0xb42), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xb43), FURNITURE)
    paintAppleBranches(ctx, map, createRandom(seed ^ 0xb44))
    paintContacts(ctx, map)
    paintLogs(ctx, map, createRandom(seed ^ 0xb45))
    paintPlatforms(ctx, map, 'palekh')
    paintTeams(ctx, map)
    grain(ctx, 0, 0, w, h, 0.1, density, !!live?.scenery)
    paintLace(ctx, map)
    paintFloors(ctx, map, createRandom(seed ^ 0xb46))
    const hung = placeProps(map, seed, lamps, HANGING)
    paintBerryStrings(ctx, map, createRandom(seed ^ 0xb47), [...lamps, ...hung], live)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    live?.flyovers.push(...paintFlights(h, density))
    return canvas
}

export function palekhBackground(w: number, h: number, density: number) {
    const { ctx, canvas } = createArt(w, h, density)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, P.lacquer],
        [1, '#1c0f16'],
    ])
    ctx.fillRect(0, 0, w, h)
    return canvas
}

function paintLamps(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (to <= from || rng() > 0.45) continue
        const x = ((from + to + 1) * map.tileW) / 2,
            y = (row + 1) * map.tileH + 13
        lampPool(ctx, map, density, live, { x, y }, 46, true, (c) => {
            c.fillStyle = radial(c, x, y, 46, [
                [0, '#ffb24a70'],
                [0.3, '#f08a2e3c'],
                [1, '#f0802000'],
            ])
            c.fillRect(x - 46, y - 46, 92, 92)
        })
        lamps.push({ x, y })
        paintLantern(ctx, x, y)
    }
    return lamps
}

function paintLantern(ctx: Ctx, x: number, y: number) {
    rect(ctx, P.goldDark, x - 0.5, y - 13, 1, 6)
    fill(ctx, P.gold, `M${x - 6} ${y - 5} L${x - 2} ${y - 8.6} H${x + 2} L${x + 6} ${y - 5}Z`)
    ctx.fillStyle = radial(ctx, x, y + 0.6, 7, [
        [0, '#fffbe0'],
        [0.5, '#ffd772'],
        [1, '#ec8f34'],
    ])
    ctx.fill(new Path2D(`M${x - 4.6} ${y - 5} H${x + 4.6} L${x + 3.4} ${y + 5.6} H${x - 3.4}Z`))
    ctx.strokeStyle = P.goldDark
    ctx.lineWidth = 0.9
    ctx.stroke(
        new Path2D(
            `M${x - 4.6} ${y - 5} L${x - 3.4} ${y + 5.6} M${x + 4.6} ${y - 5} L${x + 3.4} ${y + 5.6} M${x} ${y - 5} V${y + 5.6}`,
        ),
    )
    fill(ctx, P.gold, `M${x - 4.4} ${y + 5} H${x + 4.4} L${x} ${y + 9.6}Z`)
}

function paintAppleBranches(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const taken: Point[] = []
    for (const { x, y, dx } of surfaces(map).walls) {
        const near = taken.some((p) => Math.abs(p.x - x) < 130 && Math.abs(p.y - y) < 96)
        if (near || rng() > 0.2) continue
        const col = Math.floor(x / w) + (dx > 0 ? 0 : -1)
        const row = y / h
        const clear = [0, 1].every((c) =>
            [-1, 0, 1].every(
                (r) => !map.solid(col + c * dx, row + r) && !map.reserved?.(col + c * dx, row + r),
            ),
        )
        if (!clear) continue
        taken.push({ x, y })
        paintAppleBranch(ctx, x, y + h * 0.7, dx, 36 + rng() * 14)
    }
}

function paintAppleBranch(ctx: Ctx, x: number, y: number, dx: number, length: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(dx, 1)
    ctx.strokeStyle = '#5b3826'
    ctx.lineWidth = 2.6
    ctx.stroke(new Path2D(`M-1 1 Q${length * 0.4} 2 ${length * 0.6} -7`))
    ctx.lineWidth = 1.5
    ctx.stroke(
        new Path2D(
            `M${length * 0.58} -6 Q${length * 0.8} -13 ${length} -11 M${length * 0.3} 0 Q${length * 0.42} -11 ${length * 0.56} -17`,
        ),
    )
    const leaves = { dark: '#1c4632', mid: '#33704a', light: '#74ab5e' }
    for (const [t, lift, turn] of [
        [0.26, 5, -0.3],
        [0.54, 19, 0.1],
        [0.7, 11, 0.3],
        [1, 12, 0.7],
    ] as const)
        leafFan(ctx, length * t, -lift, 6.6, turn, leaves)
    for (const [t, drop] of [
        [0.46, 4],
        [0.84, 2],
    ] as const) {
        const at = length * t
        rect(ctx, '#5b3826', at - 0.3, -7, 0.6, 6 + drop)
        ctx.fillStyle = radial(ctx, at - 1, drop, 5.4, [
            [0, '#fff2b4'],
            [0.5, '#f0b437'],
            [1, '#b56f1d'],
        ])
        ctx.beginPath()
        ctx.arc(at, drop + 1, 3.4, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.restore()
}

function paintLogs(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of solidRuns(map)) {
        const left = from * w
        const right = (to + 1) * w
        for (let y = row * h; y < (row + 1) * h; y += LOG) {
            for (let x = left; x < right; ) {
                const width = Math.min(right - x, 40 + rng() * 70)
                paintLog(ctx, x, y, width, rng)
                x += width
            }
            if (from > 0) paintLogEnd(ctx, left + LOG / 2, y + LOG / 2)
            if (to < map.cols - 1) paintLogEnd(ctx, right - LOG / 2, y + LOG / 2)
        }
    }
    forEachSolid(map, (col, row) => {
        if (!map.solid(col, row + 1)) rect(ctx, '#1c0f10', col * w, row * h + h - 1.6, w, 1.6)
    })
}

function paintLog(ctx: Ctx, x: number, y: number, width: number, rng: Rng) {
    const color = LOGS[Math.floor(rng() * LOGS.length)]!
    ctx.fillStyle = vGradient(ctx, y, y + LOG, [
        [0, shade(color, -0.3)],
        [0.22, shade(color, 0.17)],
        [0.5, color],
        [1, shade(color, -0.62)],
    ])
    ctx.fillRect(x, y, width, LOG)
    ctx.strokeStyle = rgba(shade(color, -0.5), 0.55)
    ctx.lineWidth = 0.5
    for (let i = 0; i < width / 16; i++) {
        const at = x + rng() * (width - 10)
        const line = y + 2 + rng() * 4
        ctx.stroke(new Path2D(`M${at} ${line} q4 ${rng() - 0.5} ${5 + rng() * 9} 0`))
    }
    if (rng() < 0.4 && width > 16) {
        const at = x + 6 + rng() * (width - 12)
        disc(ctx, shade(color, -0.5), at, y + 4, 1.5)
        disc(ctx, shade(color, 0.12), at, y + 4, 0.8)
    }
    rect(ctx, '#20110f', x + width - 0.7, y, 0.7, LOG)
}

function paintLogEnd(ctx: Ctx, x: number, y: number) {
    disc(ctx, '#241310', x, y, LOG / 2)
    disc(ctx, '#a87848', x, y, LOG / 2 - 0.6)
    disc(ctx, '#855a34', x, y, 2.3)
    disc(ctx, '#b98a55', x, y, 1.6)
    disc(ctx, '#7a5030', x, y, 0.7)
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        rect(ctx, team === 'red' ? '#cf3a42' : '#3a72e0', col * w, row * h + 3, w, h - 5)
        rect(ctx, team === 'red' ? '#ff9c9c' : '#93c2ff', col * w, row * h + 3, w, 2)
    })
}

function paintLace(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (row === 0 || materialAt(map, 'palekh', from, row) === 'glazed') continue
        const y = (row + 1) * h
        const width = (to - from + 1) * w
        rect(ctx, '#7d4f2a', from * w, y - 2, width, 2.6)
        rect(ctx, '#d9a65a', from * w, y - 2, width, 0.8)
        for (let x = from * w; x < (to + 1) * w; x += LACE) {
            fill(
                ctx,
                '#b98142',
                `M${x + 0.5} ${y} h7 q-.4 3 -2.4 3.4 l-1.1 2 l-1.1 -2 q-2 -.4 -2.4 -3.4Z`,
            )
            disc(ctx, '#3a2018', x + LACE / 2, y + 1.7, 0.9)
        }
    }
}

function paintFloors(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { from, to, row } of surfaces(map).floors) {
        const y = row * h
        const left = from * w
        const right = (to + 1) * w
        if (materialAt(map, 'palekh', from, row) !== materials.palekh[0]) {
            rect(ctx, P.goldDark, left, y, right - left, 2.4)
            rect(ctx, '#ffdc8a', left, y, right - left, 1.2)
            continue
        }
        paintMoss(ctx, left, right, y, rng)
        for (let x = left + 2; x < right - 2; x += 5 + rng() * 15) {
            if (rng() < 0.2) paintFlower(ctx, x, y, rng)
            else paintTuft(ctx, x, y, rng)
        }
    }
}

function paintMoss(ctx: Ctx, left: number, right: number, y: number, rng: Rng) {
    let path = `M${left} ${y} V${y + 2.4}`
    for (let x = left; x < right; ) {
        const next = Math.min(right, x + 5 + rng() * 9)
        path += ` Q${(x + next) / 2} ${y + 3 + rng() * 5} ${next} ${y + 2.4}`
        x = next
    }
    fill(ctx, '#345f3a', `${path} V${y}Z`)
    rect(ctx, '#5f9a4c', left, y, right - left, 1.9)
    rect(ctx, '#a9d06c', left, y, right - left, 0.9)
}

function paintTuft(ctx: Ctx, x: number, y: number, rng: Rng) {
    for (let i = -1; i <= 1; i++) {
        const lean = i * 1.6 + rng() - 0.5
        const height = 2 + rng() * 3
        const color = GRASS[Math.floor(rng() * GRASS.length)]!
        fill(
            ctx,
            color,
            `M${x + i - 0.6} ${y + 0.6} L${x + i + lean} ${y - height} L${x + i + 0.8} ${y + 0.6}Z`,
        )
    }
}

function paintFlower(ctx: Ctx, x: number, y: number, rng: Rng) {
    const top = y - 4 - rng() * 2.6
    const color = FLOWERS[Math.floor(rng() * FLOWERS.length)]!
    rect(ctx, '#4d8a45', x - 0.3, top, 0.7, y - top)
    fill(ctx, '#5b9a4c', `M${x} ${y - 1} q3 -2.4 3.6 -.6 q-1.6 1.4 -3.6 .6Z`)
    for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5
        disc(ctx, color, x + Math.cos(angle) * 1.2, top + Math.sin(angle) * 1.2, 0.95)
    }
    disc(ctx, '#7a4a1c', x, top, 0.7)
}

function paintBerryStrings(ctx: Ctx, map: MapGrid, rng: Rng, taken: Point[], live?: LiveMap) {
    const { tileW: w, tileH: h } = map
    let next = 0
    for (const { from, to, row } of surfaces(map).ceilings) {
        const y = (row + 1) * h
        const near = (from: number, to: number) =>
            taken.some((p) => p.y >= y && p.y < y + h && p.x > from && p.x < to)
        const [left, right] = [from * w, (to + 1) * w]
        const short = to - from < LONGEST_STRING
        if ((short && near(left, right)) || rng() > 0.35) continue
        for (let x = left; x < right; x += SWAG) {
            if (near(x - SWAG / 2, x + SWAG * 1.5)) continue
            ctx.strokeStyle = '#6f8f3e'
            ctx.lineWidth = 0.9
            ctx.stroke(new Path2D(`M${x} ${y} Q${x + SWAG / 2} ${y + 11} ${x + SWAG} ${y}`))
            for (let i = 0; i < PER_SWAG; i++) {
                const t = (i + 0.5) / PER_SWAG
                const bulb = {
                    x: x + t * SWAG,
                    y: y + 22 * t * (1 - t) + 2.8,
                    color: BERRIES[next++ % BERRIES.length]!,
                }
                paintBerries(ctx, bulb, !live)
                live?.bulbs.push(bulb)
            }
        }
    }
}

function paintBerries(ctx: Ctx, { x, y, color }: Bulb, lit: boolean) {
    if (lit) {
        ctx.fillStyle = radial(ctx, x, y, 7, [
            [0, rgba(color, 0.5)],
            [1, rgba(color, 0)],
        ])
        ctx.fillRect(x - 7, y - 7, 14, 14)
    }
    fill(
        ctx,
        '#5f9148',
        `M${x} ${y - 2} q-5 -3 -7 .6 q4 2.4 7 -.6Z M${x} ${y - 2} q5 -3 7 .6 q-4 2.4 -7 -.6Z`,
    )
    for (const [dx, dy] of [
        [-1.8, 0.2],
        [1.8, 0.2],
        [0, 1.9],
    ] as const)
        disc(ctx, shade(color, lit ? 0.1 : -0.14), x + dx, y + dy, 1.7)
}
