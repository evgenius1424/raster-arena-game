import { openFloors, surfaces, type Run } from '../themes/grid'
import { weather, theme } from './app'
import { now } from './clock'
import { FRAMES } from './fx'
import { pen } from './quads'
import { quality } from './quality'
import { rainPaths, sampleDrop, sampleFlake, type DropPoint, type RainPath } from './rain'
import { weatherRandom } from './random'
import type { Point, SnowStyle, SolidGrid } from '../themes/types'
import type { Face } from './combat'
import type { ContactEvent } from './rig'
import type { LightPool } from './lighting'
import type { Rng } from '../core/random'

const MAX_STREAKS = 16
const SPRAYS = 12

type FlakeKind = 'flake' | 'petal' | 'bubble'

interface Drip extends Point {
    height: number
    offset: number
    period: number
}

interface Spray extends Point {
    start: number
    size: number
}

const point: DropPoint = { x: 0, y: 0, age: 0, length: 0 }
let ready = false
let fresh = false
let street: Run[] | null = null
let grid: SolidGrid, floors: Int32Array, paths: RainPath[], drips: Drip[], sprays: Spray[]
let next = 0,
    streaks = 0,
    flakes: FlakeKind = 'flake'

export function setWeatherGrid(map: SolidGrid, seed: number) {
    weather.clear()
    ready = false
    street = null
    next = streaks = 0
    const style = theme.weather
    if (!style) return
    grid = map
    ready = true
    floors = openFloors(map)
    paths = rainPaths(grid, seed, style)
    if (style.snow) return sizeFlakes(style.snow)
    drips = edgeDrips(weatherRandom(seed ^ 0x821))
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
        for (let i = 0; i < drips.length; i++) {
            const d = drips[i],
                age = (time + d.offset) % d.period
            const distance = 0.00024 * age * age
            if (distance < d.height)
                bar(
                    d.x,
                    d.y + distance,
                    1,
                    Math.min(3, 2 * (d.height - distance)),
                    style.color,
                    0.67,
                )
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
    for (let i = 0; i < count; i++) {
        const dx = (i % 2 ? 1 : -1) * size * (2 + (7 + i) * t)
        const lift = size * (7 - i * 0.72) * 4 * t * (1 - t)
        bar(x + dx, y - 1 - lift, 1.3, 1 + size, color, alpha * (1 - t), Math.sign(dx) * (0.7 - t))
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

function edgeDrips(random: Rng) {
    const result: Drip[] = []
    const { tileW: w, tileH: h } = grid
    for (let c = 0; c < grid.cols; c++) {
        const row = floors[c]
        if (row < 0 || row === grid.rows - 1) continue
        for (const side of [-1, 1]) {
            const col = c + side
            if (grid.solid(col, row) || random() > 0.55) continue
            let end = row + 1
            while (end < grid.rows && !grid.solid(col, end)) end++
            result.push({
                x: (c + (side > 0 ? 1 : 0)) * w + side * 1.5,
                y: row * h + 3,
                height: (end - row) * h - 3,
                offset: random() * 2200,
                period: 2400 + random() * 2600,
            })
        }
    }
    return result
}
