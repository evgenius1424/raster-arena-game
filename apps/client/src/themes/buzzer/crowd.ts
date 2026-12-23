import type { Rng } from '../../core/random'
import { createArt, disc, fill, rect, rgba, shade } from '../canvas'
import type { Art, LiveMap, MapGrid, Point, Stands } from '../types'
import type { Bowl } from './bowl'
import { line, type Ctx } from './draw'

export interface Seat extends Point {
    look: number
    scale: number
}

export interface Crowd {
    person: number
    sheet: HTMLCanvasElement
    cell: number
    looks: Look[]
}

export interface Tier {
    top: number
    foot: number
    aisles: number[]
    dim: number
}

interface Look {
    skin: string
    hair: string
    shirt: string
    head: number
    extra: number
    raised: boolean
}

export const SKINS = ['#e8b996', '#d09a72', '#b57a52', '#8d5a3c', '#6d4330', '#f0c8a8']
const HAIR = ['#2a1e22', '#3b2a26', '#5e4030', '#8a6238', '#c49a58', '#77777f', '#8c3f2c']
const RED = ['#a83d42', '#8f3440', '#c25a4a', '#b8784a', '#d4c8b8', '#6e3448', '#5a5468']
const BLUE = ['#3f64a8', '#355088', '#5681b8', '#3f7d80', '#d0d2da', '#4c4a80', '#59607a']
const SMALL_EXTRAS = [0, 0, 1, 3, 3, 4, 4, 5, 5, 6, 6, 6]
const LOOKS = 72
const LIVE_LOOKS = 7
const FANS = 60
const CELL = 5.6
const HAZE = rgba('#222f57', 0.78)
const STEP = 0.0172

export function createCrowd(ctx: Ctx, person: number, rng: Rng): Crowd {
    const density = ctx.getTransform().a * 1.15
    const size = person * CELL
    const looks = Array.from({ length: LOOKS }, (_, i) => randomLook(rng, i))
    const { canvas, ctx: c } = createArt(size * LOOKS, size, density)
    for (const [i, look] of looks.entries()) paintFan(c, look, (i + 0.5) * size, size / 2, person)
    soften(c, size * LOOKS, size)
    return { person, sheet: canvas, cell: size, looks }
}

export function paintTier(ctx: Ctx, bowl: Bowl, crowd: Crowd, tier: Tier, rng: Rng) {
    const { w, y, near, band, edge } = bowl
    const { top, foot, aisles, dim } = tier
    const { person, sheet, cell } = crowd
    const rows = Math.round((foot - top) / (STEP * (480 / bowl.h)))
    const pitch = (foot - top) / rows
    const source = sheet.width / LOOKS
    const seats: Seat[] = []
    const stair = (at: number, row: number) =>
        w / 2 + (at - 0.5) * w * (1 + 0.16 * (1 - row / rows))
    for (let row = 0; row < rows; row++) {
        const level = top + row * pitch
        fill(ctx, row % 2 ? '#161e37' : '#19223d', band(level, level + pitch * 2.2))
        line(ctx, '#263050', edge(level + pitch * 0.92), 0.5)
        const stairs = aisles.map((at) => stair(at, row))
        for (let x = (row % 2) * person; x < w + person; ) {
            const size = near(x)
            const step = person * 1.72 * size
            const at = x + (rng() - 0.5) * person * 0.5
            x += step
            if (stairs.some((stairX) => Math.abs(stairX - at) < person * 1.75 * size)) continue
            const ground = y(at, level + pitch * 0.55)
            const home = rng() < (at < w / 2 ? 0.8 : 0.2)
            if (rng() < 0.055) {
                chair(ctx, home ? '#382c44' : '#293658', at, ground, person * size)
                continue
            }
            const look = Math.floor((rng() * LOOKS) / 2) * 2 + (home ? 0 : 1)
            const rise = (rng() - 0.3) * person * 0.4
            const side = cell * size
            ctx.drawImage(
                sheet,
                look * source,
                0,
                source,
                sheet.height,
                at - side / 2,
                ground - rise - side / 2,
                side,
                side,
            )
            if (row < rows - 2 && rng() < 0.3)
                seats.push({ x: at, y: ground - rise, look, scale: size })
        }
        for (const x of stairs) flight(ctx, x, y(x, level), y(x, level + pitch), person * near(x))
    }
    fill(ctx, rgba('#0c1226', dim), band(top, foot + pitch * 0.4))
    return seats
}

export function addStands(
    live: LiveMap,
    map: MapGrid,
    depth: number,
    { person, looks }: Crowd,
    seats: Seat[],
    dim: number,
) {
    const open = (x: number, y: number) =>
        !map.solid(Math.floor(x / map.tileW), Math.floor(y / map.tileH))
    const clear = ({ x, y }: Point) =>
        [-2.5, 0, 2].every((rise) =>
            [-1, 1].every((side) => open(x + side * person, y + rise * person)),
        )
    const free = live.scenery ? seats : seats.filter(clear)
    const step = Math.max(1, free.length / FANS)
    const chosen = Array.from(
        { length: Math.min(FANS, free.length) },
        (_, i) => free[Math.floor(i * step)]!,
    )
    const level = Math.round(255 * (1 - dim * 0.8))
    const stands: Stands = {
        depth,
        fans: Array.from({ length: LIVE_LOOKS * 2 }, (_, i) => standing(looks[i]!, person)),
        seats: chosen.map(({ x, y, look, scale }) => ({
            x,
            y,
            scale,
            look: look % (LIVE_LOOKS * 2),
            tint: (level << 16) | (level << 8) | Math.min(255, level + 12),
        })),
    }
    live.stands = [...(live.stands ?? []), stands]
}

function randomLook(rng: Rng, index: number): Look {
    const shirts = index % 2 ? BLUE : RED
    return {
        skin: pick(SKINS, rng),
        hair: pick(HAIR, rng),
        shirt: shade(pick(shirts, rng), rng() * 0.16 - 0.12),
        head: Math.floor(rng() * 8),
        extra: SMALL_EXTRAS[Math.floor(rng() * 12)]!,
        raised: rng() < 0.2,
    }
}

function standing(look: Look, person: number): Art {
    const density = 4
    const size = person * CELL
    const { canvas, ctx } = createArt(size, size, density)
    const pivot = { x: size / 2, y: size / 2 }
    paintFan(ctx, { ...look, raised: true }, pivot.x, pivot.y, person)
    soften(ctx, size, size)
    return { canvas, density, pivot }
}

function soften(ctx: Ctx, w: number, h: number) {
    ctx.globalCompositeOperation = 'source-atop'
    rect(ctx, HAZE, 0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
}

function paintFan(ctx: Ctx, look: Look, x: number, y: number, s: number) {
    const { skin, hair, shirt, head, extra, raised } = look
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    if (head === 3) fill(ctx, hair, 'M-.56 0Q-.6 -.62 0 -.62Q.6 -.62 .56 0L.62 .8H-.62Z')
    ctx.fillStyle = shirt
    ctx.beginPath()
    ctx.roundRect(-0.78, 0.42, 1.56, 1.6, 0.42)
    ctx.fill()
    line(ctx, shade(shirt, 0.3), 'M-.5 .5Q0 .42 .5 .5', 0.1)
    line(ctx, shade(shirt, -0.35), 'M-.44 1V2M.44 1V2', 0.1)
    rect(ctx, shade(skin, -0.2), -0.16, 0.3, 0.32, 0.26)
    disc(ctx, skin, 0, 0, 0.45)
    HEADS[head]!(ctx, hair, shirt)
    if (head !== 3) rect(ctx, rgba('#1c1218', 0.6), -0.2, 0.02, 0.08, 0.1)
    rect(ctx, rgba('#1c1218', 0.6), 0.14, 0.02, 0.08, 0.1)
    if (raised) {
        line(ctx, shirt, 'M-.62 .7L-.94 -.1M.62 .7L.94 -.1', 0.34)
        line(ctx, skin, 'M-.94 -.1L-.8 -.8M.94 -.1L.82 -.84', 0.24)
    } else EXTRAS[extra]?.(ctx, skin, shirt)
    ctx.restore()
}

const HEADS: ((ctx: Ctx, hair: string, shirt: string) => void)[] = [
    (ctx, hair) =>
        fill(ctx, hair, 'M-.48 .02Q-.5 -.52 0 -.52Q.5 -.52 .48 .02Q.3 -.24 0 -.2Q-.3 -.2 -.48 .02'),
    (ctx, hair) => {
        fill(ctx, hair, 'M-.48 .04Q-.5 -.52 0 -.52Q.5 -.52 .48 .04L.36 -.2H-.3Z')
        fill(ctx, hair, 'M-.34 .16Q0 .3 .34 .16L.26 .44Q0 .56 -.26 .44Z')
    },
    (ctx, _hair, shirt) => {
        fill(ctx, shade(shirt, 0.12), 'M-.5 -.08Q-.5 -.58 0 -.58Q.5 -.58 .5 -.08Z')
        rect(ctx, shade(shirt, -0.25), 0, -0.16, 0.82, 0.13)
    },
    (ctx, hair) =>
        fill(ctx, hair, 'M-.48 .1Q-.5 -.56 0 -.54Q.5 -.56 .48 .1Q.3 -.3 -.1 -.24Q-.4 -.2 -.48 .1'),
    (ctx, hair) => {
        for (const [x, y] of [
            [-0.42, -0.2],
            [-0.2, -0.46],
            [0.18, -0.46],
            [0.42, -0.2],
        ] as const)
            disc(ctx, hair, x, y, 0.27)
    },
    (ctx, hair) => {
        fill(ctx, hair, 'M-.48 .02Q-.5 -.5 0 -.5Q.5 -.5 .48 .02Q.2 -.28 -.48 .02')
        disc(ctx, hair, 0, -0.62, 0.2)
    },
    (ctx, _hair, shirt) => {
        fill(ctx, shade(shirt, -0.2), 'M-.5 -.06Q-.5 -.62 0 -.62Q.5 -.62 .5 -.06Z')
        rect(ctx, shade(shirt, 0.35), -0.52, -0.2, 1.04, 0.16)
        disc(ctx, '#d8d2c8', 0, -0.68, 0.15)
    },
    (ctx, _hair, shirt) => rect(ctx, shade(shirt, 0.2), -0.46, -0.24, 0.92, 0.14),
]

const EXTRAS: Record<number, (ctx: Ctx, skin: string, shirt: string) => void> = {
    0(ctx, skin) {
        line(ctx, skin, 'M.6 .9L.5 .2', 0.24)
        rect(ctx, '#141a2c', 0.28, -0.22, 0.36, 0.5)
        rect(ctx, '#a9c8f0', 0.32, -0.17, 0.28, 0.4)
    },
    1(ctx, _skin, shirt) {
        line(ctx, shirt, 'M.6 .8L.9 0', 0.3)
        fill(ctx, '#dca544', 'M.6 0V-1.36Q.73 -1.5 .86 -1.36V-.66H1.34V0Z')
    },
    3(ctx) {
        fill(ctx, '#c9594c', 'M-.34 .9H.34L.26 1.6H-.26Z')
        line(ctx, '#eadfca', 'M-.14 .95L-.1 1.55M.14 .95L.1 1.55', 0.1)
        for (const x of [-0.24, 0, 0.24]) disc(ctx, '#ecd9a4', x, 0.84, 0.15)
    },
    4(ctx) {
        line(ctx, '#d3a550', 'M-.4 .5Q0 .7 .4 .5M.24 .6V1.3', 0.24)
    },
    5(ctx, skin) {
        line(ctx, skin, 'M-.7 1.3L0 .9L.7 1.3', 0.24)
    },
}

function chair(ctx: Ctx, color: string, x: number, y: number, s: number) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x - s * 0.62, y + s * 0.3, s * 1.24, s * 1.5, s * 0.25)
    ctx.fill()
    line(ctx, shade(color, 0.25), `M${x - s * 0.4} ${y + s * 0.42}h${s * 0.8}`, s * 0.12)
}

function flight(ctx: Ctx, x: number, top: number, foot: number, s: number) {
    const half = s * 1.2
    rect(ctx, '#1f2843', x - half, top, half * 2, foot - top + s)
    for (const at of [0.1, 0.55]) {
        const y = top + (foot - top) * at
        rect(ctx, '#3b4668', x - half, y, half * 2, s * 0.17)
        rect(ctx, '#161c30', x - half, y + s * 0.17, half * 2, s * 0.16)
        rect(ctx, '#7f6a55', x - half, y, s * 0.24, s * 0.17)
        rect(ctx, '#7f6a55', x + half - s * 0.24, y, s * 0.24, s * 0.17)
    }
}

function pick<T>(list: T[], rng: Rng) {
    return list[Math.floor(rng() * list.length)]!
}
