import type { Rng } from '../../core/random'
import { createArt, disc, fill, hGradient, radial } from '../canvas'
import { surfaces } from '../grid'
import type { BreezeArt, CheeseStrand, LiveMap, MapGrid } from '../types'
import { basil, line } from './draw'
import type { Pie } from './pies'

const STRAND_CHANCE = 0.6
const SPROUT_CHANCE = 0.14

export function addCheese(live: LiveMap, map: MapGrid, pies: Pie[], density: number, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const spots: CheeseStrand[] = []
    for (const { cells } of pies) {
        const under = cells.filter(([c, r]) => !map.solid(c, r + 1))
        const [col, row] = under[Math.floor(rng() * under.length)]!
        let floor = row + 1
        while (floor < map.rows && !map.solid(col, floor)) floor++
        const y = (row + 1) * h
        const fall = floor * h - y
        if (rng() > STRAND_CHANCE || fall < h * 3) continue
        spots.push({
            x: (col + 0.25 + rng() * 0.5) * w,
            y,
            fall,
            length: Math.min(fall * 0.4, 9 + rng() * 9),
            scale: 0.75 + rng() * 0.3,
        })
    }
    live.cheese = { ...strandArt(density), spots }
}

export function addSprouts(
    ctx: CanvasRenderingContext2D,
    breeze: BreezeArt[] | undefined,
    map: MapGrid,
    density: number,
    rng: Rng,
) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        if (rng() > SPROUT_CHANCE) continue
        const x = (from + rng() * (to - from + 1)) * w
        const at = Math.max(from * w + 13, Math.min((to + 1) * w - 13, x))
        const [width, height] = [17, 13]
        const art = createArt(width, height, density)
        sprout(art.ctx, width / 2, height - 0.4, rng)
        if (breeze)
            breeze.push({
                kind: 'grass',
                canvas: art.canvas,
                density,
                x: at,
                y: row * h + 0.6,
                pin: height - 1,
            })
        else ctx.drawImage(art.canvas, at - width / 2, row * h - height + 1.6, width, height)
    }
}

function sprout(ctx: CanvasRenderingContext2D, x: number, y: number, rng: Rng) {
    for (const lean of [-3.4, 0.4, 3.6]) {
        const tall = 5 + rng() * 3.4
        const [tx, ty] = [x + lean + rng() - 0.5, y - tall]
        line(ctx, '#2f5a2a', `M${x} ${y}Q${x + lean * 0.2} ${y - tall * 0.6} ${tx} ${ty}`, 0.8)
        basil(ctx, tx - 1.2, ty + 1, 1.9, Math.PI + 0.5)
        basil(ctx, tx + 1.2, ty + 1, 1.9, -0.5)
        basil(ctx, tx, ty - 0.4, 1.7, -1.4, '#6da34a')
    }
    basil(ctx, x - 1.6, y - 1.4, 1.7, Math.PI + 0.3)
    basil(ctx, x + 1.6, y - 1.6, 1.7, -0.3)
}

function strandArt(density: number) {
    const [width, height] = [8, 24]
    const strand = createArt(width, height, density)
    const path = `M0 0H${width}Q${width * 0.68} 1.4 ${width * 0.65} 6V${height}H${width * 0.35}V6Q${width * 0.32} 1.4 0 0Z`
    strand.ctx.fillStyle = hGradient(strand.ctx, width * 0.3, width * 0.7, [
        [0, '#c98236'],
        [0.22, '#ffdc92'],
        [0.5, '#fff3cb'],
        [0.8, '#f7c76f'],
        [1, '#b56e2a'],
    ])
    strand.ctx.fill(new Path2D(path))
    const size = 7
    const drop = createArt(size, size, density)
    const c = drop.ctx
    disc(c, '#a35a1f', size / 2, size / 2, 2.95)
    c.fillStyle = radial(c, size / 2 - 0.6, size / 2 - 0.6, 3.4, [
        [0, '#fff6d8'],
        [0.5, '#ffdc92'],
        [1, '#e59a3c'],
    ])
    c.beginPath()
    c.arc(size / 2, size / 2, 2.6, 0, Math.PI * 2)
    c.fill()
    fill(c, '#fffdf2', 'M2 2.6Q2.4 1.8 3.2 1.8Q2.8 2.8 2.2 3.2Z')
    return {
        strand: { canvas: strand.canvas, density, pivot: { x: width / 2, y: 0 } },
        drop: { canvas: drop.canvas, density, pivot: { x: size / 2, y: size / 2 } },
    }
}
