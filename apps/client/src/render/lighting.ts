import { surfaces } from '../themes/grid'
import type { LightStyle, Point, SolidGrid } from '../themes/types'

export const MAX_REFLECTION = 0.38
export const RAYS = 48
const RELEASE_MS = 85
const RAY_STEP = 4
const WALL_SPILL = 5
const MUZZLE_BACKOFF = 16

export interface LightFace extends Point {
    nx: number
    ny: number
    length: number
    depth: number
    turn: number
    front: Point
    sum: number
    r: number
    g: number
    b: number
    color: number
    alpha: number
}

export interface LightSlot extends Point {
    power: number
    owner: number | null
    color: number
    style: LightStyle
    start: number
    last: number
    importance: number
}

export interface LightPool<Slot extends LightSlot = LightSlot> extends Point {
    grid: SolidGrid
    faces: LightFace[]
    slots: Slot[]
    cap: number
    time: number
}

export function createLights(grid: SolidGrid, capacity: number): LightPool {
    const faces: LightFace[] = []
    const { tileW: w, tileH: h } = grid
    const { floors, ceilings, walls } = surfaces(grid)
    for (const run of floors.concat(ceilings)) {
        const dy = floors.includes(run) ? -1 : 1
        const y = (run.row + (dy > 0 ? 1 : 0)) * h
        for (let col = run.from; col <= run.to; col++) {
            for (let i = 0; i < 2; i++)
                faces.push(face((col + i / 2 + 0.25) * w, y, 0, dy, w / 2, h))
        }
    }
    for (const wall of walls) faces.push(face(wall.x, wall.y + h / 2, wall.dx, 0, h, w))
    return {
        grid,
        faces,
        slots: Array.from({ length: capacity }, () => ({ power: 0, owner: null }) as LightSlot),
        cap: capacity,
        x: 0,
        y: 0,
        time: 0,
    }
}

export function beginLights(pool: LightPool, cap: number, x: number, y: number, time: number) {
    pool.cap = cap
    pool.x = x
    pool.y = y
    for (let i = 0; i < pool.slots.length; i++) {
        const s = pool.slots[i]
        if (i >= cap) s.power = 0
        if (s.power) s.power = envelope(s, time)
    }
}

export function castLight<Slot extends LightSlot>(
    pool: LightPool<Slot>,
    x: number,
    y: number,
    color: number,
    style: LightStyle,
    time: number,
    importance: number,
    owner: number | null = null,
) {
    const score = priority(pool, x, y, style.power, importance)
    let target: Slot | undefined
    let lowest = Infinity
    for (let i = 0; i < pool.cap; i++) {
        const s = pool.slots[i]
        if (owner !== null && s.power && owner === s.owner) {
            s.x = x
            s.y = y
            s.last = time
            s.power = envelope(s, time)
            return
        }
        const rank = s.power
            ? priority(pool, s.x, s.y, s.owner !== null ? s.style.power : s.power, s.importance)
            : 0
        if (rank < lowest) {
            lowest = rank
            target = s
            if (!rank && owner === null) break
        }
    }
    if (!target || score <= lowest) return
    target.x = x
    target.y = y
    target.color = color
    target.style = style
    target.start = target.last = time
    target.importance = importance
    target.owner = owner
    target.power = envelope(target, time)
    return target
}

export function illuminate(pool: LightPool, time: number) {
    const release = (Math.max(0, time - pool.time) * MAX_REFLECTION) / RELEASE_MS
    pool.time = time
    const faces = pool.faces
    for (let j = 0; j < faces.length; j++) {
        const f = faces[j]
        f.sum = f.r = f.g = f.b = 0
    }
    for (let i = 0; i < pool.cap; i++) {
        const s = pool.slots[i]
        if (!s.power) continue
        const radius = s.style.radius
        for (let j = 0; j < faces.length; j++) {
            const f = faces[j]
            const dx = s.x - f.x,
                dy = s.y - f.y
            const d2 = dx * dx + dy * dy
            if (!(d2 < radius * radius) || dx * f.nx + dy * f.ny < 0) continue
            const k = 1 - d2 / (radius * radius)
            const a = s.power * k * k
            if (a < 0.004 || !visible(pool.grid, s, f.front)) continue
            f.sum += a
            f.r += a * (s.color >> 16)
            f.g += a * ((s.color >> 8) & 255)
            f.b += a * (s.color & 255)
        }
    }
    for (let j = 0; j < faces.length; j++) {
        const f = faces[j]
        f.alpha = Math.min(MAX_REFLECTION, Math.max(f.sum, f.alpha - release))
        if (f.sum) f.color = ((f.r / f.sum) << 16) | ((f.g / f.sum) << 8) | ((f.b / f.sum) | 0)
    }
}

// Fills a fan around the source: a centre, then one point per ray where it meets a wall.
export function lightShape(
    grid: SolidGrid,
    x: number,
    y: number,
    radius: number,
    positions: Float32Array,
    uvs: Float32Array,
) {
    uvs[0] = uvs[1] = 0.5
    for (let i = 0; i < RAYS; i++) {
        const angle = (i / RAYS) * Math.PI * 2
        const cos = Math.cos(angle),
            sin = Math.sin(angle)
        let reach = 0
        while (reach < radius && !solidAt(grid, x + cos * reach, y + sin * reach)) reach += RAY_STEP
        reach = Math.min(radius, reach + WALL_SPILL)
        const at = (i + 1) * 2
        positions[at] = cos * reach
        positions[at + 1] = sin * reach
        uvs[at] = 0.5 + (cos * reach) / radius / 2
        uvs[at + 1] = 0.5 + (sin * reach) / radius / 2
    }
}

// A player pressed against a wall holds the barrel tip inside it.
export function muzzleBackoff(grid: SolidGrid, x: number, y: number, angle: number) {
    let back = 0
    while (
        back < MUZZLE_BACKOFF &&
        solidAt(grid, x - Math.cos(angle) * back, y - Math.sin(angle) * back)
    )
        back += RAY_STEP
    return back
}

export function visible(grid: SolidGrid, from: Point, to: Point) {
    const { tileW: w, tileH: h } = grid
    const { x, y } = from
    const { x: tx, y: ty } = to
    let c = Math.floor(x / w),
        r = Math.floor(y / h)
    const endC = Math.floor(tx / w),
        endR = Math.floor(ty / h)
    const sx = tx > x ? 1 : -1,
        sy = ty > y ? 1 : -1
    const dx = Math.abs(tx - x),
        dy = Math.abs(ty - y)
    let nextX = Math.abs((c + (sx > 0 ? 1 : 0)) * w - x) * dy
    let nextY = Math.abs((r + (sy > 0 ? 1 : 0)) * h - y) * dx
    while (true) {
        if (grid.solid(c, r)) return false
        if (c === endC && r === endR) return true
        if (r === endR || (c !== endC && nextX < nextY)) {
            c += sx
            nextX += w * dy
        } else {
            r += sy
            nextY += h * dx
        }
    }
}

function solidAt(grid: SolidGrid, x: number, y: number) {
    return grid.solid(Math.floor(x / grid.tileW), Math.floor(y / grid.tileH))
}

function face(
    x: number,
    y: number,
    nx: number,
    ny: number,
    length: number,
    depth: number,
): LightFace {
    return {
        x,
        y,
        nx,
        ny,
        length,
        depth: Math.min(11, depth / 2),
        turn: Math.atan2(nx, -ny),
        front: { x: x + nx * 0.1, y: y + ny * 0.1 },
        sum: 0,
        r: 0,
        g: 0,
        b: 0,
        color: 0,
        alpha: 0,
    }
}

function priority(pool: LightPool, x: number, y: number, power: number, importance: number) {
    const { grid } = pool
    const onScreen = x >= 0 && y >= 0 && x < grid.cols * grid.tileW && y < grid.rows * grid.tileH
    const dx = x - pool.x,
        dy = y - pool.y
    return (power * importance * (onScreen ? 1 : 0.1)) / (1 + (dx * dx + dy * dy) / 90000)
}

function envelope(s: LightSlot, time: number) {
    const { attack, decay, power } = s.style
    const age = time - s.start
    if (attack && age < attack) return power * (0.6 + (0.4 * age) / attack)
    const t = Math.max(0, 1 - (time - s.last - (s.owner === null ? attack : 0)) / decay)
    return power * (s.importance === 3 ? 0.17 * t + 0.83 * t ** 5 : t * t)
}
