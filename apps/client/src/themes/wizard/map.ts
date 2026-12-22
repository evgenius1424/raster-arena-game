import { addProps, lampPool } from '../props'
import { paintPlatforms } from '../materials'
import { createRandom, hash2, type Rng } from '../../core/random'
import { createArt, grain, radial, rgba, shade, vGradient } from '../canvas'
import { surfaces, paintContacts, paintLips, forEachSolid, reachBelow, type Run } from '../grid'
import type { MapGrid, LiveMap } from '../types'
import { cutOpenings, insideOpening, sceneryLayer, wallOpenings } from '../scenery'
import { flame } from './draw'
import { W } from './palette'
import { outlineArch, paintArchFrame, paintCastles, paintNightSky } from './scenery'

const BLOCK_W = 24
const BLOCK_H = 12
const BRICK_W = 16
const BRICK_H = 8

interface Torch {
    x: number
    y: number
    reach: number
}

interface Window {
    x: number
    y: number
    w: number
    h: number
}

type Ctx = CanvasRenderingContext2D

const CORBEL = [26, 17, 9]

export function bakeWizardMap(
    map: MapGrid,
    seed: number,
    density: number,
    live?: LiveMap,
): HTMLCanvasElement {
    const width = map.cols * map.tileW
    const height = map.rows * map.tileH
    const { canvas, ctx } = createArt(width, height, density)
    const rng = createRandom(seed)

    const { ceilings, floors } = surfaces(map)
    const openings = live?.scenery ? wallOpenings(map) : []
    const windows = openings.length ? [] : placeWindows(map, rng)
    const torches = placeTorches(map, ceilings, rng).filter(
        ({ x, y }) => !insideOpening(openings, x, y, 12),
    )

    if (openings.length) {
        sceneryLayer(ctx, map, density, live, 0.3, (c) => paintNightSky(c, width, height, seed))
        sceneryLayer(ctx, map, density, live, 0.6, (c) => paintCastles(c, width, height, seed))
    }
    paintBackWall(ctx, width, height, seed)
    cutOpenings(ctx, openings, outlineArch)
    for (const opening of openings) paintArchFrame(ctx, opening)
    const holes = openings.map(({ x, y, width: w, height: h }) => ({ x, y, w, h }))
    masonry(ctx, map, [...windows, ...holes], seed)
    paintWindows(ctx, windows, rng)
    grain(ctx, 0, 0, width, height, 0.21, density, !!live?.scenery)
    for (const t of torches)
        lampPool(
            ctx,
            map,
            density,
            live,
            t,
            Math.ceil(Math.max(46, t.reach * 0.9)) + 4,
            true,
            (c) => paintTorchLight(c, [t]),
        )
    paintVines(ctx, map, ceilings, createRandom(seed ^ 0x481))
    paintContacts(ctx, map)
    forEachSolid(map, (col, row) => paintTile(ctx, map, col, row, seed))
    paintPlatforms(ctx, map, 'wizard')
    paintLips(ctx, map, shade(W.stoneTop, 0.55))
    grain(ctx, 0, 0, width, height, 0.14, density, !!live?.scenery)
    paintMoss(ctx, map, floors, rng)
    paintCandles(ctx, map, floors, createRandom(seed ^ 0x483), density)
    paintTorches(ctx, torches, density)
    const cloth = {
        width: 16,
        length: 35,
        weight: 0.85,
        paint: (c: Ctx) => banner(c, 2, 0, 12, 34, '#573957'),
    }
    const chain = {
        width: 8,
        length: 30,
        weight: 1.3,
        paint: (c: Ctx) => {
            c.strokeStyle = '#857461'
            c.lineWidth = 1.3
            for (let i = 0; i < 6; i++) {
                c.beginPath()
                c.ellipse(4, 3 + i * 4.5, i % 2 ? 1 : 2, 2.4, 0, 0, Math.PI * 2)
                c.stroke()
            }
        },
    }
    addProps(ctx, map, seed, density, live, torches, [cloth, chain, cloth, cloth, chain, cloth])
    return canvas
}

function paintBackWall(ctx: Ctx, width: number, height: number, seed: number) {
    ctx.fillStyle = vGradient(ctx, 0, height, [
        [0, W.wallA],
        [1, W.wallB],
    ])
    ctx.fillRect(0, 0, width, height)
    for (let row = 0; row * BLOCK_H < height; row++) {
        const y = row * BLOCK_H
        const offset = row % 2 ? BLOCK_W / 2 : 0
        for (let x = -offset; x < width; x += BLOCK_W) {
            const h = hash2(Math.floor(x / BLOCK_W) + row * 7, row, seed)
            ctx.fillStyle = rgba(h > 0.5 ? '#ffffff' : '#000000', Math.abs(h - 0.5) * 0.09)
            ctx.fillRect(x + 1, y + 1, BLOCK_W - 1, BLOCK_H - 1)
            ctx.fillStyle = rgba('#ffffff', 0.035)
            ctx.fillRect(x + 1, y + 1, BLOCK_W - 1, 0.8)
            ctx.fillStyle = W.wallMortar
            ctx.fillRect(x, y, BLOCK_W, 1)
            ctx.fillRect(x, y, 1, BLOCK_H)
            if (h < 0.06) crack(ctx, x + 6, y + 3, h * 100)
        }
    }
}

function crack(ctx: Ctx, x: number, y: number, k: number) {
    ctx.strokeStyle = rgba(W.wallMortar, 0.9)
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 3 + (k % 3), y + 3)
    ctx.lineTo(x + 2, y + 6)
    ctx.lineTo(x + 6, y + 8)
    ctx.stroke()
}

function placeWindows(map: MapGrid, rng: Rng): Window[] {
    const out: Window[] = []
    const cols = 2
    const rows = 4
    for (let r = 1; r + rows < map.rows - 1; r += 6) {
        for (let c = 1; c + cols < map.cols - 1; c += 5) {
            if (rng() > 0.35) continue
            if (!areaEmpty(map, c - 1, r - 1, cols + 2, rows + 2)) continue
            out.push({
                x: c * map.tileW,
                y: r * map.tileH,
                w: cols * map.tileW,
                h: rows * map.tileH,
            })
        }
    }
    return out
}

function areaEmpty(map: MapGrid, c0: number, r0: number, w: number, h: number) {
    for (let r = r0; r < r0 + h; r++)
        for (let c = c0; c < c0 + w; c++) if (map.solid(c, r)) return false
    return true
}

function paintWindows(ctx: Ctx, windows: Window[], rng: Rng) {
    for (const win of windows) {
        const iw = win.w - 20
        const ix = win.x + 10
        const iy = win.y + 6
        const ih = win.h - 10
        const arch = () => {
            ctx.beginPath()
            ctx.moveTo(ix, iy + ih)
            ctx.lineTo(ix, iy + iw / 2)
            ctx.arc(ix + iw / 2, iy + iw / 2, iw / 2, Math.PI, 0)
            ctx.lineTo(ix + iw, iy + ih)
            ctx.closePath()
        }
        ctx.save()
        ctx.lineWidth = 5
        ctx.strokeStyle = shade(W.stoneLow, -0.2)
        arch()
        ctx.stroke()
        ctx.lineWidth = 2
        ctx.strokeStyle = W.stoneMid
        ctx.stroke()
        ctx.fillStyle = vGradient(ctx, iy, iy + ih, [
            [0, '#1a1f4a'],
            [1, '#0b0d24'],
        ])
        ctx.fill()
        ctx.clip()
        for (let i = 0; i < 6; i++) {
            ctx.fillStyle = rgba('#ffffff', 0.4 + rng() * 0.5)
            ctx.fillRect(ix + rng() * iw, iy + rng() * ih * 0.7, 0.8, 0.8)
        }
        ctx.fillStyle = W.wallMortar
        ctx.fillRect(ix + iw / 2 - 0.6, iy, 1.2, ih)
        ctx.fillRect(ix, iy + ih * 0.55, iw, 1.2)
        ctx.restore()
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.beginPath()
        ctx.moveTo(ix, iy + ih)
        ctx.lineTo(ix + iw, iy + ih)
        ctx.lineTo(ix + iw + 26, iy + ih + 50)
        ctx.lineTo(ix + 18, iy + ih + 50)
        ctx.closePath()
        ctx.fillStyle = vGradient(ctx, iy + ih, iy + ih + 50, [
            [0, rgba('#6a7aff', 0.12)],
            [1, rgba('#6a7aff', 0)],
        ])
        ctx.fill()
        ctx.restore()
    }
}

function paintTile(ctx: Ctx, map: MapGrid, col: number, row: number, seed: number) {
    const s = (c: number, r: number) => map.solid(c, r)
    const top = !s(col, row - 1)
    const bottom = !s(col, row + 1)
    const left = !s(col - 1, row)
    const right = !s(col + 1, row)
    const tw = map.tileW
    const th = map.tileH
    const x = col * tw
    const y = row * th
    const team = map.team(col, row)
    const teamColor = team === 'red' ? W.teamRed : team === 'blue' ? W.teamBlue : null
    const deep = !top && !bottom && !left && !right

    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, tw, th)
    ctx.clip()
    ctx.fillStyle = W.mortar
    ctx.fillRect(x, y, tw, th)
    for (let by = 0; by < th; by += BRICK_H) {
        const brickRow = (y + by) / BRICK_H
        const offset = brickRow % 2 ? BRICK_W / 2 : 0
        for (let bx = x - offset - (x % BRICK_W); bx < x + tw; bx += BRICK_W) {
            const h = hash2(Math.floor(bx / BRICK_W), brickRow, seed)
            const base = deep ? W.stoneDeep : shade(W.stoneMid, (h - 0.5) * 0.34)
            const top0 = by === 0 && top
            ctx.fillStyle = vGradient(ctx, y + by, y + by + BRICK_H, [
                [0, top0 ? W.stoneTop : shade(base, 0.12)],
                [1, deep ? W.stoneDeep : shade(base, -0.25)],
            ])
            ctx.beginPath()
            ctx.roundRect(bx + 0.6, y + by + 0.6, BRICK_W - 1.2, BRICK_H - 1.2, 1.4)
            ctx.fill()
            if (!deep) {
                ctx.fillStyle = rgba('#ffffff', 0.12)
                ctx.fillRect(bx + 1.4, y + by + 0.8, BRICK_W - 3, 0.6)
            }
        }
    }
    if (top) {
        ctx.fillStyle = vGradient(ctx, y, y + 3, [
            [0, teamColor ?? shade(W.stoneTop, 0.35)],
            [1, rgba(W.stoneTop, 0)],
        ])
        ctx.fillRect(x, y, tw, 3)
    }
    if (top && hash2(col, row, seed ^ 0x172) < 0.2) crack(ctx, x + tw / 2, y + 2, 0.65)
    if (bottom) {
        ctx.fillStyle = vGradient(ctx, y + th - 4, y + th, [
            [0, rgba(W.ink, 0)],
            [1, rgba(W.ink, 0.85)],
        ])
        ctx.fillRect(x, y + th - 4, tw, 4)
    }
    if (left) {
        ctx.fillStyle = rgba(W.stoneTop, 0.4)
        ctx.fillRect(x, y, 1, th)
    }
    if (right) {
        ctx.fillStyle = rgba(W.ink, 0.8)
        ctx.fillRect(x + tw - 1.2, y, 1.2, th)
    }
    ctx.restore()
    if (teamColor && top) rune(ctx, x + tw / 2, y + th / 2 + 1, teamColor)
}

function rune(ctx: Ctx, x: number, y: number, color: string) {
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = 5
    ctx.strokeStyle = shade(color, 0.4)
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.moveTo(x - 3, y - 3)
    ctx.lineTo(x, y + 3)
    ctx.lineTo(x + 3, y - 3)
    ctx.moveTo(x - 2, y)
    ctx.lineTo(x + 2, y)
    ctx.stroke()
    ctx.restore()
}

function paintMoss(ctx: Ctx, map: MapGrid, floors: Run[], rng: Rng) {
    for (const run of floors) {
        const y = run.row * map.tileH
        const x0 = run.from * map.tileW
        const x1 = (run.to + 1) * map.tileW
        let x = x0 + rng() * 8
        while (x < x1 - 2) {
            const len = 6 + rng() * 22
            if (rng() < 0.55) mossPatch(ctx, x, Math.min(x1, x + len), y, rng)
            x += len + rng() * 18
        }
    }
}

function mossPatch(ctx: Ctx, x0: number, x1: number, y: number, rng: Rng) {
    ctx.fillStyle = W.mossDark
    ctx.beginPath()
    ctx.moveTo(x0, y + 1.6)
    ctx.quadraticCurveTo((x0 + x1) / 2, y - 1.6, x1, y + 1.6)
    ctx.lineTo(x1, y + 2.2)
    ctx.quadraticCurveTo((x0 + x1) / 2, y + 3.4, x0, y + 2.2)
    ctx.closePath()
    ctx.fill()
    for (let x = x0 + 1; x < x1 - 1; x += 1.4 + rng() * 1.6) {
        const h = 1 + rng() * 2.6
        ctx.strokeStyle = rng() < 0.4 ? W.mossHi : W.moss
        ctx.lineWidth = 0.7
        ctx.beginPath()
        ctx.moveTo(x, y + 1)
        ctx.lineTo(x + (rng() - 0.5) * 1.4, y + 1 - h)
        ctx.stroke()
    }
    if (rng() < 0.3) {
        ctx.fillStyle = rng() < 0.5 ? '#ffd9f2' : '#fff4b8'
        ctx.beginPath()
        ctx.arc(x0 + (x1 - x0) * rng(), y - 1.4, 0.8, 0, Math.PI * 2)
        ctx.fill()
    }
}

function paintVines(ctx: Ctx, map: MapGrid, ceilings: Run[], rng: Rng) {
    for (const run of ceilings) {
        const y = (run.row + 1) * map.tileH
        for (let c = run.from; c <= run.to; c++) {
            if (rng() > 0.22) continue
            const x = c * map.tileW + 4 + rng() * (map.tileW - 8)
            const len = 6 + rng() * 16
            vine(ctx, x, y, len, rng)
        }
    }
}

function vine(ctx: Ctx, x: number, y: number, len: number, rng: Rng) {
    const sway = (rng() - 0.5) * 6
    ctx.strokeStyle = W.mossDark
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + sway, y + len * 0.6, x + sway * 0.4, y + len)
    ctx.stroke()
    for (let t = 0.25; t < 1; t += 0.22) {
        const lx = x + sway * t * (1.4 - t)
        const ly = y + len * t
        ctx.fillStyle = rng() < 0.5 ? W.moss : W.mossHi
        ctx.beginPath()
        ctx.ellipse(lx + (rng() < 0.5 ? -1.2 : 1.2), ly, 1.4, 0.8, rng(), 0, Math.PI * 2)
        ctx.fill()
    }
}

function banner(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = W.goldDark
    ctx.fillRect(x - 2, y, w + 4, 1.6)
    ctx.beginPath()
    ctx.moveTo(x, y + 1)
    ctx.lineTo(x + w, y + 1)
    ctx.lineTo(x + w, y + h)
    ctx.lineTo(x + w - 2, y + h - 4)
    ctx.lineTo(x + w - 3, y + h - 2)
    ctx.lineTo(x + w / 2, y + h - 4)
    ctx.lineTo(x, y + h)
    ctx.closePath()
    ctx.fillStyle = vGradient(ctx, y, y + h, [
        [0, shade(color, 0.1)],
        [1, shade(color, -0.4)],
    ])
    ctx.fill()
    ctx.strokeStyle = W.goldDark
    ctx.lineWidth = 0.7
    ctx.stroke()
    ctx.fillStyle = W.gold
    ctx.beginPath()
    ctx.moveTo(x + w / 2, y + h * 0.28)
    ctx.lineTo(x + w / 2 + 2.6, y + h * 0.45)
    ctx.lineTo(x + w / 2, y + h * 0.62)
    ctx.lineTo(x + w / 2 - 2.6, y + h * 0.45)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#513329'
    for (const dx of [1, w - 3]) ctx.fillRect(x + dx, y, 2, 4)
    ctx.fillStyle = rgba('#000000', 0.25)
    ctx.fillRect(x + w - 2.4, y + 1, 2.4, h - 2)
}

function placeTorches(map: MapGrid, ceilings: Run[], rng: Rng): Torch[] {
    const torches: Torch[] = []
    for (const run of ceilings) {
        if (run.to - run.from < 1 || rng() > 0.5) continue
        const x = ((run.from + run.to + 1) / 2) * map.tileW
        const y = (run.row + 1) * map.tileH + 9
        if (map.solid(Math.floor(x / map.tileW), run.row + 1)) continue
        torches.push({ x, y, reach: reachBelow(map, x, run.row + 1) })
    }
    return torches
}

function paintTorchLight(ctx: Ctx, torches: Torch[]) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const t of torches) {
        const r = Math.max(46, t.reach * 0.9)
        ctx.fillStyle = radial(ctx, t.x, t.y - 4, r, [
            [0, rgba(W.fire, 0.4)],
            [0.3, rgba(W.fire, 0.16)],
            [0.7, rgba(W.fireDeep, 0.05)],
            [1, rgba(W.fireDeep, 0)],
        ])
        ctx.fillRect(t.x - r, t.y - 4 - r, r * 2, r * 2)
    }
    ctx.restore()
}

function paintTorches(ctx: Ctx, torches: Torch[], d: number) {
    for (const t of torches) {
        ctx.strokeStyle = '#2a2430'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(t.x, t.y - 9)
        ctx.lineTo(t.x, t.y - 4)
        ctx.stroke()
        ctx.fillStyle = vGradient(ctx, t.y - 4, t.y + 1, [
            [0, '#5a4a3a'],
            [1, '#221a14'],
        ])
        ctx.beginPath()
        ctx.moveTo(t.x - 3.4, t.y - 4)
        ctx.lineTo(t.x + 3.4, t.y - 4)
        ctx.lineTo(t.x + 1.4, t.y + 1)
        ctx.lineTo(t.x - 1.4, t.y + 1)
        ctx.closePath()
        ctx.fill()
        flame(ctx, d, t.x, t.y - 4.6, 7)
    }
}

function paintCandles(ctx: Ctx, map: MapGrid, floors: Run[], rng: Rng, d: number) {
    for (const run of floors) {
        if (run.row === 0 || run.from === run.to || rng() > 0.32) continue
        const x = rng() < 0.5 ? run.from * map.tileW + 5 : (run.to + 1) * map.tileW - 12
        const y = run.row * map.tileH
        if (map.solid(Math.floor(x / map.tileW), run.row - 1)) continue
        const count = 1 + Math.floor(rng() * 3)
        for (let i = 0; i < count; i++) candle(ctx, x + i * 3.2, y, 3 + rng() * 3, d)
    }
}

function candle(ctx: Ctx, x: number, y: number, h: number, d: number) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = radial(ctx, x, y - h - 2, 14, [
        [0, rgba(W.fire, 0.16)],
        [1, rgba(W.fire, 0)],
    ])
    ctx.fillRect(x - 14, y - h - 16, 28, 28)
    ctx.restore()
    ctx.fillStyle = vGradient(ctx, y - h, y, [
        [0, '#f6ead0'],
        [1, '#b8a88a'],
    ])
    ctx.fillRect(x - 0.9, y - h, 1.8, h)
    flame(ctx, d, x, y - h - 0.2, 2.4)
}

function masonry(ctx: Ctx, map: MapGrid, windows: Window[], seed: number) {
    const rng = createRandom(seed ^ 0x2def)
    const { bays, supports, inner } = surfaces(map)
    ctx.save()
    for (const { from, to, row } of bays) {
        const x = ((from + to + 1) * map.tileW) / 2
        const y = row * map.tileH
        if (
            hash2(from, row, seed ^ 0x3c2) > 0.52 ||
            windows.some(
                (win) =>
                    win.x < x + 24 && win.x + win.w > x - 24 && win.y < y && win.y + win.h > y - 60,
            )
        )
            continue
        ctx.beginPath()
        ctx.moveTo(x - 17, y)
        ctx.arc(x, y - 34, 17, Math.PI, 2 * Math.PI)
        ctx.lineTo(x + 17, y)
        ctx.fillStyle = vGradient(ctx, y - 52, y, [
            [0, '#110e21'],
            [1, '#211d36'],
        ])
        ctx.fill()
        ctx.lineWidth = 6
        for (let i = 0; i < 7; i++) {
            const a = Math.PI * (1 + i / 7)
            ctx.beginPath()
            ctx.arc(x, y - 34, 19, a + 0.03, a + Math.PI / 7 - 0.03)
            ctx.strokeStyle = backStone(from + i, row, seed)
            ctx.stroke()
        }
        for (const dx of [-22, 16])
            for (let i = 0; i < 4; i++) {
                ctx.fillStyle = backStone(from + dx, row + i, seed)
                ctx.fillRect(x + dx, y - 33 + i * 8.5, 6, 7.5)
            }
        if (rng() < 0.5) {
            ctx.globalAlpha = 0.35
            rune(ctx, x, y - 29, '#494264')
            ctx.globalAlpha = 1
        }
    }
    for (const { row, from, to } of supports) {
        const y = (row + 1) * map.tileH
        for (const side of [1, -1]) {
            const x = (side === 1 ? from : to + 1) * map.tileW
            CORBEL.forEach((w, i) => {
                const left = side === 1 ? x + 2 : x - 2 - w
                ctx.fillStyle = W.ink
                ctx.fillRect(left - 1, y + i * 6, w + 2, 7)
                ctx.fillStyle = backStone(from + i, row + side, seed)
                ctx.fillRect(left, y + i * 6, w, 5)
            })
        }
    }
    ctx.fillStyle = 'rgba(18,34,36,.46)'
    for (const { x, y, dx, dy } of inner) {
        if (dy > 0) continue
        ctx.beginPath()
        ctx.ellipse(x + dx * 4, y, 13, 6, 0, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.restore()
}

function backStone(col: number, row: number, seed: number) {
    return shade('#3b3645', (hash2(col, row, seed ^ 0x51c) - 0.5) * 0.3)
}
