import { openFloors, surfaces, type Run } from '../themes/grid'
import { weather, theme } from './app'
import { now } from './clock'
import { FX, FRAMES } from './fx'
import { inFight, type Items } from './inFight'
import { pen, Quads } from './quads'
import { quality } from './quality'
import { rainPaths, sampleDrop, sampleFlake, type DropPoint, type RainPath } from './rain'
import { weatherRandom } from './random'
import { FALL, SAG, type Drip } from '../themes/noir/drips'
import type { LiveMap, Point, SnowStyle, SolidGrid } from '../themes/types'
import type { PlaceInScene } from './scenery'
import type { Face } from './combat'
import type { ContactEvent } from './rig'
import type { LightPool } from './lighting'
import type { Rng } from '../core/random'

const MAX_STREAKS = 16
const SPRAYS = 12

const calm = matchMedia('(prefers-reduced-motion: reduce)')

type FlakeKind = 'flake' | 'petal' | 'bubble'

interface Spray extends Point {
    start: number
    size: number
}

interface Pane extends Point {
    light: number
}

const splash = { x: 0.5, y: 0.5, t: 0.5, size: 0.5, alpha: 0.5 }
const clock = { time: 0.5 }
const focus = { x: 0.5, y: 0.5 }
const point: DropPoint = { x: 0, y: 0, age: 0, length: 0 }
let ready = false
let fresh = false
let street: Run[] | null = null
let grid: SolidGrid, floors: Int32Array, paths: RainPath[], drips: Drip[], sprays: Spray[]
let next = 0,
    streaks = 0,
    flakes: FlakeKind = 'flake'
let items: Items, layer: Quads, choose: Rng
let windows: Pane[] = []
let nextWindow = 0,
    changing = -1,
    previousLight = 0,
    started = 0

export function setWeatherGrid(
    map: SolidGrid,
    seed: number,
    live: LiveMap,
    sprites: Items,
    place: PlaceInScene,
) {
    weather.clear()
    ready = false
    street = null
    windows = []
    layer = weather
    items = sprites
    drips = live.drips ?? []
    next = streaks = 0
    const style = theme.weather
    if (!style) return
    grid = map
    ready = true
    floors = openFloors(map)
    paths = rainPaths(grid, seed, style)
    if (style.snow) return sizeFlakes(style.snow)
    choose = weatherRandom(seed ^ 0x822)
    const panes = (live.windows ?? []).slice()
    while (panes.length && windows.length < 10) {
        const pane = panes.splice(Math.floor(choose() * panes.length), 1)[0]!
        windows.push({ ...pane, light: choose() < 0.35 ? 0.5 : 0 })
    }
    changing = -1
    nextWindow = now() + 20000 + choose() * 20000
    if (live.scenery) {
        layer = new Quads(windows.length)
        layer.setSource(FX.white.source)
        place(layer, 0.6)
    }
    street = surfaces(grid).floors.filter((run) => run.row === grid.rows - 1)
    sprays = Array.from({ length: SPRAYS }, () => ({ start: -Infinity, x: 0, y: 0, size: 0 }))
}

export function reflectPlayer(x: number, feet: number, color: number) {
    if (!street) return
    begin()
    streak(x, feet, color, 0.55, now())
}

export function waterSpray(face: Face, event: ContactEvent) {
    if (!street || (floors[face.col] !== face.row && face.row !== grid.rows - 1)) return false
    if (quality.fx.rain) {
        const s = sprays[next]
        next = (next + 1) % SPRAYS
        s.start = now()
        s.x = face.x
        s.y = face.y
        s.size = event === 'landing' ? 1 : event === 'stop' ? 0.75 : 0.45
    }
    return true
}

export function drawWeather(lights: LightPool | undefined) {
    const time = now(),
        style = theme.weather
    if (!ready || !style) return
    if (style.snow) return drawSnow(style.snow, style.splashMs, time)
    if (!street) return
    begin()
    const moving = quality.fx.rain && quality.profile !== 'low' && !calm.matches
    clock.time = time
    drawWindows(moving)
    for (let i = 0; i < drips.length; i++) drawDrip(drips[i], moving)
    for (let i = 0; lights && i < lights.cap && streaks < MAX_STREAKS; i++) {
        const s = lights.slots[i]
        if (s.power > 0.08) streak(s.x, s.y, s.color, Math.min(0.78, s.power * 2.7), time)
    }
    for (let i = 0; i < street.length; i++) {
        const run = street[i],
            phase = time * 0.001 + i * 19
        const x =
            (run.from + 0.5 + (run.to - run.from) * (0.5 + 0.45 * Math.sin(phase * 0.4))) *
            grid.tileW
        const y = run.row * grid.tileH + 8
        bar(x, y, 10 + 4 * Math.sin(phase * 3), 1, style.color, 0.19)
        bar(x + 3, y + 3, 6 + 3 * Math.cos(phase * 3), 1, style.color, 0.12)
    }
    if (quality.fx.rain) {
        for (let i = 0; i < paths.length; i++) {
            const p = paths[i]
            sampleDrop(p, time, point)
            if (point.age < 0) {
                const half = point.length * 0.5
                bar(
                    point.x - p.slant * half,
                    point.y - half,
                    0.82,
                    point.length,
                    p.color,
                    p.alpha,
                    p.angle,
                )
            } else if (point.age < style.splashMs) {
                spray(point.x, p.end, point.age / style.splashMs, 0.34, 2, style.splashColor, 0.4)
            }
        }
        for (let i = 0; i < SPRAYS; i++) {
            const s = sprays[i],
                age = (time - s.start) / 210
            if (age < 1 && age >= 0) spray(s.x, s.y, age, s.size, 6, style.splashColor)
        }
    }
    weather.upload()
    streaks = 0
    fresh = false
}

function sizeFlakes({ petals, bubbles }: SnowStyle) {
    flakes = petals ? 'petal' : bubbles ? 'bubble' : 'flake'
    for (const path of paths)
        path.size = flakes === 'flake' ? 1.5 + path.alpha * 5 : 3 + path.alpha * 8
}

function drawSnow(snow: SnowStyle, meltMs: number, time: number) {
    weather.clear()
    if (!quality.fx.rain) return
    for (let i = 0; i < paths.length; i++) {
        const path = paths[i]
        sampleFlake(path, time, snow.sway, point)
        if (snow.bubbles) point.y = path.start + path.end - point.y
        const melt = Math.max(0, point.age) / meltMs
        if (melt >= 1) continue
        pen.x = point.x
        pen.y = point.y - path.size * 0.3
        pen.width = pen.height = path.size
        pen.anchorX = pen.anchorY = 0.5
        pen.rotation = 0
        pen.alpha = (0.3 + path.alpha * 1.7) * (1 - melt)
        if (snow.petals) flutter(path)
        weather.quad(FRAMES[flakes], path.color, false)
    }
    weather.upload()
}

function flutter({ offset, end }: RainPath) {
    const height = end - point.y
    const phase = height * 0.05 + offset
    const settle = Math.min(1, height / 12)
    pen.rotation = Math.sin(phase * 0.6) * 1.1 * settle
    pen.height *= 1 - settle * (0.4 + 0.4 * Math.sin(phase))
}

// Player reflections arrive before the weather of the same frame.
function begin() {
    if (!fresh) weather.clear()
    fresh = true
}

function bar(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
    alpha: number,
    rotation = 0,
) {
    pen.x = x
    pen.y = y
    pen.width = width
    pen.height = height
    pen.anchorX = pen.anchorY = 0.5
    pen.rotation = rotation
    pen.alpha = alpha
    weather.quad(FRAMES.white, color, false)
}

function spray(
    x: number,
    y: number,
    t: number,
    size: number,
    count: number,
    color: number,
    alpha = 0.9,
) {
    splash.x = x
    splash.y = y
    splash.t = t
    splash.size = size
    splash.alpha = alpha
    drawSpray(count, color)
}

function drawSpray(count: number, color: number) {
    const { x, y, t, size, alpha } = splash
    for (let i = 0; i < count; i++) {
        const dx = (i % 2 ? 1 : -1) * size * (2 + (7 + i) * t)
        const lift = size * (7 - i * 0.72) * 4 * t * (1 - t)
        pen.x = x + dx
        pen.y = y - 1 - lift
        pen.width = 1.3
        pen.height = 1 + size
        pen.anchorX = pen.anchorY = 0.5
        pen.alpha = alpha * (1 - t)
        pen.rotation = Math.sign(dx) * (0.7 - t)
        weather.quad(FRAMES.white, color, false)
    }
}

function streak(x: number, y: number, color: number, strength: number, time: number) {
    if (streaks >= MAX_STREAKS) return
    const { tileW: w, tileH: h } = grid
    const col = Math.floor(x / w)
    if (col < 0 || col >= grid.cols) return
    let row = Math.max(0, Math.ceil((y - 1) / h))
    while (row < grid.rows && row * h - y < 56 && !grid.solid(col, row)) row++
    if (
        row >= grid.rows ||
        row * h - y >= 56 ||
        (row !== floors[col] && row !== grid.rows - 1) ||
        grid.solid(col, row - 1)
    )
        return
    const power = strength * (1 - Math.max(0, row * h - y) / 56)
    const phase = time * 0.005 + col * 13
    for (let j = 0; j < 6; j++) {
        const mid = x + Math.sin(phase + j * 4) * (1 + j * 0.48)
        const half = 5 - j * 0.6 + Math.cos(phase * 1.7 + j * 7)
        const a = Math.max(col * w, mid - half),
            b = Math.min((col + 1) * w, mid + half)
        if (b > a)
            bar((a + b) * 0.5, row * h + 4 + j * 2, b - a, 1.75, color, power * (1 - j * 0.14))
    }
    streaks++
}

function drawDrip(d: Drip, moving: boolean) {
    // Zero is release. Leave the lip empty until the falling bead lands.
    const age = (clock.time + d.offset) % d.period
    const landed = age - d.flight
    const fall = FALL * age * age
    focus.x = d.x
    focus.y = landed < 0 ? d.y + SAG + fall : d.y
    const strength = moving && inFight(focus, items) ? 0.5 : 1
    pen.anchorX = pen.anchorY = 0.5
    pen.rotation = 0
    pen.x = d.x
    if (moving) {
        const fill = Math.max(0, landed / (d.period - d.flight))
        const stretch = fill ** 5
        pen.y = focus.y + SAG * stretch
        pen.width = landed < 0 ? 1.65 : 0.7 + 1.5 * fill - 0.55 * stretch
        pen.height = landed < 0 ? 3 : 1 + 2 * fill
        pen.alpha = strength * (landed < 0 ? 0.9 : 0.9 * Math.min(1, fill * 3))
        weather.quad(FRAMES.white, 0xeff8ff, false)
        if (stretch > 0.05) {
            pen.y = d.y + SAG * stretch * 0.5 - 1
            pen.width = 0.9
            pen.height = SAG * stretch + 1
            pen.alpha = strength * 0.58 * (1 - stretch)
            weather.quad(FRAMES.white, 0xd7efff, false)
        }
    }
    if (!d.strokes.length && (!moving || landed < 0 || landed >= 210)) return
    focus.y = d.end
    const quiet = moving && landed >= 0 && landed < 1250 && inFight(focus, items) ? 0.5 : 1
    if (moving && landed >= 0 && landed < 210) {
        splash.x = d.x
        splash.y = d.end
        splash.t = landed / 210
        splash.size = 0.72
        splash.alpha = 0.95 * quiet
        drawSpray(4, 0xc2e3ff)
    }
    const t = moving && landed > 0 ? Math.min(1, landed / 1250) : 0
    const spread = 2.75 * quiet * (1 - t) ** 2
    pen.rotation = 0
    for (let j = 0; j < d.strokes.length; j++) {
        const line = d.strokes[j]
        pen.y = line.y
        pen.height = line.height
        pen.alpha = line.alpha
        const depth = line.y - d.end
        const gap = spread * Math.max(0, Math.min(1, t * 18 - depth * 0.065))
        if (!gap) {
            pen.x = line.x
            pen.width = line.width
            weather.quad(FRAMES.white, line.color, false)
            continue
        }
        const left = line.x - line.width / 2,
            right = line.x + line.width / 2
        const split = Math.max(left, Math.min(right, d.x + (depth % 3) - 1.5))
        if (split > left) {
            pen.x = (left + split) / 2 - gap
            pen.width = split - left
            weather.quad(FRAMES.white, line.color, false)
        }
        if (split < right) {
            pen.x = (split + right) / 2 + gap
            pen.width = right - split
            weather.quad(FRAMES.white, line.color, false)
        }
    }
}

function drawWindows(moving: boolean) {
    if (layer !== weather) layer.clear()
    if (!moving || !windows.length) return
    const time = clock.time
    if (time >= nextWindow) {
        changing = Math.floor(choose() * windows.length)
        const pane = windows[changing]
        previousLight = pane.light
        const quiet = inFight(pane, items, layer === weather ? undefined : layer.position)
        pane.light +=
            (previousLight >= 0.5 || (previousLight > 0 && choose() < 0.5) ? -1 : 1) *
            (quiet ? 0.25 : 0.5)
        pane.light = Math.min(0.5, Math.max(0, pane.light))
        nextWindow = time + 20000 + choose() * 20000
        started = time
    }
    const t = Math.min(1, (time - started) / 2600)
    const fade = t * t * (3 - 2 * t)
    pen.anchorX = pen.anchorY = pen.rotation = 0
    pen.width = 3.4
    pen.height = 5.2
    for (let i = 0; i < windows.length; i++) {
        const pane = windows[i]
        if (!pane.light && i !== changing) continue
        pen.x = pane.x
        pen.y = pane.y
        pen.alpha =
            i === changing ? previousLight + (pane.light - previousLight) * fade : pane.light
        layer.quad(FRAMES.white, 0xffdb95, false)
    }
    if (layer !== weather) layer.upload()
}
