import {
    addLight,
    alpha,
    blobMask,
    createRng,
    ditherStep,
    E,
    fbm,
    hash2,
    has,
    mix,
    N,
    neighborMask,
    PixelBuffer,
    S,
    W,
    type Rgba,
    type Rng,
} from '@game/sprites'
import type { MapGrid } from '../types'
import { P } from './palette'

const PANEL_W = 64
const PANEL_H = 48
const SHADOW_DX = 3
const SHADOW_DY = 5
const LIGHT_LEVELS = 9
const OCCLUSION_STEP = 3

interface Light {
    x: number
    y: number
    radius: number
    color: Rgba
    strength: number
    downward: boolean
}

interface Run {
    row: number
    from: number
    to: number
}

export function bakeFoundryMap(map: MapGrid, seed: number): PixelBuffer {
    const width = map.cols * map.tileW
    const height = map.rows * map.tileH
    const buf = new PixelBuffer(width, height)
    const rng = createRng(seed)
    const solidPx = (x: number, y: number) =>
        map.solid(Math.floor(x / map.tileW), Math.floor(y / map.tileH))

    const ceilings = findRuns(map, (c, r) => map.solid(c, r) && !map.solid(c, r + 1))
    const platforms = findRuns(
        map,
        (c, r) => map.solid(c, r) && !map.solid(c, r - 1) && !map.solid(c, r + 1),
    )
    const lamps = placeLamps(map, ceilings, rng)
    const strips = platforms.filter(() => rng() < 0.45)
    const lights = [...lamps, ...strips.flatMap((run) => stripLights(map, run))]

    paintBackWall(buf, seed)
    paintPipes(buf, map, rng)
    paintShadows(buf, solidPx)
    paintTiles(buf, map, seed, strips)
    paintCables(buf, map, ceilings, rng)
    applyLights(buf, lights, solidPx)
    paintLampFixtures(buf, lamps)
    return buf
}

function paintBackWall(buf: PixelBuffer, seed: number) {
    buf.forEach((x, y) => {
        const px = x % PANEL_W
        const py = y % PANEL_H
        const panelSeed = hash2(Math.floor(x / PANEL_W), Math.floor(y / PANEL_H), seed)
        if (px === 0 || py === 0) return P.wallSeam
        if (px === 1 || py === 1) return P.wallLine
        if ((px === 4 || px === PANEL_W - 4) && (py === 4 || py === PANEL_H - 4)) return P.wallRivet
        if (panelSeed < 0.18 && px >= 12 && px <= PANEL_W - 12 && py >= 14 && py <= PANEL_H - 14) {
            if ((py - 14) % 3 === 0) return P.wallSeam
            if ((py - 14) % 3 === 1) return P.wall[2]
        }
        const n = fbm(x / 38, y / 30, seed + 7, 3) * 0.75 + panelSeed * 0.25
        return P.wall[ditherStep(n * 0.85, P.wall.length - 1, x, y)]
    })
}

function paintPipes(buf: PixelBuffer, map: MapGrid, rng: Rng) {
    const count = Math.max(1, Math.round(map.rows / 14))
    for (let i = 0; i < count; i++) {
        const y0 = Math.floor((0.15 + rng() * 0.7) * buf.height)
        const shades = [P.wall[3]!, P.wallRivet, P.wall[2]!, P.wall[1]!, P.wallSeam]
        shades.forEach((c, k) => buf.hline(0, buf.width - 1, y0 + k, c))
        for (let x = Math.floor(rng() * 40); x < buf.width; x += 96) {
            buf.rect(x, y0 - 2, 4, 9, P.wall[1]!)
            buf.vline(x, y0 - 2, y0 + 6, P.wallRivet)
        }
    }
}

function paintShadows(buf: PixelBuffer, solidPx: (x: number, y: number) => boolean) {
    buf.forEach((x, y, c) => {
        if (solidPx(x, y)) return
        const deep = solidPx(x - SHADOW_DX, y - SHADOW_DY)
        const soft = !deep && solidPx(x - SHADOW_DX - 1, y - SHADOW_DY - 2)
        if (deep) return mix(c, P.shadow, 0.6)
        if (soft && ((x + y) & 1) === 0) return mix(c, P.shadow, 0.35)
        return c
    })
}

function paintTiles(buf: PixelBuffer, map: MapGrid, seed: number, strips: Run[]) {
    const stripSet = new Set<string>()
    for (const run of strips)
        for (let c = run.from; c <= run.to; c++) stripSet.add(`${c},${run.row}`)
    for (let row = 0; row < map.rows; row++) {
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const mask = blobMask(neighborMask(map.solid, col, row))
            const deep = mask === 255
            const team = map.team(col, row)
            const strip = stripSet.has(`${col},${row}`)
            paintTile(buf, map, col, row, mask, deep, team, strip, seed)
        }
    }
}

function paintTile(
    buf: PixelBuffer,
    map: MapGrid,
    col: number,
    row: number,
    mask: number,
    deep: boolean,
    team: string | null,
    strip: boolean,
    seed: number,
) {
    const tw = map.tileW
    const th = map.tileH
    const top = !has(mask, N)
    const bottom = !has(mask, S)
    const left = !has(mask, W)
    const right = !has(mask, E)
    const teamColor = team === 'red' ? P.teamRed : team === 'blue' ? P.teamBlue : null
    for (let py = 0; py < th; py++) {
        for (let px = 0; px < tw; px++) {
            const gx = col * tw + px
            const gy = row * th + py
            const lastX = px === tw - 1
            const lastY = py === th - 1
            if ((top && left && px === 0 && py === 0) || (top && right && lastX && py === 0))
                continue
            if ((bottom && left && px === 0 && lastY) || (bottom && right && lastX && lastY))
                continue
            buf.set(
                gx,
                gy,
                tilePixel(
                    gx,
                    gy,
                    px,
                    py,
                    tw,
                    th,
                    { top, bottom, left, right, deep, teamColor, strip },
                    seed,
                ),
            )
        }
    }
}

interface TileEdges {
    top: boolean
    bottom: boolean
    left: boolean
    right: boolean
    deep: boolean
    teamColor: Rgba | null
    strip: boolean
}

function tilePixel(
    gx: number,
    gy: number,
    px: number,
    py: number,
    tw: number,
    th: number,
    e: TileEdges,
    seed: number,
): Rgba {
    const lastX = px === tw - 1
    const lastY = py === th - 1
    if (e.top && py === 0) return e.teamColor ?? P.edgeLight
    if (e.top && py === 1) return e.teamColor ? mix(e.teamColor, P.ink, 0.45) : P.edgeMid
    if (e.bottom && lastY) return P.ink
    if (e.bottom && py === th - 2) return P.edgeDark
    if (e.left && px === 0) return P.edgeSide
    if (e.right && lastX) return P.edgeDark
    if (e.strip && py === 4) return px % 4 === 3 ? P.cyanGlow : P.cyan
    if (e.strip && (py === 3 || py === 5)) return P.ink
    if (e.top && py === 3 && gx % 8 === 4) return P.rivet
    if (e.top && py === 4 && gx % 8 === 4) return P.ink
    if (gx % PANEL_W === 0 || gy % 32 === 0) return P.seam
    const n = fbm(gx / 16, gy / 10, seed + 31, 3)
    if (e.deep) return P.metal[ditherStep(n * 0.7, 2, gx, gy)]!
    const shade = n * 0.8 + (e.top ? 0.25 - py / 64 : 0)
    return P.metal[ditherStep(shade, P.metal.length, gx, gy)]!
}

function paintCables(buf: PixelBuffer, map: MapGrid, ceilings: Run[], rng: Rng) {
    for (const run of ceilings) {
        if (run.to - run.from < 3 || rng() > 0.4) continue
        const y = (run.row + 1) * map.tileH
        const x0 = run.from * map.tileW + 6 + Math.floor(rng() * 10)
        const x1 = (run.to + 1) * map.tileW - 6 - Math.floor(rng() * 10)
        const sag = 6 + Math.floor(rng() * 10)
        drawSag(buf, x0, x1, y, sag, P.cable, P.cableHi)
        if (rng() < 0.5) drawSag(buf, x0 + 9, x1 - 13, y, Math.max(3, sag - 4), P.cable, P.cableHi)
    }
}

function drawSag(
    buf: PixelBuffer,
    x0: number,
    x1: number,
    y: number,
    sag: number,
    color: Rgba,
    hi: Rgba,
) {
    let prev = y
    for (let x = x0; x <= x1; x++) {
        const t = (x - x0) / Math.max(1, x1 - x0)
        const cy = Math.round(y + 4 * sag * t * (1 - t))
        buf.vline(x, Math.min(prev, cy), Math.max(prev, cy), color)
        if (alpha(buf.get(x, cy - 1)) > 0 && cy - 1 > y) buf.set(x, cy - 1, hi)
        prev = cy
    }
}

function placeLamps(map: MapGrid, ceilings: Run[], rng: Rng): Light[] {
    const lamps: Light[] = []
    for (const run of ceilings) {
        if (run.to - run.from < 1 || rng() > 0.55) continue
        lamps.push({
            x: Math.round(((run.from + run.to + 1) / 2) * map.tileW),
            y: (run.row + 1) * map.tileH + 2,
            radius: 70 + Math.floor(rng() * 30),
            color: P.amberGlow,
            strength: 0.5,
            downward: true,
        })
    }
    return lamps
}

function stripLights(map: MapGrid, run: Run): Light[] {
    const lights: Light[] = []
    for (let c = run.from; c <= run.to; c++) {
        lights.push({
            x: c * map.tileW + map.tileW / 2,
            y: run.row * map.tileH + 4,
            radius: 28,
            color: P.cyanGlow,
            strength: 0.4,
            downward: false,
        })
    }
    return lights
}

function applyLights(
    buf: PixelBuffer,
    lights: Light[],
    solidPx: (x: number, y: number) => boolean,
) {
    for (const light of lights) {
        const r = light.radius
        const x0 = Math.max(0, Math.floor(light.x - r))
        const x1 = Math.min(buf.width - 1, Math.ceil(light.x + r))
        const y0 = Math.max(0, Math.floor(light.downward ? light.y : light.y - r))
        const y1 = Math.min(buf.height - 1, Math.ceil(light.y + r))
        for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
                const intensity = lightAt(light, x, y)
                if (intensity <= 0) continue
                const onTile = solidPx(x, y)
                if (!onTile && occluded(light, x, y, solidPx)) continue
                const level = ditherStep(intensity * (onTile ? 0.35 : 1), LIGHT_LEVELS, x, y)
                if (level === 0) continue
                buf.set(
                    x,
                    y,
                    addLight(
                        buf.get(x, y),
                        light.color,
                        (level / (LIGHT_LEVELS - 1)) * light.strength,
                    ),
                )
            }
        }
    }
}

function lightAt(light: Light, x: number, y: number): number {
    const dx = x - light.x
    const dy = y - light.y
    const d = Math.sqrt(dx * dx + dy * dy) / light.radius
    if (d >= 1) return 0
    const falloff = (1 - d) * (1 - d)
    if (!light.downward) return falloff
    const cone = Math.max(0, Math.min(1, (dy + 6) / (Math.abs(dx) * 0.9 + 6)))
    return falloff * cone
}

function occluded(
    light: Light,
    x: number,
    y: number,
    solidPx: (x: number, y: number) => boolean,
): boolean {
    const dx = x - light.x
    const dy = y - light.y
    const steps = Math.floor(Math.hypot(dx, dy) / OCCLUSION_STEP)
    for (let i = 1; i < steps; i++) {
        const t = i / steps
        if (solidPx(light.x + dx * t, light.y + 1 + (dy - 1) * t)) return true
    }
    return false
}

function paintLampFixtures(buf: PixelBuffer, lamps: Light[]) {
    for (const lamp of lamps) {
        const x = Math.round(lamp.x)
        const y = Math.round(lamp.y) - 2
        buf.rect(x - 4, y, 8, 2, P.housing)
        buf.hline(x - 3, x + 2, y + 2, P.amber)
        buf.hline(x - 2, x + 1, y + 2, P.amberHot)
    }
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
