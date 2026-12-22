import { createRandom } from '../core/random'
import { createArt, rgba, shade, vGradient } from './canvas'
import type { Art, Point, TerrainStyle } from './types'

type Ctx = CanvasRenderingContext2D

export interface Pool extends Point {
    width: number
    height: number
}

export interface Portal extends Point {
    pair: number
}

export interface Terrain {
    pools: Pool[]
    pads: Point[]
    entrances: Portal[]
    exits: Portal[]
}

export const PORTAL = { width: 26, height: 46, squash: 0.52 }
export const LAVA_DIP = 4

const LAVA_BED = 10
const PAD = { width: 28, height: 6 }
const CHEVRON = { width: 14, height: 7 }
const BLOTCHES = { width: 160, height: 32 }

export function padArt(style: TerrainStyle, density: number): Art {
    const { width: w, height: h } = PAD
    const { canvas, ctx } = createArt(w, h, density)
    ctx.fillStyle = shade(style.padBase, -0.5)
    ctx.fill(new Path2D(`M0 ${h} L3 1.5 H${w - 3} L${w} ${h}Z`))
    ctx.fillStyle = style.padBase
    ctx.fill(new Path2D(`M2 ${h} L4.5 2 H${w - 4.5} L${w - 2} ${h}Z`))
    ctx.fillStyle = style.pad
    ctx.fillRect(4, 0.6, w - 8, 1.8)
    ctx.fillStyle = shade(style.pad, 0.6)
    ctx.fillRect(7, 0.6, w - 14, 0.7)
    return { canvas, density, pivot: { x: w / 2, y: h } }
}

export function chevronArt(style: TerrainStyle, density: number): Art {
    const { width: w, height: h } = CHEVRON
    const { canvas, ctx } = createArt(w, h, density)
    ctx.strokeStyle = style.pad
    ctx.lineWidth = 2
    ctx.stroke(new Path2D(`M2 ${h - 1.5} L${w / 2} 1.5 L${w - 2} ${h - 1.5}`))
    return { canvas, density, pivot: { x: w / 2, y: h / 2 } }
}

export function frameArt(style: TerrainStyle, pair: number, density: number): Art {
    const w = PORTAL.width + 8
    const h = PORTAL.height + 6
    const { canvas, ctx } = createArt(w, h, density)
    const ring = (inset: number) => {
        ctx.beginPath()
        ctx.ellipse(w / 2, h / 2, w / 2 - inset, h / 2 - inset, 0, 0, Math.PI * 2)
    }
    ring(3)
    ctx.fillStyle = rgba(shade(style.portals[pair]!, -0.85), 0.9)
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = shade(style.portalFrame, -0.5)
    ctx.stroke()
    ctx.lineWidth = 2.2
    ctx.strokeStyle = style.portalFrame
    ctx.stroke()
    ring(5.4)
    ctx.lineWidth = 1.2
    ctx.strokeStyle = style.portals[pair]!
    ctx.stroke()
    return { canvas, density, pivot: { x: w / 2, y: h / 2 } }
}

export function swirlArt(style: TerrainStyle, pair: number, density: number): Art {
    const size = PORTAL.height - 6
    const { canvas, ctx } = createArt(size, size, density)
    const color = style.portals[pair]!
    ctx.translate(size / 2, size / 2)
    for (let arm = 0; arm < 3; arm++) {
        ctx.rotate((Math.PI * 2) / 3)
        for (let i = 0; i < 26; i++) {
            const t = i / 26
            const radius = 2 + t * (size / 2 - 3)
            ctx.beginPath()
            ctx.arc(0, 0, radius, t * 3.4, t * 3.4 + 0.34)
            ctx.lineWidth = 1.2 + 2.6 * t
            ctx.strokeStyle = rgba(shade(color, 0.6 * (1 - t)), 0.9 * (1 - t * 0.6))
            ctx.stroke()
        }
    }
    return { canvas, density, pivot: { x: size / 2, y: size / 2 } }
}

export function lavaDepth(pool: Pool) {
    return pool.height - LAVA_DIP + LAVA_BED
}

export function lavaArt({ lava }: TerrainStyle, pool: Pool, density: number) {
    const height = lavaDepth(pool)
    const { canvas, ctx } = createArt(pool.width, height, density)
    ctx.fillStyle = vGradient(ctx, 0, height, [
        [0, lava.top],
        [1, lava.deep],
    ])
    ctx.fillRect(0, 0, pool.width, height)
    return canvas
}

export function blotchArt({ lava }: TerrainStyle, density: number) {
    const { width: w, height: h } = BLOTCHES
    const { canvas, ctx } = createArt(w, h, density)
    const rng = createRandom(0x1a7a)
    for (let i = 0; i < 13; i++) {
        const x = rng() * w
        const y = 4 + rng() * (h - 8)
        const rx = 5 + rng() * 13
        ctx.fillStyle = rgba(i % 3 ? lava.blotch : lava.crest, i % 3 ? 0.4 : 0.22)
        for (const wrap of [-w, 0, w]) {
            ctx.beginPath()
            ctx.ellipse(x + wrap, y, rx, 1.2 + rx * 0.12, 0, 0, Math.PI * 2)
            ctx.fill()
        }
    }
    return canvas
}

export function paintTerrain(ctx: Ctx, terrain: Terrain, style: TerrainStyle, density: number) {
    for (const pool of terrain.pools) {
        const art = lavaArt(style, pool, density)
        ctx.drawImage(art, pool.x, pool.y + LAVA_DIP, pool.width, lavaDepth(pool))
        ctx.fillStyle = style.lava.crest
        ctx.fillRect(pool.x, pool.y + LAVA_DIP, pool.width, 2)
    }
    for (const pad of terrain.pads) place(ctx, padArt(style, density), pad.x, pad.y)
    for (const { x, y, pair } of [...terrain.entrances, ...terrain.exits])
        place(ctx, frameArt(style, pair, density), x, y - PORTAL.height / 2)
}

function place(ctx: Ctx, { canvas, density, pivot }: Art, x: number, y: number) {
    const width = canvas.width / density
    ctx.drawImage(canvas, x - pivot.x, y - pivot.y, width, canvas.height / density)
}
