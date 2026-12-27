import type { Rng } from '../../core/random'
import { rect, shade, vGradient } from '../canvas'
import { forEachSolid, type Run } from '../grid'
import type { MapGrid } from '../types'

type Ctx = CanvasRenderingContext2D

const MORTAR = '#1d2136'
const INDIGO_STONE = '#48527a'
const PLUM_STONE = '#6b5573'
const GOLD_SEAM = '#e2b46c'

export const PLATFORMS = {
    lacquer: (ctx: Ctx, w: number, h: number) => paintWaves(ctx, w, h, '#96382f', '#e29a72'),
    indigo: (ctx: Ctx, w: number, h: number) => paintWaves(ctx, w, h, '#2f4a7c', '#a9bfdd'),
}

export function paintStonework(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of solidRuns(map)) {
        const end = (to + 1) * w
        rect(ctx, MORTAR, from * w, row * h, end - from * w, h)
        for (let x = from * w; x < end;) {
            const width = end - x < 44 ? end - x : 18 + Math.floor(rng() * 20)
            paintStone(ctx, x, row * h, width, h, rng)
            x += width
        }
    }
    forEachSolid(map, (col, row) => {
        if (!map.solid(col, row + 1)) rect(ctx, '#151829', col * w, row * h + h - 2, w, 2)
    })
}

function paintStone(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng) {
    const tone = shade(rng() < 0.3 ? PLUM_STONE : INDIGO_STONE, rng() * 0.24 - 0.14)
    const a = 1 + rng() * 4
    const b = 1 + rng() * 4
    const face = new Path2D(
        `M.6 ${a}L${a} .5H${w - b}L${w - 0.5} ${b}L${w - 1} ${h - 4}L${w - a} ${h - 1}L${b} ${h - 0.6}L.6 ${h - 3}Z`,
    )
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.2)],
        [0.24, tone],
        [1, shade(tone, -0.42)],
    ])
    ctx.fill(face)
    ctx.clip(face)
    stroke(ctx, `M.9 ${h - 3}V${a}L${a} .9H${w - b}`, '#f3cfd066', 0.85)
    for (let i = 0; i < w; i++)
        stroke(
            ctx,
            `M${rng() * w} ${rng() * h}l${rng() * 6} ${-rng() * 1.7}`,
            rng() < 0.5 ? '#14182e30' : '#e6dcf01f',
            0.24 + rng() * 0.7,
        )
    if (rng() < 0.035) {
        const seam = w * 0.35
        stroke(ctx, `M${seam} 0l4 4 -2 2 6 3 -2 5 5 3m-3 -10l4 -3 8 1`, GOLD_SEAM, 0.8)
        stroke(ctx, `M${seam + 0.6} 0l2.4 2.4M${seam + 8} 7l2 -1.5`, '#fff1be', 0.55)
    }
    ctx.restore()
}

function paintWaves(ctx: Ctx, w: number, h: number, ground: string, line: string) {
    rect(ctx, shade(ground, -0.25), 1, 2, w - 2, h - 3)
    ctx.save()
    ctx.beginPath()
    ctx.rect(1, 3, w - 2, h - 6)
    ctx.clip()
    ctx.strokeStyle = line
    ctx.lineWidth = 0.6
    for (let row = 0; row < 3; row++)
        for (let x = row % 2 ? 0 : 8; x < w + 8; x += 16)
            for (const radius of [9, 7, 5, 3]) {
                ctx.beginPath()
                ctx.arc(x, 10 + row * 5, radius, Math.PI, Math.PI * 2)
                ctx.fillStyle = ground
                ctx.fill()
                ctx.stroke()
            }
    ctx.restore()
    for (const x of [1, w - 8]) {
        rect(ctx, '#b98743', x, 2, 7, h - 3)
        rect(ctx, '#f0cf8a', x + 1, 5, 5, 1)
        rect(ctx, '#7d5530', x + 1, h - 5, 5, 1)
    }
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

function stroke(ctx: Ctx, path: string, color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}
