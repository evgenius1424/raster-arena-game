import type { Rng } from '../../core/random'
import { createArt, disc, fill, hGradient, radial } from '../canvas'
import { surfaces } from '../grid'
import type { BreezeArt, Drip, LiveMap, MapGrid } from '../types'
import { basil, line } from './draw'

const DRIP_CHANCE = 0.62
const STEAM_CHANCE = 0.3
const SPROUT_CHANCE = 0.2

export function addDrips(live: LiveMap, map: MapGrid, density: number, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const spots: Drip[] = []
    for (const { row, from, to } of surfaces(map).ceilings)
        for (let col = from; col <= to; col += 3) {
            if (rng() > DRIP_CHANCE) continue
            const at = Math.min(to, col + Math.floor(rng() * 3))
            let floor = row + 1
            while (floor < map.rows && !map.solid(at, floor)) floor++
            const y = (row + 1) * h
            const fall = floor * h - y
            if (fall < h * 3) continue
            spots.push({
                x: (at + 0.18 + rng() * 0.64) * w,
                y,
                fall,
                length: Math.min(fall * 0.4, row === 0 ? 24 + rng() * 26 : 13 + rng() * 17),
                scale: 0.8 + rng() * 0.45,
            })
        }
    live.drips = { ...dripArt(density), spots }
}

export function addSteam(breeze: BreezeArt[], map: MapGrid, density: number, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        if (rng() > STEAM_CHANCE) continue
        const col = from + Math.floor(rng() * (to - from + 1))
        const [width, height] = [15, 30]
        if ([1, 2].some((up) => map.solid(col, row - up) || map.reserved?.(col, row - up))) continue
        const { canvas, ctx } = createArt(width, height, density)
        for (let i = 0; i < 16; i++) {
            const t = i / 15
            const [x, y] = [width / 2 + Math.sin(t * 7) * 2.6 * t, height * (0.97 - t * 0.85)]
            const r = 1.6 + t * 4.2
            ctx.fillStyle = radial(ctx, x, y, r, [
                [0, `rgba(255,232,205,${0.2 * (1 - t) * Math.min(1, t * 5)})`],
                [1, 'rgba(255,232,205,0)'],
            ])
            ctx.fillRect(x - r, y - r, r * 2, r * 2)
        }
        breeze.push({
            kind: 'smoke',
            canvas,
            density,
            x: (col + 0.3 + rng() * 0.4) * w,
            y: row * h + 0.5,
            pin: height,
        })
    }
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

function dripArt(density: number) {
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
