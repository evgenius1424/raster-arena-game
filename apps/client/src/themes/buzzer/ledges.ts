import type { Rng } from '../../core/random'
import { fill, rect } from '../canvas'
import { surfaces } from '../grid'
import type { MapGrid } from '../types'
import { line, type Ctx } from './draw'

const CHANCE = 0.2
const LEFTOVERS = [soda, towel, cone, whistle, soda, sneakers]

export function paintLedges(ctx: Ctx, map: MapGrid, rng: Rng) {
    let next = Math.floor(rng() * LEFTOVERS.length)
    for (const { row, from, to } of surfaces(map).floors)
        for (let col = Math.max(1, from); col <= Math.min(map.cols - 2, to); col++) {
            if (rng() > CHANCE || nearItem(map, col, row)) continue
            ctx.save()
            ctx.translate((col + 0.2 + rng() * 0.6) * map.tileW, row * map.tileH)
            LEFTOVERS[next++ % LEFTOVERS.length]!(ctx)
            ctx.restore()
        }
}

function nearItem(map: MapGrid, col: number, row: number) {
    for (let r = row - 4; r < row; r++)
        for (let c = col - 1; c <= col + 1; c++)
            if (map.reserved?.(c, r) || (r === row - 1 && map.solid(c, r))) return true
    return false
}

function soda(ctx: Ctx) {
    line(ctx, '#e8e2d4', 'M.6 -8.500L1.600 -13.500L4 -14.200', 0.9)
    fill(ctx, '#a8424a', 'M-3.200 -8.500H3.200L2.400 0H-2.400Z')
    fill(ctx, '#e6dccb', 'M-2.900 -5.600H2.900L2.700 -3.200H-2.700Z')
    line(ctx, '#d98a80', 'M-2.300 -8L-1.800 -.6', 0.6)
    rect(ctx, '#cfc8ba', -3.7, -9.5, 7.4, 1.3)
}

function towel(ctx: Ctx) {
    fill(ctx, '#5f86b4', 'M3 0V-6.500L4 -8V-9.200H6V-8L7 -6.500V0Z')
    rect(ctx, '#d9a45c', 3.8, -10.4, 2.4, 1.3)
    rect(ctx, '#dce6f8', 3, -4.6, 4, 1.8)
    fill(ctx, '#c9c2b4', 'M-8 0Q-9 -3.600 -5 -3.600H0Q2.500 -3.400 2 0Z')
    line(ctx, '#7d8fb8', 'M-5 -3.400V-.2M-3.600 -3.400V-.2', 0.6)
    line(ctx, '#8a8478', 'M.8 -1.300Q-1 -2.600 -1 -.8', 0.5)
}

function cone(ctx: Ctx) {
    rect(ctx, '#8f4420', -5, -1.4, 10, 1.4)
    fill(ctx, '#c86a30', 'M-3.500 -1.400L-.8 -10H.8L3.500 -1.400Z')
    fill(ctx, '#e6dccb', 'M-2.500 -4.500L-1.800 -6.700H1.800L2.500 -4.500Z')
}

function whistle(ctx: Ctx) {
    line(ctx, '#a8424a', 'M2 -1Q5 -3 8 -.6Q10 .2 11 -.6', 0.8)
    ctx.fillStyle = '#aab6d0'
    ctx.beginPath()
    ctx.arc(0, -2.4, 2.4, 0, Math.PI * 2)
    ctx.fill()
    rect(ctx, '#aab6d0', -5.5, -4.8, 5.5, 2)
    rect(ctx, '#38466e', -2, -4.8, 1.4, 1)
}

function sneakers(ctx: Ctx) {
    for (const [x, tone] of [
        [-2.5, '#7c3440'],
        [1.5, '#a8424a'],
    ] as const) {
        fill(
            ctx,
            tone,
            `M${x - 4} -1.400V-6.500H${x}Q${x + 0.4} -4.300 ${x + 3} -3.800Q${x + 4.8} -3.400 ${x + 4.8} -1.400Z`,
        )
        rect(ctx, '#e6dccb', x - 4.2, -1.4, 9.2, 1.4)
        line(ctx, '#e6dccb', `M${x - 0.4} -4.600l1.500 -.9M${x + 0.8} -3.600l1.300 -.9`, 0.6)
    }
}
