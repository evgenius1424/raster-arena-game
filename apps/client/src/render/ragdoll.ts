import { hypot } from '../core/math'
import { blocked } from './swing'
import type { CharacterSizes, Point, SolidTiles } from '../themes/types'

export type LimbSizes = Pick<
    CharacterSizes,
    'torso' | 'neck' | 'upperArm' | 'foreArm' | 'thigh' | 'shin'
>

export interface RagdollPoint extends Point {
    parent: number
    r: number
    px: number
    py: number
    angle: number
    oldAngle: number
    length: number
}

export interface Ragdoll {
    points: RagdollPoint[]
    active: boolean
    pushed: boolean
    grid: SolidTiles
    facing: number
    origin: number
    direction: number
    steps: number
    until: number
}

const dt = 1 / 120
const REST = 108
const LATEST_REST = 168
const GROUND_ROWS = 3
const parents = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9]
const lengths: (keyof LimbSizes | null)[] = [
    null,
    'torso',
    'neck',
    'upperArm',
    'foreArm',
    'upperArm',
    'foreArm',
    'thigh',
    'shin',
    'thigh',
    'shin',
]
const radius = [4, 4, 5, 2, 2, 2, 2, 3, 2, 3, 2]

const thrown: Ragdoll[] = []

export function createRagdoll() {
    const points = parents.map((parent, i) => ({
        parent,
        r: radius[i],
        x: 0.5,
        y: 0.5,
        px: 0.5,
        py: 0.5,
        angle: 0.5,
        oldAngle: 0.5,
        length: 0.5,
    }))
    return { points, active: false } as Ragdoll
}

export function startRagdoll(
    d: Ragdoll,
    grid: SolidTiles,
    sizes: LimbSizes,
    facing: number,
    vx: number,
    vy: number,
    direction: number,
    weapon: number | undefined,
) {
    d.grid = grid
    d.facing = facing
    d.origin = d.points[0].x
    const power = weapon === 4 || weapon === 3 || weapon === 8 ? 260 : weapon === 5 ? 165 : 65
    d.direction = direction * facing
    d.steps = 0
    d.until = REST
    d.active = true
    if (!thrown.includes(d)) thrown.push(d)
    d.pushed = false
    for (let i = 0; i < d.points.length; i++) {
        const p = d.points[i]
        const name = lengths[i]
        p.length = name ? sizes[name] : 0
        const weight = i === 1 || i === 2 ? 1.32 : i >= 7 ? 0.68 : 1
        p.px = p.x - clamp(vx * 50 + direction * power * weight, -325, 325) * dt
        p.py = p.y - clamp(vy * 50 - power * 0.63, -240, 340) * dt
    }
}

export function blastRagdolls(x: number, y: number, r: number) {
    for (let i = thrown.length - 1; i >= 0; i--) {
        if (thrown[i].active) blastRagdoll(thrown[i], x, y, r)
        else thrown.splice(i, 1)
    }
}

export function blastRagdoll(d: Ragdoll, x: number, y: number, r: number) {
    if (!d.active || d.pushed || d.steps >= 240) return
    const hip = d.points[0],
        dx = hip.x - x,
        dy = hip.y - y
    const k = 1 - hypot(dx, dy) / r
    if (k <= 0 || blocked(d.grid, x, y, dx, dy)) return
    d.pushed = true
    d.until = d.steps + 90
    for (const p of d.points) {
        p.px -= Math.sign(dx) * k * 1.6
        p.py += k * 1.5
    }
}

export function advanceRagdoll(d: Ragdoll, ms: number) {
    const target = Math.floor(ms * 0.12 + 1e-7)
    let moved = false
    while (d.steps < target && (d.steps < d.until || (d.steps < LATEST_REST && falling(d)))) {
        step(d)
        d.steps++
        moved = true
    }
    d.steps = Math.max(d.steps, target)
    return moved
}

function step(d: Ragdoll) {
    const points = d.points
    const contact = d.steps > 9 && touchesGround(d)
    move(d, contact ? 0.82 : 1)
    for (let pass = 0; pass < 5; pass++) {
        pull(points)
        if (contact) settle(d)
        project(d)
        for (let i = 0; i < points.length; i++) collide(d.grid, points[i])
    }
    project(d)
    const h = points[0]
    shift(points, clamp(h.x, d.origin - 119, d.origin + 119) - h.x, 0)
    // Resolve the remaining contact error without changing any segment.
    for (let pass = 0; pass < 8; pass++) {
        let clear = true
        for (let i = 0; i < points.length; i++) {
            const p = points[i]
            const x = p.x,
                y = p.y
            if (!collide(d.grid, p)) continue
            const dx = p.x - x,
                dy = p.y - y
            p.x = x
            p.y = y
            shift(points, dx, dy)
            clear = false
        }
        if (clear) break
    }
    if (
        d.steps &&
        (Math.abs(h.x - d.origin) > 128 || stuck(d))
    ) {
        for (const p of points) {
            p.x = p.px
            p.y = p.py
            p.angle = p.oldAngle
        }
    }
}

function move({ points, grid }: Ragdoll, damping: number) {
    const { tileW: w, tileH: h } = grid
    for (let i = 0; i < points.length; i++) {
        const p = points[i]
        const x = p.x
        const y = p.y
        const rests = grid.solid(Math.floor(x / w), Math.floor((y + p.r + 0.1) / h))
        const dx = (x - p.px) * damping * (rests ? 0.54 : 0.978)
        const dy = (y - p.py) * damping * 0.99 + 1550 * dt * dt
        p.x = x + Math.max(-4, Math.min(dx, 4))
        p.y = y + Math.max(-4, Math.min(dy, 6))
        p.px = x
        p.py = y
        p.oldAngle = p.angle
    }
}

function pull(points: RagdollPoint[]) {
    for (let i = 10; i > 0; i--) {
        const p = points[i]
        const a = points[p.parent]
        const x = p.x - a.x
        const y = p.y - a.y
        const k = 0.5 * (1 - p.length / (Math.sqrt(x * x + y * y) || 1))
        a.x += x * k
        a.y += y * k
        p.x -= x * k
        p.y -= y * k
    }
}

function project(d: Ragdoll) {
    const pts = d.points
    for (let i = 1; i < pts.length; i++) {
        const p = pts[i],
            a = pts[p.parent]
        let angle = Math.atan2(p.y - a.y, (p.x - a.x) * d.facing)
        if (i !== 1) {
            const base = i === 7 || i === 9 ? pts[1].angle + Math.PI : a.angle
            const v = angle - base
            const delta = Math.atan2(Math.sin(v), Math.cos(v))
            if (i === 2) angle = base + clamp(delta, -0.72, 0.72)
            else if (i === 4 || i === 6) angle = base + clamp(delta, -2.62, -0.06)
            else if (i === 8 || i === 10) angle = base + clamp(delta, 0.06, 2.52)
            else if (i >= 7) angle = base + clamp(delta, -2.22, 0.55)
        }
        p.angle = angle
        p.x = a.x + d.facing * p.length * Math.cos(angle)
        p.y = a.y + p.length * Math.sin(angle)
    }
}
function shift(points: RagdollPoint[], x: number, y: number) {
    if (!x && !y) return
    for (let i = 0; i < points.length; i++) {
        points[i].x += x
        points[i].y += y
    }
}
function collide(g: SolidTiles, p: RagdollPoint) {
    const { tileW: w, tileH: h } = g
    const { x, y, r } = p
    const col = Math.floor(x / w)
    const row = Math.floor(y / h)
    if (g.solid(col, row)) {
        const left = col * w
        const top = row * h
        if (p.px <= left) p.x = left - r
        else if (p.px >= left + w) p.x = left + w + r
        else p.y = p.py < top + h / 2 ? top - r : top + h + r
    } else {
        if (g.solid(Math.floor((x - r) / w), row)) p.x = col * w + r
        else if (g.solid(Math.floor((x + r) / w), row)) p.x = (col + 1) * w - r - 0.001
        if (g.solid(col, Math.floor((y - r) / h))) p.y = row * h + r
        else if (g.solid(col, Math.floor((y + r) / h))) p.y = (row + 1) * h - r - 0.001
    }
    return x !== p.x || y !== p.y
}
function clamp(x: number, a: number, b: number) {
    return Math.max(a, Math.min(x, b))
}

function falling(d: Ragdoll) {
    for (const p of d.points) if (p.y - p.py > 0.12) return true
    return false
}

function touchesGround(d: Ragdoll) {
    const { tileW: w, tileH: h } = d.grid
    for (const p of d.points)
        if (d.grid.solid(Math.floor(p.x / w), Math.floor((p.y + p.r + 0.2) / h))) return true
    return false
}

function stuck(d: Ragdoll) {
    const { tileW: w, tileH: h } = d.grid
    for (const p of d.points)
        if (d.grid.solid(Math.floor(p.x / w), Math.floor(p.y / h))) return true
    return false
}

function groundBelow(g: SolidTiles, p: RagdollPoint) {
    const col = Math.floor(p.x / g.tileW)
    const row = Math.floor(p.y / g.tileH)
    for (let r = row + 1; r <= row + GROUND_ROWS; r++) if (g.solid(col, r)) return r * g.tileH
    return null
}

function settle(d: Ragdoll) {
    const p = d.points
    const dx = d.direction * d.facing
    for (let i = 1; i < p.length; i++) {
        const a = p[i],
            base = p[a.parent]
        const ground = groundBelow(d.grid, a)
        const upper = i < 3
        if (ground === null && !upper) continue
        const sign = upper ? 1 : -1
        const rest = ground === null ? base.y : ground - a.r
        const lift = i === 7 || i === 3 ? 0.3 : i === 9 || i === 5 ? 0.15 : 0
        a.x += (base.x + sign * dx * a.length - a.x) * 0.011
        a.y += (rest - lift * a.length - a.y) * 0.012
    }
}
