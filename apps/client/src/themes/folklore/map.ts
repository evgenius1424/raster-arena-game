import { createRandom, type Rng } from '../../core/random'
import { createArt, disc, fill, grain, radial, rect, vGradient } from '../canvas'
import { forEachSolid, paintContacts, surfaces } from '../grid'
import { materialAt, materials, paintPlatforms } from '../materials'
import { addProps, furnishBays, lampPool } from '../props'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid, Point } from '../types'
import { PLATFORMS, paintBricks, paintTrim } from './bricks'
import {
    HANGING,
    birch,
    gzhelTeapot,
    leafFan,
    leshy,
    toadstools,
    toyHorse,
    toyLady,
} from './decorations'
import { paintFlights } from './flights'
import { P } from './palette'
import { paintLand, paintSky } from './scenery'

type Ctx = CanvasRenderingContext2D

const FLOWERS = ['#e88a68', '#ecc766', '#efe2cc']
const GRASS = ['#4f7a4c', '#6b9658', '#43694a']
const FURNITURE = [small(birch, 0.66), small(leshy, 0.66), small(toadstools, 0.66)]
const TOYS = [toyHorse, gzhelTeapot, toyLady].map((toy) => small(toy, 0.5))
const TOY_ROOM = 220
const FURNITURE_ROOM = 48

export function bakeFolkloreMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.3, (c) => paintSky(c, w, h, createRandom(seed ^ 0xb40)))
    sceneryLayer(ctx, map, density, live, 0.6, (c) =>
        paintLand(c, w, h, createRandom(seed ^ 0xb41)),
    )
    const lamps = paintLamps(ctx, map, createRandom(seed ^ 0xb42), density, live)
    const furniture = furnishBays(ctx, map, createRandom(seed ^ 0xb43), FURNITURE)
    paintAppleBranches(ctx, map, createRandom(seed ^ 0xb44))
    paintToys(ctx, map, createRandom(seed ^ 0xb47), furniture)
    ctx.save()
    ctx.globalAlpha = 0.4
    paintContacts(ctx, map)
    ctx.restore()
    paintBricks(ctx, map, createRandom(seed ^ 0xb45))
    paintPlatforms(ctx, map, 'folklore', PLATFORMS)
    paintTeams(ctx, map)
    grain(ctx, 0, 0, w, h, 0.04, density, !!live?.scenery)
    paintTrim(ctx, map)
    paintFloors(ctx, map, createRandom(seed ^ 0xb46))
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    live?.flyovers.push(...paintFlights(h, density))
    return canvas
}

export function folkloreBackground(w: number, h: number, density: number) {
    const { ctx, canvas } = createArt(w, h, density)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, P.lacquer],
        [1, '#1c0f16'],
    ])
    ctx.fillRect(0, 0, w, h)
    return canvas
}

function small(paint: typeof birch, scale: number): typeof birch {
    return (ctx, x, y) => {
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(scale, scale)
        paint(ctx, 0, 0)
        ctx.restore()
    }
}

function paintToys(ctx: Ctx, map: MapGrid, rng: Rng, furniture: Point[]) {
    const { tileW: w, tileH: h } = map
    const taken: Point[] = []
    for (const { from, to, row } of surfaces(map).floors) {
        if (to - from < 1) continue
        const col = rng() < 0.5 ? from : to
        const x = (col + 0.5) * w
        const y = row * h
        const near =
            taken.some((p) => Math.hypot(p.x - x, p.y - y) < TOY_ROOM) ||
            furniture.some((p) => Math.hypot(p.x - x, p.y - y) < FURNITURE_ROOM)
        const clear = [1, 2, 3].every(
            (r) => !map.solid(col, row - r) && !map.reserved?.(col, row - r),
        )
        if (near || !clear) continue
        TOYS[taken.length % TOYS.length]!(ctx, x, y)
        taken.push({ x, y })
    }
}

function paintLamps(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (to <= from || rng() > 0.2) continue
        const x = ((from + to + 1) * map.tileW) / 2,
            y = (row + 1) * map.tileH + 13
        lampPool(ctx, map, density, live, { x, y }, 34, true, (c) => {
            c.fillStyle = radial(c, x, y, 34, [
                [0, '#ffc46a48'],
                [0.3, '#f09a3e20'],
                [1, '#f0903000'],
            ])
            c.fillRect(x - 34, y - 34, 68, 68)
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
        if (near || rng() > 0.09) continue
        const col = Math.floor(x / w) + (dx > 0 ? 0 : -1)
        const row = y / h
        const clear = [0, 1].every((c) =>
            [-1, 0, 1].every(
                (r) => !map.solid(col + c * dx, row + r) && !map.reserved?.(col + c * dx, row + r),
            ),
        )
        if (!clear) continue
        taken.push({ x, y })
        paintAppleBranch(ctx, x, y + h * 0.7, dx, 26 + rng() * 8)
    }
}

function paintAppleBranch(ctx: Ctx, x: number, y: number, dx: number, length: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(dx, 1)
    ctx.strokeStyle = '#5b3826'
    ctx.lineWidth = 1.7
    ctx.stroke(new Path2D(`M-1 1 Q${length * 0.4} 2 ${length * 0.6} -7`))
    ctx.lineWidth = 1
    ctx.stroke(
        new Path2D(
            `M${length * 0.58} -6 Q${length * 0.8} -13 ${length} -11 M${length * 0.3} 0 Q${length * 0.42} -11 ${length * 0.56} -17`,
        ),
    )
    const leaves = { dark: '#1c4632', mid: '#33704a', light: '#74ab5e' }
    for (const [t, lift, turn] of [
        [0.26, 5, -0.3],
        [0.54, 18, 0.1],
        [0.7, 11, 0.3],
        [1, 12, 0.7],
    ] as const)
        leafFan(ctx, length * t, -lift, 4.4, turn, leaves)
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
        ctx.arc(at, drop + 1, 2.5, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.restore()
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

function paintFloors(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { from, to, row } of surfaces(map).floors) {
        const y = row * h
        const left = from * w
        const right = (to + 1) * w
        if (materialAt(map, 'folklore', from, row) !== materials.folklore[0]) {
            rect(ctx, '#e9c883', left, y, right - left, 1.1)
            continue
        }
        rect(ctx, '#47704a', left, y, right - left, 2.2)
        rect(ctx, '#8fb56c', left, y, right - left, 0.9)
        for (let x = left + 4 + rng() * 20; x < right - 3; x += 14 + rng() * 34) {
            if (rng() < 0.16) paintFlower(ctx, x, y, rng)
            else paintTuft(ctx, x, y, rng)
        }
    }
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
