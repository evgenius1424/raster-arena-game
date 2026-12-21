import { createRng, hash2 } from '@game/sprites'
import { createArt, grain, radial, rgba, vGradient } from '../canvas'
import { surfaces, paintContacts, forEachSolid } from '../grid'
import type { MapGrid } from '../types'
import { paintCity } from './background'

export function openTops(map: MapGrid) {
    const land: number[] = []
    for (let c = 0; c < map.cols; c++) {
        let r = 0
        while (r < map.rows && map.solid(c, r)) r++
        while (r < map.rows && !map.solid(c, r)) r++
        land[c] = r
    }
    return land
}

export function bakeNoirMap(map: MapGrid, seed: number, density: number) {
    const w = map.cols * map.tileW, h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    const rng = createRng(seed ^ 77)
    const { floors, ceilings, bays } = surfaces(map)
    const land = openTops(map)
    paintCity(ctx, w, h, seed)
    const signs = placeSigns(map, bays, rng)
    for (const s of signs) sign(ctx, s, density)
    const lamps = ceilings.filter((r, i) => r.to - r.from >= 1 && i % 2 === 0).map((r) => ({ x: ((r.from + r.to + 1) / 2) * map.tileW, y: (r.row + 1) * map.tileH }))
    for (const l of lamps) {
        ctx.save(); ctx.globalCompositeOperation = 'screen'
        ctx.fillStyle = radial(ctx, l.x, l.y + 4, 46, [[0, 'rgba(255,226,180,.55)'], [0.35, 'rgba(255,205,140,.18)'], [1, 'rgba(255,190,110,0)']])
        ctx.fillRect(l.x - 46, l.y, 92, 52); ctx.restore()
        ctx.fillStyle = '#11151b'; ctx.fillRect(l.x - 5, l.y, 10, 2.4)
        ctx.fillStyle = '#ffe9c4'; ctx.fillRect(l.x - 3.5, l.y + 2.2, 7, 1.4)
    }
    paintContacts(ctx, map)
    forEachSolid(map, (c, r) => {
        const x = c * map.tileW, y = r * map.tileH
        ctx.fillStyle = vGradient(ctx, y, y + map.tileH, [[0, '#262c36'], [1, '#1a1f27']])
        ctx.fillRect(x, y, map.tileW, map.tileH)
        for (let i = 0; i < 2; i++) for (let j = -1; j < 2; j++) {
            const bx = x + j * 16 + (i ? 8 : 0)
            const v = hash2(Math.floor(bx), r * 2 + i, seed)
            const x0 = Math.max(x, bx), x1 = Math.min(x + map.tileW, bx + 15)
            if (x1 <= x0) continue
            ctx.fillStyle = v > 0.5 ? rgba('#8fa3b8', (v - 0.5) * 0.18) : rgba('#000000', (0.5 - v) * 0.3)
            ctx.fillRect(x0, y + i * 8 + 1, x1 - x0, 7)
        }
    })
    grain(ctx, 0, 0, w, h, 0.12, density)
    for (const run of floors) {
        const y = run.row * map.tileH
        for (let c = run.from; c <= run.to; c++) {
            const x = c * map.tileW, wet = land[c] === run.row
            if (!wet) { ctx.fillStyle = '#6d7a89'; ctx.fillRect(x, y, map.tileW, 1.5); continue }
            ctx.fillStyle = vGradient(ctx, y, y + 11, [[0, 'rgba(176,200,222,.62)'], [0.3, 'rgba(120,146,172,.34)'], [1, 'rgba(90,110,130,0)']])
            ctx.fillRect(x, y, map.tileW, 11)
            ctx.fillStyle = '#dbe8f4'; ctx.fillRect(x, y, map.tileW, 1.6)
        }
    }
    for (const s of [...signs.map((s) => ({ x: s.x, y: s.y, c: s.color })), ...lamps.map((l) => ({ ...l, c: '#ffd59a' }))]) {
        const run = floors.filter((f) => f.row * map.tileH > s.y && f.from * map.tileW <= s.x && (f.to + 1) * map.tileW >= s.x).sort((a, b) => a.row - b.row)[0]
        if (!run) continue
        const wet = land[Math.floor(s.x / map.tileW)] === run.row || run.row === map.rows - 1
        if (!wet) continue
        const y = run.row * map.tileH
        ctx.save(); ctx.globalCompositeOperation = 'screen'
        for (let i = 0; i < 7; i++) {
            const dx = (rng() - 0.5) * 22
            ctx.fillStyle = vGradient(ctx, y + 1, y + 14, [[0, rgba(s.c, 0.75)], [1, rgba(s.c, 0)]])
            ctx.fillRect(s.x + dx, y + 1, 1 + rng() * 3, 9 + rng() * 6)
        }
        ctx.restore()
    }
    flood(ctx, map, density, canvas)
    return canvas
}

function flood(ctx: CanvasRenderingContext2D, map: MapGrid, d: number, canvas: HTMLCanvasElement) {
    const r = map.rows - 1, y = r * map.tileH, w = map.cols * map.tileW, H = map.tileH
    ctx.save()
    ctx.fillStyle = '#141a22'; ctx.fillRect(map.tileW, y, w - 2 * map.tileW, H)
    ctx.globalAlpha = 0.95
    for (let i = 0; i < H * 2; i++) {
        const src = y - (i / 2) * 3.2 - 2, off = Math.sin(i * 1.7) * (0.4 + i * 0.06)
        ctx.drawImage(canvas, map.tileW * d, src * d, (w - 2 * map.tileW) * d, d, map.tileW + off, y + i / 2, w - 2 * map.tileW, 0.55)
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = vGradient(ctx, y, y + H, [[0, 'rgba(20,28,38,.05)'], [1, 'rgba(14,19,26,.45)']]); ctx.fillRect(map.tileW, y, w - 2 * map.tileW, H)
    ctx.fillStyle = '#dbe8f4'; ctx.fillRect(map.tileW, y, w - 2 * map.tileW, 1.5)
    ctx.restore()
}

function placeSigns(map: MapGrid, bays: any[], rng: () => number) {
    const words = [['HOTEL', '#ff3b4e'], ['BAR', '#38e0d0'], ['JAZZ', '#ff3b4e'], ['24H', '#38e0d0']]
    const out: any[] = []
    for (const b of bays) {
        if (b.to - b.from < 2 || rng() < 0.45 || out.length >= 4) continue
        const x = ((b.from + b.to + 1) / 2) * map.tileW, y = (b.row - 3) * map.tileH
        if (out.some((s) => Math.hypot(s.x - x, s.y - y) < 170)) continue
        out.push({ x, y, text: words[out.length][0], color: words[out.length][1] })
    }
    return out
}

function sign(ctx: CanvasRenderingContext2D, s: any, d: number) {
    ctx.save()
    ctx.font = '700 17px "Rajdhani","Segoe UI",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(16,20,27,.82)'; const w = ctx.measureText(s.text).width + 14
    ctx.fillRect(s.x - w / 2, s.y - 11, w, 22)
    ctx.shadowColor = s.color; ctx.shadowBlur = 9 * d; ctx.fillStyle = s.color
    ctx.fillText(s.text, s.x, s.y + 1); ctx.shadowBlur = 2 * d; ctx.fillStyle = rgba('#ffffff', 0.45); ctx.fillText(s.text, s.x, s.y + 1)
    ctx.restore()
}
