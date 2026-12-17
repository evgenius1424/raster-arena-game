export const UNIT = 32

export interface SoundGrid {
    cols: number
    rows: number
    tileW: number
    tileH: number
    solid(col: number, row: number): boolean
}

export interface Placement {
    gain: number
    pan: number
    cutoff: number
    wet: number
    distance: number
}

export interface Point {
    x: number
    y: number
}

const INNER = 2
const ROLLOFF = 0.55
const FADE_FROM = 0.7
const PAN_RANGE = 12
const MAX_PAN = 0.8
const AIR_CUTOFF = 18000
const AIR_SCALE = 10
const BELOW_FROM = 3
const BELOW_SLOPE = 0.06
const BELOW_MIN = 0.55
const WALL_DB = 3
const WALL_CUTOFF = 0.45
const MAX_WALLS = 3
const AROUND_CUTOFF = 0.7
const VIA_DISTANCE = 3
const MIN_CUTOFF = 350

export const CENTRED: Placement = { gain: 1, pan: 0, cutoff: 20000, wet: 0.06, distance: 0 }

export function place(
    listener: Point,
    source: Point,
    reach: number,
    grid: SoundGrid | null = null,
    field: PathField | null = null,
): Placement {
    const dx = source.x - listener.x
    const dy = source.y - listener.y
    const direct = Math.hypot(dx, dy) / UNIT
    const walls = grid ? countWalls(grid, listener, source) : 0

    let distance = direct
    let panX = dx
    let gain = falloff(direct, reach) * Math.pow(10, (-WALL_DB * walls) / 20)
    let cutoff = airCutoff(direct) * Math.pow(WALL_CUTOFF, walls)

    if (walls > 0 && field) {
        const route = field.route(source)
        if (route) {
            const aroundGain = falloff(route.distance, reach)
            if (aroundGain > gain) {
                gain = aroundGain
                distance = route.distance
                panX = route.via.x - listener.x
                cutoff = airCutoff(route.distance) * AROUND_CUTOFF
            }
        }
    }

    const below = dy / UNIT - BELOW_FROM
    if (below > 0) cutoff *= Math.max(BELOW_MIN, 1 / (1 + below * BELOW_SLOPE))

    return {
        gain,
        pan: clamp(panX / (PAN_RANGE * UNIT), -1, 1) * MAX_PAN,
        cutoff: Math.max(MIN_CUTOFF, cutoff),
        wet: Math.min(0.6, 0.08 + 0.35 * Math.min(1, distance / reach) + 0.08 * walls),
        distance,
    }
}

export function falloff(distance: number, reach: number) {
    if (distance >= reach) return 0
    const base = Math.pow(INNER / Math.max(distance, INNER), ROLLOFF)
    const k = distance / reach
    if (k <= FADE_FROM) return base
    const t = (k - FADE_FROM) / (1 - FADE_FROM)
    return base * (1 - t * t * (3 - 2 * t))
}

export function countWalls(grid: SoundGrid, a: Point, b: Point) {
    const x0 = a.x / grid.tileW
    const y0 = a.y / grid.tileH
    const x1 = b.x / grid.tileW
    const y1 = b.y / grid.tileH
    let col = Math.floor(x0)
    let row = Math.floor(y0)
    const endCol = Math.floor(x1)
    const endRow = Math.floor(y1)
    const dx = x1 - x0
    const dy = y1 - y0
    const stepX = Math.sign(dx)
    const stepY = Math.sign(dy)
    const tDeltaX = stepX ? Math.abs(1 / dx) : Infinity
    const tDeltaY = stepY ? Math.abs(1 / dy) : Infinity
    let tMaxX = stepX > 0 ? (col + 1 - x0) * tDeltaX : stepX < 0 ? (x0 - col) * tDeltaX : Infinity
    let tMaxY = stepY > 0 ? (row + 1 - y0) * tDeltaY : stepY < 0 ? (y0 - row) * tDeltaY : Infinity
    let walls = 0
    let guard = grid.cols + grid.rows + 4
    while ((col !== endCol || row !== endRow) && guard-- > 0) {
        if (tMaxX < tMaxY) {
            col += stepX
            tMaxX += tDeltaX
        } else {
            row += stepY
            tMaxY += tDeltaY
        }
        if ((col !== endCol || row !== endRow) && insideSolid(grid, col, row)) {
            if (++walls >= MAX_WALLS) return MAX_WALLS
        }
    }
    return walls
}

export class PathField {
    private dist = new Float32Array(0)
    private via = new Int32Array(0)
    private origin = -1
    private grid: SoundGrid

    constructor(grid: SoundGrid) {
        this.grid = grid
    }

    update(listener: Point) {
        const { cols, rows, tileW, tileH } = this.grid
        const col = clamp(Math.floor(listener.x / tileW), 0, cols - 1)
        const row = clamp(Math.floor(listener.y / tileH), 0, rows - 1)
        const start = row * cols + col
        if (start === this.origin && this.dist.length === cols * rows) return
        this.origin = start
        this.solve(start)
    }

    route(source: Point) {
        const { cols, rows, tileW, tileH } = this.grid
        const col = Math.floor(source.x / tileW)
        const row = Math.floor(source.y / tileH)
        if (col < 0 || row < 0 || col >= cols || row >= rows) return null
        const i = row * cols + col
        const d = this.dist[i]!
        if (!Number.isFinite(d)) return null
        const v = this.via[i]!
        return {
            distance: d,
            via: { x: ((v % cols) + 0.5) * tileW, y: (Math.floor(v / cols) + 0.5) * tileH },
        }
    }

    private solve(start: number) {
        const { cols, rows, tileW, tileH } = this.grid
        const n = cols * rows
        this.dist = new Float32Array(n).fill(Infinity)
        this.via = new Int32Array(n).fill(-1)
        const stepX = tileW / UNIT
        const stepY = tileH / UNIT
        const heap = new MinHeap()
        this.dist[start] = 0
        this.via[start] = start
        heap.push(start, 0)
        while (heap.size) {
            const [cell, d] = heap.pop()
            if (d > this.dist[cell]!) continue
            const c = cell % cols
            const r = (cell - c) / cols
            const near = d < VIA_DISTANCE
            for (const [nc, nr, cost] of [
                [c + 1, r, stepX],
                [c - 1, r, stepX],
                [c, r + 1, stepY],
                [c, r - 1, stepY],
            ] as const) {
                if (nc < 0 || nr < 0 || nc >= cols || nr >= rows || this.grid.solid(nc, nr))
                    continue
                const next = nr * cols + nc
                const nd = d + cost
                if (nd >= this.dist[next]!) continue
                this.dist[next] = nd
                this.via[next] = near ? next : this.via[cell]!
                heap.push(next, nd)
            }
        }
    }
}

function airCutoff(distance: number) {
    return AIR_CUTOFF / (1 + distance / AIR_SCALE)
}

function insideSolid(grid: SoundGrid, col: number, row: number) {
    if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return false
    return grid.solid(col, row)
}

function clamp(v: number, lo: number, hi: number) {
    return v < lo ? lo : v > hi ? hi : v
}

class MinHeap {
    private items: [number, number][] = []

    get size() {
        return this.items.length
    }

    push(cell: number, d: number) {
        const a = this.items
        a.push([cell, d])
        let i = a.length - 1
        while (i > 0) {
            const p = (i - 1) >> 1
            if (a[p]![1] <= a[i]![1]) break
            ;[a[p], a[i]] = [a[i]!, a[p]!]
            i = p
        }
    }

    pop(): [number, number] {
        const a = this.items
        const top = a[0]!
        const last = a.pop()!
        if (a.length) {
            a[0] = last
            let i = 0
            for (;;) {
                const l = i * 2 + 1
                const r = l + 1
                let m = i
                if (l < a.length && a[l]![1] < a[m]![1]) m = l
                if (r < a.length && a[r]![1] < a[m]![1]) m = r
                if (m === i) break
                ;[a[m], a[i]] = [a[i]!, a[m]!]
                i = m
            }
        }
        return top
    }
}
