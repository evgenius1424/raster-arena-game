import type { Rng } from '../../core/random'
import { createArt, disc, fill, rect } from '../canvas'
import type { Art, LiveMap, MapGrid } from '../types'
import { circle, line, type Ctx } from './draw'
import type { Ledge } from './street'

type Neighbour = (ctx: Ctx) => void

const WIDTH = 34
const HEIGHT = 48
const HOP = 4.5
const EDGE = '#1c1015'
const SKIN = '#b07a5c'
const NEIGHBOURS: Neighbour[] = [doughTosser, nonna, pulcinella, waiter, cat, child, gull]

export function addNeighbours(
    ctx: Ctx,
    map: MapGrid,
    ledges: Ledge[],
    depth: number,
    density: number,
    rng: Rng,
    live?: LiveMap,
) {
    const { tileW: w, tileH: h } = map
    const open = (x: number, y: number) => !map.solid(Math.floor(x / w), Math.floor(y / h))
    const free = ledges
        .map(({ x, y, width }) => ({ x: x + (rng() - 0.5) * width * 0.4, y }))
        .filter(
            ({ x, y }) =>
                live?.scenery ||
                [2, 14, 30, 46].every((up) => open(x - 13, y - up) && open(x + 13, y - up)),
        )
    const first = Math.floor(rng() * NEIGHBOURS.length)
    const seats = free.map(({ x, y }, i) => ({
        x,
        y,
        look: (first + i) % NEIGHBOURS.length,
        scale: 1,
        tint: 0xffffff,
    }))
    if (live) {
        const fans = NEIGHBOURS.map((draw) => portrait(draw, density))
        live.stands = [{ depth, fans, seats, hop: HOP }]
        return
    }
    for (const { x, y, look } of seats) {
        ctx.save()
        ctx.translate(x, y)
        NEIGHBOURS[look]!(ctx)
        ctx.restore()
    }
}

function portrait(draw: Neighbour, density: number): Art {
    const { canvas, ctx } = createArt(WIDTH, HEIGHT, density)
    const pivot = { x: WIDTH / 2, y: HEIGHT - 1 }
    ctx.translate(pivot.x, pivot.y)
    draw(ctx)
    return { canvas, density, pivot }
}

function part(ctx: Ctx, color: string, path: string) {
    fill(ctx, color, path)
    line(ctx, EDGE, path, 0.7)
}

function legs(ctx: Ctx, color: string) {
    part(ctx, color, 'M-3.4 -10H3.4L3.8 -1.4H.6L0 -7L-.6 -1.4H-3.8Z')
    part(ctx, '#2a191b', 'M-4.6 0Q-4.4 -2 -2 -2H-.6V0ZM.6 0V-2H2.2Q4.6 -2 5 0Z')
}

function doughTosser(ctx: Ctx) {
    legs(ctx, '#4f4a50')
    part(ctx, '#a69380', 'M-5 -22Q0 -24.4 5 -22L4.4 -9H-4.4Z')
    part(ctx, '#c0ad96', 'M-3 -17H3L4 -5H-4Z')
    line(ctx, EDGE, 'M-4.4 -20.6L-8 -27L-5 -32M4.4 -20.6L8 -27L5 -32', 3.6)
    line(ctx, '#a69380', 'M-4.4 -20.6L-8 -27L-5 -32M4.4 -20.6L8 -27L5 -32', 2.4)
    disc(ctx, SKIN, -5, -32.4, 1.5)
    disc(ctx, SKIN, 5, -32.4, 1.5)
    part(ctx, SKIN, circle(0, -26, 3.6))
    line(ctx, '#2a191b', 'M-2.4 -24.6Q0 -26 2.4 -24.6', 1.1)
    part(ctx, '#b9a690', 'M-3.4 -28.4Q-5.6 -31.6 -2.4 -32.4Q0 -34.4 2.4 -32.4Q5.6 -31.6 3.4 -28.4Z')
    part(
        ctx,
        '#c9a878',
        'M-13 -38Q-12 -42.4 0 -42.6Q12 -42.4 13 -38Q12 -35 0 -35.4Q-12 -35 -13 -38Z',
    )
    line(ctx, '#e6cba0', 'M-10.4 -38.6Q-7 -41 0 -41.2', 0.9)
}

function nonna(ctx: Ctx) {
    part(ctx, '#5b3a48', 'M-4 -20Q0 -22 4 -20L6.6 -1.6Q0 .4 -6.6 -1.6Z')
    part(ctx, '#a8957e', 'M-3 -14H4L5 -3Q1 -1.6 -3.4 -3Z')
    part(ctx, '#7c4038', 'M-5.4 -19Q0 -24 5.4 -19L4.6 -14Q0 -16.6 -4.6 -14Z')
    line(ctx, EDGE, 'M4.4 -18.4L9 -23', 3.4)
    line(ctx, '#7c4038', 'M4.4 -18.4L9 -23', 2.2)
    line(ctx, EDGE, 'M4 -28.4L15 -20.8', 4.4)
    line(ctx, '#a5774c', 'M6 -27L13 -22.2', 3.2)
    line(ctx, '#c49a68', 'M4.2 -28.2L5.4 -27.4M13.6 -21.8L14.8 -21', 1.6)
    part(ctx, SKIN, circle(0.4, -24.4, 3.4))
    part(ctx, '#948a88', 'M-3.6 -23Q-4.4 -28.8 .6 -28.6Q4.4 -28.4 4 -25.4Q0 -26.4 -1.4 -22.6Z')
    part(ctx, '#948a88', circle(-3.4, -28, 2.2))
    line(ctx, EDGE, 'M1 -24.4h1.8', 0.8)
}

function pulcinella(ctx: Ctx) {
    legs(ctx, '#a79a8c')
    part(ctx, '#b5a899', 'M-5 -21Q0 -23.6 5 -21L7.4 -7Q0 -4.4 -7.4 -7Z')
    line(ctx, '#7a4038', 'M-5.8 -13Q0 -11 5.8 -13', 1.6)
    part(ctx, SKIN, circle(0.6, -24.6, 3.5))
    part(ctx, '#251a1e', 'M-2.4 -27H4Q4.8 -25 7.6 -22.6Q4.4 -22 2.8 -23.6Q-1 -23.4 -2.4 -25Z')
    disc(ctx, '#b5a899', 2, -25.4, 0.5)
    part(ctx, '#c0b3a2', 'M-3.8 -27Q-3 -37 1.6 -39Q4.4 -36 4.6 -27.6Q0 -29 -3.8 -27Z')
    part(ctx, '#80502f', 'M-8.6 -10Q-9.4 -15.6 -3.4 -15.4Q2.6 -15 2 -11Q0 -7 -5 -7.4Z')
    disc(ctx, '#2a191b', -3.6, -11.6, 1.5)
    line(ctx, EDGE, 'M1 -13.4L12 -19.4', 2)
    line(ctx, '#80502f', 'M1 -13.4L12 -19.4', 1)
    line(ctx, '#c9a878', 'M-6 -10.6L11 -19', 0.4)
}

function waiter(ctx: Ctx) {
    legs(ctx, '#2f262d')
    part(ctx, '#a69987', 'M-4.8 -22Q0 -24 4.8 -22L4.4 -9H-4.4Z')
    part(ctx, '#33272e', 'M-4.8 -21.6L-1.6 -22.6L0 -14L1.6 -22.6L4.8 -21.6L4.4 -9.4H-4.4Z')
    line(ctx, EDGE, 'M4 -20.4L9.4 -23L9 -29', 3.2)
    line(ctx, '#33272e', 'M4 -20.4L9.4 -23L9 -29', 2)
    part(ctx, '#8b8486', 'M1.4 -30.6H16.4L15.4 -29.2H2.6Z')
    part(ctx, '#c08a48', 'M4 -30.8Q9 -34 14 -30.8Z')
    disc(ctx, '#9c3a2c', 7.2, -31.6, 0.9)
    disc(ctx, '#9c3a2c', 10.6, -31.6, 0.9)
    part(ctx, SKIN, circle(-0.4, -25.8, 3.4))
    fill(ctx, '#2a191b', 'M-4 -25.6Q-4.4 -30 0 -29.8Q3.4 -29.6 3 -27Q0 -28.6 -4 -25.6Z')
    line(ctx, '#2a191b', 'M.2 -24.4h2.8', 0.9)
}

function cat(ctx: Ctx) {
    line(ctx, EDGE, 'M-5 -2Q-12 -1 -11 -7Q-10.4 -10 -13 -11', 2.6)
    line(ctx, '#4b3a3f', 'M-5 -2Q-12 -1 -11 -7Q-10.4 -10 -13 -11', 1.5)
    part(ctx, '#4b3a3f', 'M-6 0Q-7.6 -9 -1 -12L4 -11Q6 -5 5 0Z')
    part(
        ctx,
        '#4b3a3f',
        'M-2.6 -11Q-3.8 -16.6 -2.6 -20L.4 -17.6H3.4L6 -20Q7.4 -16 5.6 -12.4Q2 -9.6 -2.6 -11Z',
    )
    disc(ctx, '#dba65a', 0.4, -14.6, 0.8)
    disc(ctx, '#dba65a', 4, -14.6, 0.8)
    line(ctx, '#c9a878', 'M1.6 -9.6Q3.6 -5 2.6 -.6', 1.8)
}

function child(ctx: Ctx) {
    part(ctx, '#40505a', 'M-3 -7H3L3.2 -1H.4L0 -4L-.4 -1H-3.2Z')
    part(ctx, '#8c4a38', 'M-3.8 -15Q0 -17 3.8 -15L3.4 -6H-3.4Z')
    part(ctx, SKIN, circle(0, -19, 3.8))
    part(ctx, '#3a2524', 'M-4 -18.4Q-5 -23.6 0 -23.6Q4.8 -23.4 3.8 -20Q0 -21.8 -4 -18.4Z')
    line(ctx, EDGE, 'M2.6 -13.4L6.4 -14.6', 2.6)
    part(ctx, '#d0a058', 'M5 -20.4Q9 -22.4 12.6 -19.6L6 -12.4Z')
    disc(ctx, '#9c3a2c', 8.6, -18.4, 1)
    line(ctx, '#d0a058', 'M4.6 -18Q3 -14 3.6 -11.6', 0.7)
}

function gull(ctx: Ctx) {
    line(ctx, '#b5743c', 'M-1 -5V-.6h2M2 -5V-.6h2', 0.9)
    part(
        ctx,
        '#a89c98',
        'M-9 -7Q-3 -12 3 -10.6L4 -15Q6 -17.8 8.4 -15.4L8 -10Q6 -4 -1 -4.4Q-5 -4.8 -9 -7Z',
    )
    fill(ctx, '#625a62', 'M-10 -6.6Q-4 -10.6 2.6 -9Q0 -5.6 -5 -6Z')
    part(ctx, '#c28a42', 'M8.4 -15.4L12.4 -13.6L8.4 -13.4Z')
    disc(ctx, EDGE, 6.6, -15, 0.55)
    rect(ctx, '#d0a058', 11, -15, 0.8, 6)
    part(ctx, '#d0a058', 'M9.4 -11H14.4L11.4 -5.4Z')
}
