import { createRandom, hash2, type Rng } from '../../core/random'
import { createArt, grain, radial, rgba, shade, vGradient } from '../canvas'
import { forEachSolid, openFloors, paintContacts, surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import { addProps, lampPool } from '../props'
import { sceneryLayer } from '../scenery'
import type { Bulb, LiveMap, MapGrid, Point } from '../types'
import { HANGING, disc, fence, fill, firTree, lampPost, rect, sled } from './decorations'
import { X } from './palette'
import { SLEIGH, drawSleigh } from './sleigh'

type Ctx = CanvasRenderingContext2D

const BRICKS = ['#553152', '#5f3858', '#6a3e5b', '#4e2d4e', '#633a50']
const BULBS = ['#ff6a5e', '#ffcf5e', '#62e39b', '#6fbcff', '#ff9ad0']
const SWAG = 32
const BULBS_PER_SWAG = 3
const LONGEST_GARLAND = 14
const DEEP_SNOW = 6
const FROST = 3
const SCENERY = [firTree, lampPost, sled, fence, firTree, fence]

export function bakeChristmasMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    const woods = createRandom(seed ^ 0x941)
    sceneryLayer(ctx, map, density, live, 0.3, (c) => {
        paintSky(c, w, h, createRandom(seed ^ 0x940))
        paintPeaks(c, w, h, h * 0.7, 150, '#3b6fa8', woods)
        paintPeaks(c, w, h, h * 0.8, 105, '#356599', woods)
    })
    sceneryLayer(ctx, map, density, live, 0.6, (c) => paintForest(c, w, h, woods))
    const lamps = paintLanterns(ctx, map, createRandom(seed ^ 0x942), density, live)
    paintScenery(ctx, map, createRandom(seed ^ 0x943))
    paintContacts(ctx, map)
    paintBricks(ctx, map, seed ^ 0x944)
    paintPlatforms(ctx, map, 'christmas')
    paintTeams(ctx, map)
    grain(ctx, 0, 0, w, h, 0.07, density, !!live?.scenery)
    paintIcicles(ctx, map, createRandom(seed ^ 0x945))
    paintGarlands(ctx, map, createRandom(seed ^ 0x946), lamps, live)
    paintSnow(ctx, map, createRandom(seed ^ 0x947))
    addProps(ctx, map, seed, density, live, lamps, HANGING)
    if (live) live.flyover = sleighFlight(h, density)
    return canvas
}

export function christmasBackground(w: number, h: number, density: number) {
    const { ctx, canvas } = createArt(w, h, density)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#0a1230'],
        [1, '#14264f'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintStars(ctx, w, h, createRandom(0x9a1), (w * h) / 9000)
    return canvas
}

function sleighFlight(height: number, density: number) {
    const { canvas, ctx } = createArt(SLEIGH.width, SLEIGH.height, density)
    drawSleigh(ctx)
    return {
        art: { canvas, density, pivot: { x: SLEIGH.width / 2, y: SLEIGH.height / 2 } },
        y: height * 0.24,
        bob: 9,
        crossMs: 24000,
        everyMs: 58000,
    }
}

function paintSky(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#132a62'],
        [0.42, '#29589a'],
        [0.75, '#5c92c4'],
        [1, '#8bb9da'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintStars(ctx, w, h * 0.5, rng, 90)
    paintAurora(ctx, w, h, rng)
    const x = w * 0.71,
        y = h * 0.27
    ctx.fillStyle = radial(ctx, x, y, 95, [
        [0, '#fff4d066'],
        [0.35, '#ffeebd2b'],
        [1, '#ffeebd00'],
    ])
    ctx.fillRect(x - 95, y - 95, 190, 190)
    disc(ctx, '#e9e3c6', x, y, 25)
    disc(ctx, '#d3cdb4', x - 8, y - 6, 5)
    disc(ctx, '#d3cdb4', x + 7, y + 5, 6)
    disc(ctx, '#d3cdb4', x - 3, y + 10, 3.4)
    disc(ctx, '#d3cdb4', x + 9, y - 10, 2.8)
}

function paintStars(ctx: Ctx, w: number, h: number, rng: Rng, count: number) {
    for (let i = 0; i < count; i++)
        disc(ctx, rgba('#f2f8ff', 0.25 + rng() * 0.5), rng() * w, rng() * h, 0.4 + rng() * 0.6)
}

function paintAurora(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const [color, base] of [
        ['#2fd6a0', 0.24],
        ['#35b8d8', 0.34],
        ['#7a62dc', 0.17],
    ] as const) {
        const a = rng() * 6,
            b = rng() * 6
        for (let x = 0; x < w; x += 2) {
            const y = h * (base + 0.045 * Math.sin(x / 85 + a) + 0.025 * Math.sin(x / 34 + b))
            const height = h * (0.13 + 0.04 * Math.sin(x / 47 + b))
            const glow = 0.15 + 0.08 * Math.sin(x / 23 + a) + 0.05 * Math.sin(x / 9 + b)
            ctx.fillStyle = vGradient(ctx, y - height, y + 10, [
                [0, rgba(color, 0)],
                [0.8, rgba(color, Math.max(0.02, glow))],
                [1, rgba(color, 0)],
            ])
            ctx.fillRect(x, y - height, 2, height + 10)
        }
    }
    ctx.restore()
}

function paintForest(ctx: Ctx, w: number, h: number, rng: Rng) {
    paintPines(ctx, w, h, h * 0.86, 58, '#3f73a3', rng)
    paintVillage(ctx, w, h, rng)
    paintPines(ctx, w, h, h * 0.95, 74, '#35658f', rng)
    paintPines(ctx, w, h, h * 1.05, 92, '#2c5680', rng)
}

function paintPeaks(
    ctx: Ctx,
    w: number,
    h: number,
    foot: number,
    size: number,
    color: string,
    rng: Rng,
) {
    const lit = shade(color, 0.33)
    for (let x = -size * 0.4; x < w + size; x += size * (0.65 + rng() * 0.45)) {
        const rise = size * (0.62 + rng() * 0.5),
            half = rise * (0.85 + rng() * 0.25)
        const y = foot - rise
        fill(ctx, color, `M${x} ${y} L${x + half} ${foot} V${h} H${x - half} V${foot}Z`)
        const at = (side: number, down: number) => `L${x + side * half} ${y + down * rise}`
        fill(
            ctx,
            lit,
            `M${x} ${y}${at(0.4, 0.4)}${at(0.24, 0.36)}${at(0.16, 0.5)}${at(0.05, 0.33)}${at(-0.05, 0.42)}Z`,
        )
        fill(
            ctx,
            shade(color, 0.2),
            `M${x} ${y}${at(-0.05, 0.42)}${at(-0.16, 0.3)}${at(-0.24, 0.4)}${at(-0.34, 0.34)}Z`,
        )
    }
    ctx.fillStyle = vGradient(ctx, foot - size, foot + size * 0.4, [
        [0, '#8dbbe000'],
        [1, '#8dbbe066'],
    ])
    ctx.fillRect(0, foot - size, w, h - foot + size)
}

function paintPines(
    ctx: Ctx,
    w: number,
    h: number,
    foot: number,
    size: number,
    color: string,
    rng: Rng,
) {
    for (let x = -10; x < w + 20; x += size * (0.3 + rng() * 0.3))
        paintPine(ctx, x, foot + rng() * 10, size * (0.75 + rng() * 0.5), color)
    ctx.fillStyle = vGradient(ctx, h * 0.55, h, [
        [0, '#a9cde600'],
        [1, '#8fbadb30'],
    ])
    ctx.fillRect(0, h * 0.55, w, h * 0.45)
}

function paintPine(ctx: Ctx, x: number, foot: number, size: number, color: string) {
    const snow = shade(color, 0.2)
    const drop = size * 0.33
    for (let i = 0; i < 4; i++) {
        const y = foot - size + i * size * 0.21
        const half = size * (0.12 + i * 0.065)
        fill(ctx, color, `M${x} ${y} L${x + half} ${y + drop} L${x - half} ${y + drop}Z`)
        fill(
            ctx,
            snow,
            `M${x} ${y} L${x + half * 0.62} ${y + drop * 0.62} L${x + half * 0.2} ${y + drop * 0.46} L${x - half * 0.1} ${y + drop * 0.62} L${x - half * 0.36} ${y + drop * 0.4}Z`,
        )
    }
}

function paintVillage(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let x = w * 0.08; x < w; x += 90 + rng() * 110) {
        const y = h * 0.88 + rng() * 8,
            width = 30 + rng() * 12
        rect(ctx, '#33587f', x, y - 18, width, 34)
        rect(ctx, '#2b4c72', x + width * 0.68, y - 36, 5, 14)
        fill(
            ctx,
            '#9fc3df',
            `M${x - 4} ${y - 17} L${x + width / 2} ${y - 35} L${x + width + 4} ${y - 17}Z`,
        )
        for (const at of [0.2, 0.6]) {
            rect(ctx, '#e8b76a', x + width * at, y - 11, 6, 7)
            rect(ctx, '#33587f', x + width * at + 2.6, y - 11, 0.8, 7)
        }
    }
}

function paintLanterns(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const lamps: Point[] = []
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (to <= from || rng() > 0.5) continue
        const x = ((from + to + 1) * map.tileW) / 2,
            y = (row + 1) * map.tileH
        lampPool(ctx, map, density, live, { x, y: y + 9 }, 40, true, (c) => {
            c.fillStyle = radial(c, x, y + 9, 40, [
                [0, '#ffc36a80'],
                [0.4, '#ff9d4a38'],
                [1, '#ff8a3a00'],
            ])
            c.fillRect(x - 40, y - 31, 80, 80)
        })
        lamps.push({ x, y: y + 9 })
        rect(ctx, X.ink, x - 0.6, y, 1.2, 4)
        fill(ctx, X.ink, `M${x - 4.6} ${y + 5.4} L${x} ${y + 2} L${x + 4.6} ${y + 5.4}Z`)
        rect(ctx, X.ink, x - 3.8, y + 5, 7.6, 9)
        rect(ctx, '#ffd98f', x - 2.6, y + 6, 5.2, 6.4)
        rect(ctx, '#fff3cf', x - 1, y + 8, 2, 4)
    }
    return lamps
}

function paintScenery(ctx: Ctx, map: MapGrid, rng: Rng) {
    const bays = surfaces(map).bays.map((bay) => ({ ...bay, rank: rng() }))
    bays.sort((a, b) => b.to - b.from - (a.to - a.from) || a.rank - b.rank)
    for (const [i, paint] of SCENERY.entries()) {
        const bay = bays[i]
        if (!bay) return
        for (let col = bay.from; col <= bay.to; col++) {
            if (nearItem(map, col, bay.row)) continue
            paint(ctx, (col + 0.5) * map.tileW, bay.row * map.tileH)
            break
        }
    }
}

function nearItem(map: MapGrid, col: number, row: number) {
    for (let r = row - 4; r < row; r++)
        for (let c = col - 1; c <= col + 1; c++) if (map.reserved?.(c, r)) return true
    return false
}

function paintBricks(ctx: Ctx, map: MapGrid, seed: number) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const x = col * w,
            y = row * h
        rect(ctx, '#33203f', x, y, w, h)
        for (let j = 0; j < 2; j++) {
            for (let k = -j; k < 2; k++) {
                const left = (k * w) / 2 + (j * w) / 4
                const a = Math.max(0, left),
                    b = Math.min(w, left + w / 2 - 1)
                const value = hash2(col * 2 + k, row * 2 + j, seed)
                const top = y + (j * h) / 2
                rect(ctx, BRICKS[Math.floor(value * BRICKS.length)]!, x + a, top, b - a, h / 2 - 1)
                rect(ctx, '#ffd9ec1f', x + a, top, b - a, 0.8)
            }
        }
        if (!map.solid(col, row + 1)) rect(ctx, '#241631', x, y + h - 2, w, 2)
    })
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

function paintIcicles(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (row === 0) continue
        const y = (row + 1) * h
        for (let x = from * w + 3; x < (to + 1) * w - 3; x += 3 + rng() * 9) {
            if (rng() > 0.6) continue
            const length = 3 + rng() * 6
            fill(ctx, '#bfe6fbcc', `M${x - 1.5} ${y} L${x + 1.5} ${y} L${x} ${y + length}Z`)
            rect(ctx, '#ffffffcc', x - 0.7, y, 0.7, length * 0.5)
        }
    }
}

function paintGarlands(ctx: Ctx, map: MapGrid, rng: Rng, lamps: Point[], live?: LiveMap) {
    const { tileW: w, tileH: h } = map
    let next = 0
    for (const { from, to, row } of surfaces(map).ceilings) {
        const y = (row + 1) * h
        const hasLamp = lamps.some(
            (p) => p.y > y && p.y < y + h && p.x > from * w && p.x < (to + 1) * w,
        )
        if (hasLamp || to - from >= LONGEST_GARLAND || rng() > 0.62) continue
        for (let x = from * w; x < (to + 1) * w; x += SWAG) {
            ctx.strokeStyle = '#143c46'
            ctx.lineWidth = 1.3
            ctx.stroke(new Path2D(`M${x} ${y} Q${x + SWAG / 2} ${y + 12} ${x + SWAG} ${y}`))
            for (let i = 0; i < BULBS_PER_SWAG; i++) {
                const t = (i + 0.5) / BULBS_PER_SWAG
                const bulb = {
                    x: x + t * SWAG,
                    y: y + 24 * t * (1 - t) + 1.6,
                    color: BULBS[next++ % BULBS.length]!,
                }
                paintBulb(ctx, bulb, !live)
                live?.bulbs.push(bulb)
            }
        }
    }
}

function paintBulb(ctx: Ctx, { x, y, color }: Bulb, lit: boolean) {
    if (lit) {
        ctx.fillStyle = radial(ctx, x, y, 7, [
            [0, rgba(color, 0.6)],
            [1, rgba(color, 0)],
        ])
        ctx.fillRect(x - 7, y - 7, 14, 14)
    }
    rect(ctx, '#143c46', x - 0.8, y - 2.4, 1.6, 1.4)
    disc(ctx, shade(color, lit ? 0.2 : -0.3), x, y, 1.6)
}

function paintSnow(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const open = openFloors(map)
    for (const { from, to, row } of surfaces(map).floors) {
        const y = row * h
        for (let col = from; col <= to; col++) {
            const deep = open[col] === row || row === map.rows - 1
            const drape = scallops(col * w, y, w, deep ? DEEP_SNOW : FROST, rng)
            ctx.save()
            ctx.translate(0, 1.4)
            fill(ctx, X.snowDeep, drape)
            ctx.restore()
            fill(ctx, '#dcecf9', drape)
        }
        rect(ctx, '#ffffff', from * w, y, (to - from + 1) * w, 2.2)
    }
}

function scallops(x: number, y: number, w: number, depth: number, rng: Rng) {
    const step = w / 4
    const hem = y + depth * 0.7
    let path = `M${x} ${y} V${hem}`
    for (let right = x + step; right <= x + w; right += step) {
        const dip = y + depth * (0.75 + rng() * 0.75)
        path += ` Q${right - step / 2} ${dip * 2 - hem} ${right} ${hem}`
    }
    return path + ` V${y}Z`
}
