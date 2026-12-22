import { createRandom, type Rng } from '../../core/random'
import { createArt, disc, fill, grain, radial, rect, rgba, shade, vGradient } from '../canvas'
import { forEachSolid, openFloors, paintContacts, surfaces, type Run } from '../grid'
import { materialAt, materials, paintPlatforms } from '../materials'
import { addProps, furnishBays, lampPool, placeProps } from '../props'
import { sceneryLayer } from '../scenery'
import type { Bulb, LiveMap, MapGrid, Point } from '../types'
import { CRANES, drawCranes } from './cranes'
import { HANGING, bambooGrove, cherryTree, drum, foldingScreen, stoneLantern } from './decorations'
import { blossom, paintShore, paintSky } from './landscape'
import { S } from './palette'

type Ctx = CanvasRenderingContext2D

const STONES = ['#343a55', '#3c4360', '#444b68', '#2f3550', '#3f4059', '#38425a']
const MORTAR = '#1d2136'
const COURSE = 8
const LANTERNS = ['#ffb066', '#ff9a86', '#ffd890', '#ffa9b9']
const SWAG = 32
const PER_SWAG = 2
const LONGEST_STRING = 14
const TILE_PITCH = 8
const EAVE = 4.4
const PETALS = ['#f7bccb', '#fbd5de', '#e996b0', '#fff0f3']
const FURNITURE = [cherryTree, stoneLantern, bambooGrove, foldingScreen, drum, stoneLantern]

export function bakeSakuraMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    sceneryLayer(ctx, map, density, live, 0.3, (c) => paintSky(c, w, h, createRandom(seed ^ 0xa40)))
    sceneryLayer(ctx, map, density, live, 0.6, (c) =>
        paintShore(c, w, h, createRandom(seed ^ 0xa41)),
    )
    const lamps = paintLamps(ctx, map, createRandom(seed ^ 0xa42), density, live)
    furnishBays(ctx, map, createRandom(seed ^ 0xa43), FURNITURE)
    paintBranches(ctx, map, createRandom(seed ^ 0xa44))
    ctx.globalAlpha = 0.5
    paintContacts(ctx, map)
    ctx.globalAlpha = 1
    paintStonework(ctx, map, createRandom(seed ^ 0xa45))
    paintPlatforms(ctx, map, 'sakura')
    paintTeams(ctx, map)
    grain(ctx, 0, 0, w, h, 0.09, density, !!live?.scenery)
    paintRafters(ctx, map)
    paintRoofs(ctx, map)
    paintFallenPetals(ctx, map, createRandom(seed ^ 0xa46))
    const hung = placeProps(map, seed, lamps, HANGING)
    paintLanternStrings(ctx, map, createRandom(seed ^ 0xa47), [...lamps, ...hung], live)
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    if (live) live.flyover = craneFlight(h, density)
    return canvas
}

export function sakuraBackground(w: number, h: number, density: number) {
    const { ctx, canvas } = createArt(w, h, density)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#1b1d33'],
        [1, '#33263f'],
    ])
    ctx.fillRect(0, 0, w, h)
    return canvas
}

function craneFlight(height: number, density: number) {
    const { canvas, ctx } = createArt(CRANES.width, CRANES.height, density)
    drawCranes(ctx)
    return {
        art: { canvas, density, pivot: { x: CRANES.width / 2, y: CRANES.height / 2 } },
        y: height * 0.22,
        bob: 7,
        crossMs: 32000,
        everyMs: 64000,
    }
}

function paintLamps(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (to <= from || rng() > 0.45) continue
        const x = ((from + to + 1) * map.tileW) / 2,
            y = (row + 1) * map.tileH + 11
        lampPool(ctx, map, density, live, { x, y }, 38, true, (c) => {
            c.fillStyle = radial(c, x, y, 38, [
                [0, '#ff9c4a30'],
                [0.2, '#ff9c4a4c'],
                [0.5, '#ff8f4826'],
                [1, '#ff884000'],
            ])
            c.fillRect(x - 38, y - 38, 76, 76)
        })
        lamps.push({ x, y })
        paintLantern(ctx, x, y)
    }
    return lamps
}

function paintLantern(ctx: Ctx, x: number, y: number) {
    rect(ctx, S.ink, x - 0.5, y - 11, 1, 5)
    ctx.fillStyle = radial(ctx, x, y, 8, [
        [0, '#fff6d8'],
        [0.55, '#ffd58c'],
        [1, '#ee9558'],
    ])
    ctx.beginPath()
    ctx.ellipse(x, y, 5.6, 6.2, 0, 0, Math.PI * 2)
    ctx.fill()
    for (const dy of [-3.4, -1.1, 1.1, 3.4]) {
        const half = 5.5 * Math.sqrt(1 - (dy / 6.4) ** 2)
        rect(ctx, '#b3623f80', x - half, y + dy - 0.25, half * 2, 0.5)
    }
    rect(ctx, S.ink, x - 3, y - 7.2, 6, 1.8)
    rect(ctx, S.ink, x - 3, y + 5.4, 6, 1.8)
    rect(ctx, '#a8404a', x - 0.5, y + 7.2, 1, 3)
}

function paintBranches(ctx: Ctx, map: MapGrid, rng: Rng) {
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
        paintBranch(ctx, x, y + h * 0.7, dx, 38 + rng() * 14, rng)
    }
}

function paintBranch(ctx: Ctx, x: number, y: number, dx: number, length: number, rng: Rng) {
    const at = (t: number, lift: number) => [x + dx * length * t, y - lift] as const
    const path = (...points: (readonly [number, number])[]) =>
        new Path2D('M' + points.map(([a, b]) => `${a} ${b}`).join(' L'))
    ctx.strokeStyle = '#54394b'
    ctx.lineWidth = 3
    ctx.stroke(path(at(-0.04, 0), at(0.3, 7), at(0.55, 6)))
    ctx.lineWidth = 1.7
    ctx.stroke(path(at(0.52, 6), at(0.78, 13), at(1, 12)))
    ctx.stroke(path(at(0.3, 7), at(0.46, 17), at(0.62, 21)))
    for (const [t, lift, r] of [
        [0.3, 9, 4.6],
        [0.56, 8, 5],
        [0.6, 20, 5.6],
        [0.8, 13, 5],
        [0.99, 11, 4.4],
    ] as const) {
        const [bx, by] = at(t, lift)
        blossom(ctx, bx, by, r * 1.35, r, ['#cb7f9f', '#eaa6bd', '#f9d3dd'], rng)
        paintFlower(ctx, bx + (rng() - 0.5) * r, by + (rng() - 0.5) * r, 2.5, rng() * 6)
    }
}

function paintFlower(ctx: Ctx, x: number, y: number, r: number, turn: number) {
    for (let i = 0; i < 5; i++) {
        const a = turn + (i * Math.PI * 2) / 5
        disc(ctx, '#ffeaf0', x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.48)
    }
    disc(ctx, '#d4688c', x, y, r * 0.28)
}

function paintStonework(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const area = new Path2D()
    for (const { row, from, to } of solidRuns(map))
        area.rect(from * w, row * h, (to - from + 1) * w, h)
    ctx.save()
    ctx.fillStyle = MORTAR
    ctx.fill(area)
    ctx.clip(area)
    for (let y = 0; y < map.rows * h; y += COURSE) {
        for (let x = -rng() * 12; x < map.cols * w; ) {
            const width = 9 + rng() * 13
            const near = (dx: number) => map.solid(clampCol(map, (x + dx) / w), Math.floor(y / h))
            if (near(0) || near(width)) paintStone(ctx, x, y, width, rng)
            x += width
        }
    }
    ctx.restore()
    forEachSolid(map, (col, row) => {
        if (!map.solid(col, row + 1)) rect(ctx, '#151829', col * w, row * h + h - 2, w, 2)
    })
}

function paintStone(ctx: Ctx, x: number, y: number, width: number, rng: Rng) {
    const j = () => (rng() - 0.5) * 2.2
    const color = STONES[Math.floor(rng() * STONES.length)]!
    const l = x + 0.6,
        r = x + width - 0.5,
        b = y + COURSE - 0.5
    const top = `${l + j()} ${y + 0.6 + rng() * 0.8} L${x + width * 0.5} ${y + 0.4} L${r + j()} ${y + 0.6 + rng() * 0.8}`
    fill(
        ctx,
        color,
        `M${top} L${r + 0.3} ${y + COURSE * 0.55} L${r + j()} ${b} L${l + j()} ${b} L${l - 0.3} ${y + COURSE * 0.5}Z`,
    )
    ctx.strokeStyle = rgba(shade(color, 0.4), 0.42)
    ctx.lineWidth = 0.7
    ctx.stroke(new Path2D(`M${l + 1.4} ${y + 1.5} L${r - 1.6} ${y + 1.4}`))
    if (rng() < 0.07) disc(ctx, '#5f7560aa', x + rng() * width, y + 2 + rng() * 5, 1 + rng() * 1.4)
}

function clampCol(map: MapGrid, col: number) {
    return Math.max(0, Math.min(map.cols - 1, Math.floor(col)))
}

function solidRuns(map: MapGrid) {
    const runs: Run[] = []
    for (let row = 0; row < map.rows; row++)
        for (let from = 0; from < map.cols; from++) {
            if (!map.solid(from, row)) continue
            let to = from
            while (to + 1 < map.cols && map.solid(to + 1, row)) to++
            runs.push({ row, from, to })
            from = to
        }
    return runs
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

function paintRafters(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (row === 0 || materialAt(map, 'sakura', from, row) === 'bamboo') continue
        const y = (row + 1) * h
        rect(ctx, '#4d3440', from * w, y - 2.4, (to - from + 1) * w, 2.4)
        for (let x = from * w + 4; x < (to + 1) * w; x += TILE_PITCH) {
            rect(ctx, '#6d4849', x - 1.7, y - 1, 3.4, 3.8)
            rect(ctx, '#d9c3a6', x - 1.1, y + 0.3, 2.2, 1.9)
        }
    }
}

function paintRoofs(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { from, to, row } of surfaces(map).floors) {
        const y = row * h
        const width = (to - from + 1) * w
        if (materialAt(map, 'sakura', from, row) === materials.sakura[0]) {
            rect(ctx, '#232843', from * w, y, width, EAVE)
            rect(ctx, '#0f122455', from * w, y + EAVE, width, 3.4)
            for (let x = from * w + TILE_PITCH / 2; x < (to + 1) * w; x += TILE_PITCH) {
                rect(ctx, '#5a6488', x - 1.9, y + 1, 3.8, EAVE - 1)
                disc(ctx, '#232843', x, y + EAVE + 0.5, 3)
                disc(ctx, '#7a86ac', x, y + EAVE + 0.4, 2.2)
                disc(ctx, '#3d4568', x, y + EAVE + 0.5, 1.1)
            }
        } else rect(ctx, S.ink, from * w, y, width, 2.6)
        rect(ctx, '#f4e9ea', from * w, y, width, 1.4)
    }
}

function paintFallenPetals(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const open = openFloors(map)
    for (const { from, to, row } of surfaces(map).floors) {
        for (let col = from; col <= to; col++) {
            const y = row * h
            const lies = open[col] === row
            if (lies) {
                rect(ctx, '#fbd3dd', col * w, y, w, 1.6)
                paintDrift(ctx, col * w, y, w, rng)
            }
            for (let i = 0; i < (lies ? 9 : 2); i++)
                paintPetal(ctx, (col + rng()) * w, y + 1 + rng() ** 2 * 9, 1.5, rng)
        }
    }
}

function paintDrift(ctx: Ctx, x: number, y: number, w: number, rng: Rng) {
    let path = `M${x} ${y} V${y + 1.6}`
    for (let i = 1; i <= 4; i++) {
        const right = x + (i * w) / 4
        path += ` Q${right - w / 8} ${y + 1.8 + rng() * 4.6} ${right} ${y + 1.6}`
    }
    fill(ctx, '#f4b4c6', `${path} V${y}Z`)
}

function paintPetal(ctx: Ctx, x: number, y: number, size: number, rng: Rng) {
    ctx.fillStyle = PETALS[Math.floor(rng() * PETALS.length)]!
    ctx.beginPath()
    ctx.ellipse(x, y, size, size * 0.58, rng() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
}

function paintLanternStrings(ctx: Ctx, map: MapGrid, rng: Rng, taken: Point[], live?: LiveMap) {
    const { tileW: w, tileH: h } = map
    let next = 0
    for (const { from, to, row } of surfaces(map).ceilings) {
        const y = (row + 1) * h
        const near = (from: number, to: number) =>
            taken.some((p) => p.y >= y && p.y < y + h && p.x > from && p.x < to)
        const [left, right] = [from * w, (to + 1) * w]
        const short = to - from < LONGEST_STRING
        if ((short && near(left, right)) || rng() > 0.4) continue
        for (let x = left; x < right; x += SWAG) {
            if (near(x - SWAG / 2, x + SWAG * 1.5)) continue
            ctx.strokeStyle = '#3b2b3f'
            ctx.lineWidth = 0.9
            ctx.stroke(new Path2D(`M${x} ${y} Q${x + SWAG / 2} ${y + 10} ${x + SWAG} ${y}`))
            for (let i = 0; i < PER_SWAG; i++) {
                const t = (i + 0.5) / PER_SWAG
                const bulb = {
                    x: x + t * SWAG,
                    y: y + 20 * t * (1 - t) + 3.4,
                    color: LANTERNS[next++ % LANTERNS.length]!,
                }
                paintPaperBulb(ctx, bulb, !live)
                live?.bulbs.push(bulb)
            }
        }
    }
}

function paintPaperBulb(ctx: Ctx, { x, y, color }: Bulb, lit: boolean) {
    if (lit) {
        ctx.fillStyle = radial(ctx, x, y, 7, [
            [0, rgba(color, 0.55)],
            [1, rgba(color, 0)],
        ])
        ctx.fillRect(x - 7, y - 7, 14, 14)
    }
    ctx.fillStyle = shade(color, lit ? 0.15 : -0.12)
    ctx.beginPath()
    ctx.ellipse(x, y, 2.5, 3, 0, 0, Math.PI * 2)
    ctx.fill()
    rect(ctx, S.ink, x - 1.4, y - 3.5, 2.8, 1)
    rect(ctx, S.ink, x - 1.4, y + 2.5, 2.8, 1)
}
