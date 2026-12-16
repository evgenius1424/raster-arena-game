import { createRng, hash2, type Rng } from '@game/sprites'
import { createArt, grain, radial, rgba, shade, vGradient } from '../canvas'
import type { MapGrid } from '../types'
import { C } from './palette'

const PANEL_W = 64
const PANEL_H = 48
const BEVEL = 3
const CORNER = 2.5

interface Run {
    row: number
    from: number
    to: number
}

interface Lamp {
    x: number
    y: number
    reach: number
}

type Ctx = CanvasRenderingContext2D

export function bakeFoundryMap(map: MapGrid, seed: number, density: number): HTMLCanvasElement {
    const width = map.cols * map.tileW
    const height = map.rows * map.tileH
    const { canvas, ctx } = createArt(width, height, density)
    const rng = createRng(seed)

    const ceilings = findRuns(map, (c, r) => map.solid(c, r) && !map.solid(c, r + 1))
    const platforms = findRuns(
        map,
        (c, r) => map.solid(c, r) && !map.solid(c, r - 1) && !map.solid(c, r + 1),
    )
    const lamps = placeLamps(map, ceilings, rng)
    const strips = platforms.filter(() => rng() < 0.45)

    paintBackWall(ctx, width, height, seed)
    paintPipes(ctx, map, width, height, rng)
    grain(ctx, 0, 0, width, height, 0.35, density)
    paintLampLight(ctx, lamps)
    paintShadows(ctx, map)
    paintTiles(ctx, map, strips)
    grain(ctx, 0, 0, width, height, 0.12, density)
    paintStripGlow(ctx, map, strips)
    paintCables(ctx, map, ceilings, rng)
    paintLampFixtures(ctx, lamps)
    return canvas
}

function paintBackWall(ctx: Ctx, width: number, height: number, seed: number) {
    ctx.fillStyle = vGradient(ctx, 0, height, [
        [0, C.wallTop],
        [1, C.wallBottom],
    ])
    ctx.fillRect(0, 0, width, height)
    for (let py = 0; py < height; py += PANEL_H) {
        for (let px = 0; px < width; px += PANEL_W) {
            const h = hash2(px / PANEL_W, py / PANEL_H, seed)
            ctx.fillStyle = rgba(h > 0.5 ? '#ffffff' : '#000000', Math.abs(h - 0.5) * 0.06)
            ctx.fillRect(px, py, PANEL_W, PANEL_H)
            ctx.fillStyle = C.wallSeam
            ctx.fillRect(px, py, PANEL_W, 1)
            ctx.fillRect(px, py, 1, PANEL_H)
            ctx.fillStyle = C.wallLine
            ctx.fillRect(px + 1, py + 1, PANEL_W - 1, 0.6)
            ctx.fillRect(px + 1, py + 1, 0.6, PANEL_H - 1)
            rivet(ctx, px + 5, py + 5, 1.1, C.wallRivet)
            rivet(ctx, px + PANEL_W - 5, py + 5, 1.1, C.wallRivet)
            rivet(ctx, px + 5, py + PANEL_H - 5, 1.1, C.wallRivet)
            rivet(ctx, px + PANEL_W - 5, py + PANEL_H - 5, 1.1, C.wallRivet)
            if (h < 0.2) vent(ctx, px + 14, py + 15, PANEL_W - 28, PANEL_H - 30)
        }
    }
}

function vent(ctx: Ctx, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = C.wallSeam
    ctx.beginPath()
    ctx.roundRect(x - 1, y - 1, w + 2, h + 2, 2)
    ctx.fill()
    for (let sy = y; sy < y + h; sy += 3) {
        ctx.fillStyle = vGradient(ctx, sy, sy + 2, [
            [0, '#2a3448'],
            [1, '#141a26'],
        ])
        ctx.fillRect(x, sy, w, 2)
    }
}

function paintPipes(ctx: Ctx, map: MapGrid, width: number, height: number, rng: Rng) {
    const count = Math.max(1, Math.round(map.rows / 14))
    for (let i = 0; i < count; i++) {
        const y = Math.floor((0.15 + rng() * 0.7) * height)
        ctx.fillStyle = vGradient(ctx, y, y + 6, [
            [0, '#3a465e'],
            [0.35, '#28324a'],
            [1, '#0c1018'],
        ])
        ctx.fillRect(0, y, width, 6)
        for (let x = Math.floor(rng() * 40); x < width; x += 96) {
            ctx.fillStyle = vGradient(ctx, y - 2, y + 8, [
                [0, '#3d4964'],
                [1, '#161c29'],
            ])
            ctx.beginPath()
            ctx.roundRect(x, y - 2, 5, 10, 1)
            ctx.fill()
        }
    }
}

function paintShadows(ctx: Ctx, map: MapGrid) {
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.75)'
    ctx.shadowBlur = 10
    ctx.shadowOffsetX = 3
    ctx.shadowOffsetY = 6
    ctx.fillStyle = '#000'
    forEachSolid(map, (col, row) =>
        ctx.fillRect(col * map.tileW, row * map.tileH, map.tileW, map.tileH),
    )
    ctx.restore()
}

function paintTiles(ctx: Ctx, map: MapGrid, strips: Run[]) {
    const stripSet = new Set<string>()
    for (const run of strips)
        for (let c = run.from; c <= run.to; c++) stripSet.add(`${c},${run.row}`)
    forEachSolid(map, (col, row) => paintTile(ctx, map, col, row, stripSet.has(`${col},${row}`)))
}

function paintTile(ctx: Ctx, map: MapGrid, col: number, row: number, strip: boolean) {
    const s = (c: number, r: number) => map.solid(c, r)
    const top = !s(col, row - 1)
    const bottom = !s(col, row + 1)
    const left = !s(col - 1, row)
    const right = !s(col + 1, row)
    const tw = map.tileW
    const th = map.tileH
    const x = col * tw
    const y = row * th
    const deep = !top && !bottom && !left && !right
    const team = map.team(col, row)
    const teamColor = team === 'red' ? C.teamRed : team === 'blue' ? C.teamBlue : null

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, tw, th, [
        top && left ? CORNER : 0,
        top && right ? CORNER : 0,
        bottom && right ? CORNER : 0,
        bottom && left ? CORNER : 0,
    ])
    ctx.clip()
    ctx.fillStyle = deep
        ? C.metalDeep
        : vGradient(ctx, y, y + th, [
              [0, top ? C.metalTop : C.metalMid],
              [1, bottom ? C.metalBottom : C.metalMid],
          ])
    ctx.fillRect(x, y, tw, th)

    if (x % PANEL_W === 0 && !left) {
        ctx.fillStyle = C.seam
        ctx.fillRect(x, y, 1, th)
    }
    if (y % 32 === 0 && !top) {
        ctx.fillStyle = C.seam
        ctx.fillRect(x, y, tw, 1)
    }
    if (top) {
        ctx.fillStyle = vGradient(ctx, y, y + BEVEL, [
            [0, teamColor ?? C.edgeLight],
            [0.35, teamColor ? shade(teamColor, -0.35) : C.edgeMid],
            [1, rgba(C.metalTop, 0)],
        ])
        ctx.fillRect(x, y, tw, BEVEL)
        for (let rx = x + 4; rx < x + tw; rx += 8) rivet(ctx, rx, y + 5, 0.9, C.rivet)
    }
    if (bottom) {
        ctx.fillStyle = vGradient(ctx, y + th - BEVEL, y + th, [
            [0, rgba(C.edgeDark, 0)],
            [1, C.edgeDark],
        ])
        ctx.fillRect(x, y + th - BEVEL, tw, BEVEL)
    }
    if (left) {
        ctx.fillStyle = rgba(C.edgeMid, 0.55)
        ctx.fillRect(x, y, 1, th)
    }
    if (right) {
        ctx.fillStyle = rgba(C.edgeDark, 0.9)
        ctx.fillRect(x + tw - 1.2, y, 1.2, th)
    }
    if (strip) {
        ctx.fillStyle = C.edgeDark
        ctx.fillRect(x, y + 6.5, tw, 3)
        ctx.fillStyle = C.cyan
        ctx.fillRect(x, y + 7.2, tw, 1.6)
        ctx.fillStyle = C.cyanHot
        ctx.fillRect(x, y + 7.6, tw, 0.6)
    }
    ctx.restore()
}

function paintStripGlow(ctx: Ctx, map: MapGrid, strips: Run[]) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const run of strips) {
        const x0 = run.from * map.tileW
        const x1 = (run.to + 1) * map.tileW
        const y = run.row * map.tileH + 8
        ctx.fillStyle = vGradient(ctx, y - 10, y + 22, [
            [0, rgba(C.cyanGlow, 0)],
            [0.3, rgba(C.cyanGlow, 0.18)],
            [0.5, rgba(C.cyanGlow, 0.05)],
            [1, rgba(C.cyanGlow, 0)],
        ])
        ctx.fillRect(x0 - 6, y - 10, x1 - x0 + 12, 32)
    }
    ctx.restore()
}

function paintLampLight(ctx: Ctx, lamps: Lamp[]) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const lamp of lamps) {
        const spread = lamp.reach * 0.75
        ctx.beginPath()
        ctx.moveTo(lamp.x - 4, lamp.y)
        ctx.lineTo(lamp.x + 4, lamp.y)
        ctx.lineTo(lamp.x + spread, lamp.y + lamp.reach)
        ctx.lineTo(lamp.x - spread, lamp.y + lamp.reach)
        ctx.closePath()
        ctx.fillStyle = radial(ctx, lamp.x, lamp.y, lamp.reach * 1.05, [
            [0, rgba(C.amberGlow, 0.42)],
            [0.35, rgba(C.amberGlow, 0.2)],
            [0.75, rgba(C.amberGlow, 0.06)],
            [1, rgba(C.amberGlow, 0)],
        ])
        ctx.fill()
        ctx.fillStyle = radial(ctx, lamp.x, lamp.y, 22, [
            [0, rgba(C.amber, 0.35)],
            [1, rgba(C.amber, 0)],
        ])
        ctx.fillRect(lamp.x - 22, lamp.y - 22, 44, 44)
    }
    ctx.restore()
}

function paintLampFixtures(ctx: Ctx, lamps: Lamp[]) {
    for (const lamp of lamps) {
        ctx.fillStyle = vGradient(ctx, lamp.y - 1, lamp.y + 3, [
            [0, '#3b4252'],
            [1, '#181c25'],
        ])
        ctx.beginPath()
        ctx.roundRect(lamp.x - 6, lamp.y - 1, 12, 3.5, 1.2)
        ctx.fill()
        ctx.save()
        ctx.shadowColor = C.amber
        ctx.shadowBlur = 8
        ctx.fillStyle = C.amberHot
        ctx.beginPath()
        ctx.roundRect(lamp.x - 4, lamp.y + 2, 8, 1.4, 0.7)
        ctx.fill()
        ctx.restore()
    }
}

function paintCables(ctx: Ctx, map: MapGrid, ceilings: Run[], rng: Rng) {
    for (const run of ceilings) {
        if (run.to - run.from < 3 || rng() > 0.4) continue
        const y = (run.row + 1) * map.tileH
        const x0 = run.from * map.tileW + 6 + rng() * 10
        const x1 = (run.to + 1) * map.tileW - 6 - rng() * 10
        const sag = 7 + rng() * 10
        cable(ctx, x0, x1, y, sag)
        if (rng() < 0.5) cable(ctx, x0 + 9, x1 - 13, y, Math.max(3, sag - 4))
    }
}

function cable(ctx: Ctx, x0: number, x1: number, y: number, sag: number) {
    const path = (dy: number) => {
        ctx.beginPath()
        ctx.moveTo(x0, y + dy)
        ctx.quadraticCurveTo((x0 + x1) / 2, y + dy + sag * 2, x1, y + dy)
    }
    path(0)
    ctx.strokeStyle = C.cable
    ctx.lineWidth = 1.8
    ctx.stroke()
    path(-0.5)
    ctx.strokeStyle = C.cableHi
    ctx.lineWidth = 0.5
    ctx.stroke()
}

function placeLamps(map: MapGrid, ceilings: Run[], rng: Rng): Lamp[] {
    const lamps: Lamp[] = []
    for (const run of ceilings) {
        if (run.to - run.from < 1 || rng() > 0.55) continue
        const x = ((run.from + run.to + 1) / 2) * map.tileW
        const y = (run.row + 1) * map.tileH + 1.5
        lamps.push({ x, y, reach: reachBelow(map, x, run.row + 1) })
    }
    return lamps
}

function reachBelow(map: MapGrid, x: number, startRow: number): number {
    const col = Math.floor(x / map.tileW)
    let row = startRow
    while (row < map.rows && !map.solid(col, row) && (row - startRow) * map.tileH < 110) row++
    return Math.max(24, (row - startRow) * map.tileH + 6)
}

function rivet(ctx: Ctx, x: number, y: number, r: number, color: string) {
    ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.3, r * 1.4, [
        [0, shade(color, 0.45)],
        [0.6, color],
        [1, shade(color, -0.6)],
    ])
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
}

function forEachSolid(map: MapGrid, fn: (col: number, row: number) => void) {
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) if (map.solid(col, row)) fn(col, row)
}

function findRuns(map: MapGrid, test: (col: number, row: number) => boolean): Run[] {
    const runs: Run[] = []
    for (let row = 0; row < map.rows; row++) {
        let start = -1
        for (let col = 0; col <= map.cols; col++) {
            const hit = col < map.cols && test(col, row)
            if (hit && start < 0) start = col
            if (!hit && start >= 0) {
                runs.push({ row, from: start, to: col - 1 })
                start = -1
            }
        }
    }
    return runs
}
