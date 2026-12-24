import type { Sprite } from 'pixi.js'
import { materialAt } from '../themes/materials'
import type { Point, SolidGrid } from '../themes/types'

export interface Face extends Point {
    nx: number
    ny: number
    col: number
    row: number
    material: string
}

export interface MarkSlot extends Point {
    active: boolean
    width: number
    height: number
    time: number
    sprite?: Sprite
}

export interface Marks {
    next: number
    slots: MarkSlot[]
}

export function hitFace(
    grid: SolidGrid | null,
    theme: string,
    x: number,
    y: number,
    dx = 0,
    dy = 0,
    reach = 5,
) {
    if (!grid) return null
    const { tileW: w, tileH: h } = grid
    let best = reach + 0.001,
        found = false
    const speed = Math.hypot(dx, dy) || 1
    for (
        let r = Math.max(0, Math.floor((y - reach) / h));
        r <= Math.min(grid.rows - 1, Math.floor((y + reach) / h));
        r++
    ) {
        for (
            let c = Math.max(0, Math.floor((x - reach) / w));
            c <= Math.min(grid.cols - 1, Math.floor((x + reach) / w));
            c++
        ) {
            if (!grid.solid(c, r)) continue
            for (let i = 0; i < 4; i++) {
                const nx = xs[i],
                    ny = ys[i]
                if (grid.solid(c + nx, r + ny)) continue
                const px = nx
                    ? (c + (nx > 0 ? 1 : 0)) * w
                    : Math.max(c * w, Math.min(x, (c + 1) * w))
                const py = ny
                    ? (r + (ny > 0 ? 1 : 0)) * h
                    : Math.max(r * h, Math.min(y, (r + 1) * h))
                const score = Math.hypot(x - px, y - py) + (0.001 * (nx * dx + ny * dy)) / speed
                if (score >= best) continue
                best = score
                found = true
                face.x = px
                face.y = py
                face.nx = nx
                face.ny = ny
                face.col = c
                face.row = r
                face.material = materialAt(grid, theme, c, r)
            }
        }
    }
    return found ? face : null
}

export function ringDiameter(radius: number) {
    return (radius * 2) / 0.82
}

export function createMarks(): Marks {
    const slot = { active: false, x: 0, y: 0, width: 0, height: 0, time: 0 }
    return { next: 0, slots: Array.from({ length: 64 }, () => ({ ...slot })) }
}

export function clearMarks(pool: Marks) {
    pool.next = 0
    for (const slot of pool.slots) slot.active = false
}

export function mark(pool: Marks, f: Face | null, grid: SolidGrid, time: number, burn: boolean) {
    if (!f) return
    const slot = pool.slots[pool.next]
    pool.next = (pool.next + 1) % pool.slots.length
    const depth = burn ? 9 : 5
    const half = burn ? 10 : 2
    const x = f.col * grid.tileW,
        y = f.row * grid.tileH
    const left = Math.max(x, f.x - (f.nx ? (f.nx > 0 ? depth : 0) : half))
    const lip = grid.solid(f.col, f.row - 1) ? 0 : 3
    const top = Math.max(y + lip, f.y - (f.ny ? (f.ny > 0 ? depth : 0) : half))
    slot.width = Math.min(x + grid.tileW, f.x + (f.nx ? (f.nx < 0 ? depth : 0) : half)) - left
    slot.height =
        Math.min(y + grid.tileH, Math.max(top + 1, f.y + (f.ny ? (f.ny < 0 ? depth : 0) : half))) -
        top
    slot.x = left
    slot.y = top
    slot.time = time
    slot.active = true
}
const xs = [0, 0, -1, 1],
    ys = [-1, 1, 0, 0]
const face: Face = { x: 0, y: 0, nx: 0, ny: 0, col: 0, row: 0, material: '' }
