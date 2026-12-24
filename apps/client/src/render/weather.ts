import { Sprite, Texture } from 'pixi.js'
import { openFloors, surfaces, type Run } from '../themes/grid'
import { weather, theme } from './app'
import { now } from './clock'
import { quality } from './quality'
import { rainPaths, sampleDrop, sampleFlake, type DropPoint, type RainPath } from './rain'
import { canvasTexture } from './textures'
import { weatherRandom } from './random'
import type { Point, SnowStyle, SolidGrid } from '../themes/types'
import type { Face } from './combat'
import type { ContactEvent } from './rig'
import type { LightPool } from './lighting'
import type { Rng } from '../core/random'

const MAX_STREAKS = 16
const SPRAYS = 12
const FLAKE_TEXTURE = 16
const FLAKES = {
    flake: 'M1 8A7 7 0 1 0 15 8A7 7 0 1 0 1 8Z',
    petal: 'M1 8Q4 2 12 3.4L15 6L13.4 8L15 10L12 12.6Q4 14 1 8Z',
    bubble: 'M1 8A7 7 0 1 0 15 8A7 7 0 1 0 1 8ZM2.6 8A5.400 5.400 0 1 1 13.400 8A5.400 5.400 0 1 1 2.600 8ZM4.400 6A1.600 1.600 0 1 0 7.600 6A1.600 1.600 0 1 0 4.400 6Z',
}

type FlakeKind = keyof typeof FLAKES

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
const flakeTextures: Partial<Record<FlakeKind, Texture>> = {}
let ready = false
let street: Run[] | null = null
let grid: SolidGrid, floors: Int32Array, paths: RainPath[], drips: Drip[], sprays: Spray[]
let used = 0,
    next = 0,
    streaks = 0

export function setWeatherGrid(map: SolidGrid, seed: number) {
    for (const sprite of weather.removeChildren()) sprite.destroy()
    weather.visible = true
    ready = false
    street = null
    used = next = streaks = 0
    const style = theme.weather
    if (!style) return
    grid = map
    ready = true
    floors = openFloors(map)
    paths = rainPaths(grid, seed, style)
    if (style.snow) return addFlakes(flakeKind(style.snow))
    drips = edgeDrips(weatherRandom(seed ^ 0x821))
    street = surfaces(grid).floors.filter((run) => run.row === grid.rows - 1)
    sprays = Array.from({ length: SPRAYS }, () => ({ start: -Infinity, x: 0, y: 0, size: 0 }))
    const capacity =
        paths.length * 2 + drips.length + SPRAYS * 6 + MAX_STREAKS * 6 + street.length * 2
    for (let i = 0; i < capacity; i++) {
        const sprite = new Sprite(Texture.WHITE)
        sprite.anchor.set(0.5)
        sprite.visible = false
        weather.addChild(sprite)
    }
}

export function reflectPlayer(x: number, feet: number, color: number) {
    if (street) streak(x, feet, color, 0.55, now())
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
    for (let i = used; i < weather.children.length && weather.children[i].visible; i++)
        weather.children[i].visible = false
    used = streaks = 0
}

function addFlakes(kind: FlakeKind) {
    const texture = (flakeTextures[kind] ??= drawFlake(FLAKES[kind]))
    for (const path of paths) {
        const sprite = new Sprite(texture)
        sprite.anchor.set(0.5)
        sprite.tint = path.color
        path.size = kind === 'flake' ? 1.5 + path.alpha * 5 : 3 + path.alpha * 8
        weather.addChild(sprite)
    }
}

function flakeKind({ petals, bubbles }: SnowStyle) {
    return petals ? 'petal' : bubbles ? 'bubble' : 'flake'
}

function drawSnow(snow: SnowStyle, meltMs: number, time: number) {
    weather.visible = quality.fx.rain
    if (!weather.visible) return
    for (let i = 0; i < paths.length; i++) {
        const path = paths[i]
        sampleFlake(path, time, snow.sway, point)
        if (snow.bubbles) point.y = path.start + path.end - point.y
        const melt = Math.max(0, point.age) / meltMs
        const sprite = weather.children[i] as Sprite
        sprite.position.set(point.x, point.y - path.size * 0.3)
        sprite.scale.set(path.size / FLAKE_TEXTURE)
        if (snow.petals) flutter(sprite, path, point)
        sprite.alpha = melt < 1 ? (0.3 + path.alpha * 1.7) * (1 - melt) : 0
    }
}

function flutter(sprite: Sprite, { offset, end }: RainPath, { y }: Point) {
    const height = end - y
    const phase = height * 0.05 + offset
    const settle = Math.min(1, height / 12)
    sprite.rotation = Math.sin(phase * 0.6) * 1.1 * settle
    sprite.scale.y *= 1 - settle * (0.4 + 0.4 * Math.sin(phase))
}

function drawFlake(path: string) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = FLAKE_TEXTURE
    const c = canvas.getContext('2d')!
    c.fillStyle = 'white'
    c.fill(new Path2D(path))
    return canvasTexture(canvas)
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
    const s = weather.children[used++]
    s.visible = true
    s.position.set(x, y)
    s.scale.set(width / Texture.WHITE.width, height / Texture.WHITE.height)
    s.rotation = rotation
    s.tint = color
    s.alpha = alpha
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
