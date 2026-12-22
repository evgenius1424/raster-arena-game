import { createRandom, type Rng } from '../core/random'
import { createArt } from './canvas'
import { surfaces } from './grid'
import type { LiveMap, MapGrid, Point, Prop } from './types'

type Design = Pick<Prop, 'length' | 'weight' | 'cable'> & {
    width: number
    chains?: number
    paint(ctx: CanvasRenderingContext2D): void
}

export function placeProps(map: MapGrid, seed: number, lamps: Point[], designs: Design[]) {
    const rng = createRandom(seed ^ 0x482)
    const { tileW: w, tileH: h } = map
    const sites = []
    for (let row = 1; row < map.rows; row++)
        for (let col = 1; col < map.cols - 1; col++)
            if (map.solid(col, row - 1) && !map.solid(col, row))
                for (const offset of [0.5, 1])
                    sites.push({ x: (col + offset) * w, y: row * h, rank: rng() })
    sites.sort((a, b) => a.rank - b.rank)
    const placed: (Point & { design: Design })[] = []
    for (const design of designs) {
        const half = design.width / 2
        const site = sites.find(({ x, y }) => {
            if (
                placed.some(
                    (p) =>
                        Math.abs(p.y - y) < 48 &&
                        Math.abs(p.x - x) < (p.design.width + design.width) / 2 + 48,
                )
            )
                return false
            if (
                lamps.some(
                    (p) => Math.abs(p.x - x) < half + 8 && Math.abs(p.y - y) < design.length + 10,
                )
            )
                return false
            for (let c = Math.floor((x - half) / w); c <= Math.floor((x + half - 1) / w); c++) {
                if (!map.solid(c, y / h - 1)) return false
                for (let r = y / h; r < (y + design.length) / h; r++)
                    if (map.solid(c, r)) return false
                for (let r = y / h; r <= (y + design.length + 8) / h; r++)
                    for (let i = c - 1; i <= c + 1; i++) if (map.reserved?.(i, r)) return false
            }
            return true
        })
        if (site) placed.push({ x: site.x, y: site.y, design })
    }
    return placed
}

export function addProps(
    ctx: CanvasRenderingContext2D,
    map: MapGrid,
    seed: number,
    density: number,
    live: LiveMap | undefined,
    lamps: Point[],
    designs: Design[],
) {
    for (const { x, y, design } of placeProps(map, seed, lamps, designs)) {
        const { width, length, weight, cable, paint } = design
        const art = createArt(width, length, density)
        paint(art.ctx)
        if (live) {
            const pivot = { x: width / 2, y: 0 }
            let chains
            if (design.chains) {
                const links = createArt(width, design.chains, density)
                links.ctx.drawImage(art.canvas, 0, 0, width, length)
                art.ctx.clearRect(0, 0, width, design.chains)
                chains = { canvas: links.canvas, density, pivot }
            }
            live.props.push({
                chains,
                x,
                y,
                length,
                weight,
                cable,
                art: { canvas: art.canvas, density, pivot },
            })
        } else ctx.drawImage(art.canvas, x - width / 2, y, width, length)
    }
}

export function lampPool(
    ctx: CanvasRenderingContext2D,
    map: MapGrid,
    density: number,
    live: LiveMap | undefined,
    source: Point,
    radius: number,
    add: boolean,
    paint: (c: CanvasRenderingContext2D) => void,
    halfWidth = radius,
    top = radius,
) {
    if (!live) {
        paint(ctx)
        return
    }
    const { canvas, ctx: c } = createArt(halfWidth * 2, top + radius, density)
    c.translate(halfWidth - source.x, top - source.y)
    paint(c)
    const { tileW: w, tileH: h } = map
    for (let r = Math.floor((source.y - radius) / h); r < (source.y + radius) / h; r++)
        for (let col = Math.floor((source.x - radius) / w); col < (source.x + radius) / w; col++)
            if (map.solid(col, r)) c.clearRect(col * w, r * h, w, h)
    live.lamps.push({ ...source, add, art: { canvas, density, pivot: { x: halfWidth, y: top } } })
}

export function furnishBays(
    ctx: CanvasRenderingContext2D,
    map: MapGrid,
    rng: Rng,
    pieces: ((ctx: CanvasRenderingContext2D, x: number, y: number) => void)[],
) {
    const bays = surfaces(map).bays.map((bay) => ({ ...bay, rank: rng() }))
    bays.sort((a, b) => b.to - b.from - (a.to - a.from) || a.rank - b.rank)
    const placed: Point[] = []
    for (const [i, paint] of pieces.entries()) {
        const bay = bays[i]
        if (!bay) break
        for (let col = bay.from; col <= bay.to; col++) {
            if (nearItem(map, col, bay.row)) continue
            const spot = { x: (col + 0.5) * map.tileW, y: bay.row * map.tileH }
            paint(ctx, spot.x, spot.y)
            placed.push(spot)
            break
        }
    }
    return placed
}

function nearItem(map: MapGrid, col: number, row: number) {
    for (let r = row - 4; r < row; r++)
        for (let c = col - 1; c <= col + 1; c++) if (map.reserved?.(c, r)) return true
    return false
}
