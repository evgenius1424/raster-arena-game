import { addProps, lampPool } from '../props'
import { materialAt, paintPlatforms } from '../materials'
import { createRandom, hash2, type Rng } from '../../core/random'
import { createArt, grain, radial, rgba, shade, vGradient } from '../canvas'
import type { MapGrid, LiveMap } from '../types'
import { surfaces, paintContacts, paintLips, forEachSolid, reachBelow, type Run } from '../grid'
import { cutOpenings, insideOpening, sceneryLayer, wallOpenings, type Opening } from '../scenery'
import { C } from './palette'
import { outlineBay, paintBayFrame, paintFurnaceSky, paintMills } from './scenery'

const PANEL_W = 64
const PANEL_H = 48
const BEVEL = 3
const CORNER = 2.5

interface Lamp {
    x: number
    y: number
    reach: number
}

type Ctx = CanvasRenderingContext2D

export function bakeFoundryMap(
    map: MapGrid,
    seed: number,
    density: number,
    live?: LiveMap,
): HTMLCanvasElement {
    const width = map.cols * map.tileW
    const height = map.rows * map.tileH
    const { canvas, ctx } = createArt(width, height, density)
    const rng = createRandom(seed)

    const { ceilings, platforms } = surfaces(map)
    const lamps = placeLamps(map, ceilings, rng)
    const strips = platforms.filter(
        (run) => rng() < 0.45 && materialAt(map, 'foundry', run.from, run.row) === 'steel',
    )

    const openings = live?.scenery ? wallOpenings(map) : []
    if (openings.length) {
        sceneryLayer(ctx, map, density, live, 0.3, (c) => paintFurnaceSky(c, width, height, seed))
        sceneryLayer(ctx, map, density, live, 0.6, (c) => paintMills(c, width, height, seed))
    }
    paintBackWall(ctx, width, height, seed)
    cutOpenings(ctx, openings, outlineBay)
    for (const opening of openings) paintBayFrame(ctx, opening)
    serviceBays(ctx, map, seed, openings)
    paintPipes(ctx, map, width, height, rng)
    braces(ctx, map)
    grain(ctx, 0, 0, width, height, 0.25, density, !!live?.scenery)
    for (const lamp of lamps.filter(({ x, y }) => !insideOpening(openings, x, y, 20)))
        lampPool(
            ctx,
            map,
            density,
            live,
            lamp,
            Math.ceil(lamp.reach),
            true,
            (c) => paintLampLight(c, [lamp]),
            Math.max(22, Math.ceil(lamp.reach * 0.75)),
            22,
        )
    paintContacts(ctx, map)
    paintTiles(ctx, map, strips, seed)
    paintPlatforms(ctx, map, 'foundry')
    paintLips(ctx, map, C.edgeLight)
    grain(ctx, 0, 0, width, height, 0.12, density, !!live?.scenery)
    paintStripGlow(ctx, map, strips)
    paintLampFixtures(ctx, lamps)
    const wire = {
        width: 60,
        length: 18,
        weight: 0.8,
        cable: true,
        paint: (c: Ctx) => cable(c, 2, 58, 1, 15),
    }
    const hook = {
        width: 14,
        length: 31,
        weight: 1.1,
        paint: (c: Ctx) => {
            c.fillStyle = C.cableHi
            c.fillRect(6, 0, 2, 23)
            c.strokeStyle = '#947458'
            c.lineWidth = 2
            c.beginPath()
            c.arc(7, 25, 4, -Math.PI / 2, Math.PI)
            c.stroke()
            c.fillStyle = '#575657'
            c.fillRect(3, 14, 8, 7)
            c.fillStyle = '#9a7951'
            c.fillRect(3, 16, 8, 2)
        },
    }
    addProps(ctx, map, seed, density, live, lamps, [wire, hook, wire, hook, wire, hook])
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
            if (h < 0.12) vent(ctx, px + 14, py + 15, PANEL_W - 28, PANEL_H - 30)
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

function paintTiles(ctx: Ctx, map: MapGrid, strips: Run[], seed: number) {
    const stripSet = new Set<string>()
    for (const run of strips)
        for (let c = run.from; c <= run.to; c++) stripSet.add(`${c},${run.row}`)
    forEachSolid(map, (col, row) =>
        paintTile(ctx, map, col, row, stripSet.has(`${col},${row}`), seed),
    )
}

function paintTile(ctx: Ctx, map: MapGrid, col: number, row: number, strip: boolean, seed: number) {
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

    if (top || bottom) {
        const start = top ? y + 1 : y
        ctx.fillStyle = vGradient(ctx, start, y + th, [
            [0, top ? '#afceff40' : '#0a122000'],
            [1, bottom ? '#02061266' : '#afceff00'],
        ])
        ctx.fillRect(x, start, tw, y + th - start)
    }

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
        ctx.fillStyle = rgba(C.edgeLight, 0.48)
        ctx.fillRect(x, y + Number(top), 1, th - Number(top))
    }
    if (right) {
        ctx.fillStyle = rgba(C.edgeDark, 0.9)
        ctx.fillRect(x + tw - 1.2, y, 1.2, th)
        ctx.fillStyle = '#07091255'
        ctx.fillRect(x + tw - 2, y + Number(top), 1, th - Number(top))
    }
    if (
        top &&
        (left || right) &&
        hash2(col, row, seed ^ 0x781) < 0.45 &&
        materialAt(map, 'foundry', col, row) === 'steel'
    ) {
        const joint = left ? x + 2 : x + tw - 9
        ctx.fillStyle = '#353344'
        ctx.fillRect(joint, y + 10, 7, 4)
        ctx.fillStyle = '#97704a'
        ctx.fillRect(joint + 1, y + 10, 2, 3)
        ctx.fillRect(joint + 5, y + 10, 1, 2)
        ctx.fillStyle = '#99a4b9'
        ctx.fillRect(joint + 1, y + 1, 4, 1)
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

function cable(ctx: Ctx, x0: number, x1: number, y: number, sag: number) {
    for (const x of [x0, x1]) {
        ctx.fillStyle = C.edgeDark
        ctx.fillRect(x - 2, y, 4, 3)
        rivet(ctx, x, y + 1, 0.75, C.edgeMid)
    }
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

function serviceBays(ctx: Ctx, map: MapGrid, seed: number, openings: Opening[]) {
    const rng = createRandom(seed ^ 0x6daa)
    for (const { row, from, to } of surfaces(map).bays) {
        const x = ((from + to + 1) * map.tileW) / 2
        const y = row * map.tileH
        const door = to - from >= 2
        if (insideOpening(openings, x, y - 27, 30)) continue
        if (hash2(from, row, seed ^ 0x7ab) > (door ? 0.72 : 0.28)) continue
        const w = door ? 23 : 13
        const h = door ? 54 : 34
        ctx.fillStyle = '#0d1321'
        ctx.fillRect(x - w - 3, y - h - 3, w * 2 + 6, h + 3)
        ctx.fillStyle = vGradient(ctx, y - h, y, [
            [0, '#262f44'],
            [1, '#141b2a'],
        ])
        ctx.fillRect(x - w, y - h, w * 2, h)
        ctx.fillStyle = '#111827'
        ctx.fillRect(x, y - h, 2, h)
        if (door) {
            for (let i = -3; i <= 3; i++) {
                ctx.fillStyle = '#564733'
                ctx.fillRect(x + i * 5, y - h + 3, 3, 2)
            }
        } else vent(ctx, x - 10, y - h + 4, 20, 10)
        ctx.fillStyle = '#354156'
        ctx.fillRect(x - 5, y - 21, 3, 6)
        ctx.fillRect(x + 4, y - 21, 3, 6)
        ctx.fillStyle = 'rgba(6,9,16,0.48)'
        ctx.beginPath()
        ctx.ellipse(x + (rng() - 0.5) * w, y, 6 + rng() * 12, 2 + rng() * 2, 0, 0, Math.PI * 2)
        ctx.fill()
    }
}

function braces(ctx: Ctx, map: MapGrid) {
    const { supports, suspended } = surfaces(map)
    for (const run of supports) {
        const { from, to, row } = run
        const y = (row + 1) * map.tileH
        const x = from * map.tileW
        const w = (to - from + 1) * map.tileW
        const depth = suspended.some((r) => r.row === row && r.from === from) ? 8 : 13
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate(side === 1 ? x : x + w, y)
            ctx.scale(side, 1)
            ctx.beginPath()
            ctx.moveTo(6, 0)
            ctx.lineTo(6, depth)
            ctx.lineTo(32, 0)
            ctx.strokeStyle = '#101727'
            ctx.lineWidth = 5
            ctx.stroke()
            ctx.strokeStyle = '#303c52'
            ctx.lineWidth = 2
            ctx.stroke()
            ctx.fillStyle = '#30394e'
            ctx.fillRect(2, 0, 10, 5)
            rivet(ctx, 7, 2, 1, C.edgeDark)
            ctx.restore()
        }
    }
}
