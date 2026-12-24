import { hypot } from '../core/math'
import type { Point, SolidTiles } from '../themes/types'

export interface Pendulum extends Point {
    length: number
    weight: number
    angle: number
    speed: number
}

const LIMIT = (35 * Math.PI) / 180

export function push(
    p: Pendulum,
    grid: SolidTiles,
    x: number,
    y: number,
    radius: number,
    strength: number,
) {
    const dx = p.x - x,
        dy = p.y + p.length * 0.75 - y
    const distance = hypot(dx, dy)
    if (distance >= radius || blocked(grid, x, y, dx, dy)) return
    p.speed += ((dx < 0 ? 1 : -1) * strength * (1 - distance / radius)) / p.weight
    // Bound the entire oscillation, including the next peak.
    const max = Math.sqrt(Math.max(0, LIMIT * LIMIT - p.angle * p.angle))
    p.speed = Math.max(-max, Math.min(max, p.speed))
}

export function swing(p: Pendulum, dt: number) {
    const phase = (dt * 11) / Math.sqrt(p.weight)
    const c = Math.cos(phase),
        s = Math.sin(phase),
        decay = Math.exp(-4.4 * dt)
    const angle = p.angle
    p.angle = (angle * c + p.speed * s) * decay
    p.speed = (p.speed * c - angle * s) * decay
    if (Math.abs(p.angle) + Math.abs(p.speed) < 0.0015) p.angle = p.speed = 0
}

export function blocked(grid: SolidTiles, x: number, y: number, dx: number, dy: number) {
    const vx = dx / grid.tileW,
        vy = dy / grid.tileH
    x /= grid.tileW
    y /= grid.tileH
    let col = Math.floor(x),
        row = Math.floor(y)
    const sx = Math.sign(vx),
        sy = Math.sign(vy)
    let tx = vx ? (col + (sx > 0 ? 1 : 0) - x) / vx : Infinity
    let ty = vy ? (row + (sy > 0 ? 1 : 0) - y) / vy : Infinity
    while (Math.min(tx, ty) < 1) {
        if (tx < ty) {
            col += sx
            tx += 1 / Math.abs(vx)
        } else {
            row += sy
            ty += 1 / Math.abs(vy)
        }
        if (grid.solid(col, row)) return true
    }
    return false
}
