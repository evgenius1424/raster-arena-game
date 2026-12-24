import { hypot } from '../core/math'

const UNIT = 32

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
const PAN_RANGE = 7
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

const spot = { x: 0.5, y: 0.5 }

export function place(
    listener: Point,
    from: Point,
    reach: number,
    grid: SoundGrid | null = null,
    field: PathField | null = null,
    out: Placement = { ...CENTRED },
): Placement {
    // Sources are of many shapes. Read them once, because V8 boxes numbers read from mixed shapes.
    const source = spot
    source.x = from.x
    source.y = from.y
    const dx = source.x - listener.x
    const dy = source.y - listener.y
    const direct = hypot(dx, dy) / UNIT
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

    out.gain = gain
    out.pan = Math.tanh(panX / (PAN_RANGE * UNIT)) * MAX_PAN
    out.cutoff = Math.max(MIN_CUTOFF, cutoff)
    out.wet = Math.min(0.6, 0.08 + 0.35 * Math.min(1, distance / reach) + 0.08 * walls)
    out.distance = distance
    return out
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
    private readonly dist: Float32Array
    private readonly via: Int32Array
    private readonly heap: MinHeap
    private readonly found = { distance: 0.5, via: { x: 0.5, y: 0.5 } }
    private origin = -1

    constructor(private readonly grid: SoundGrid) {
        const cells = grid.cols * grid.rows
        this.dist = new Float32Array(cells)
        this.via = new Int32Array(cells)
        this.heap = new MinHeap(cells * 4 + 1)
    }

    update(listener: Point) {
        const { cols, rows, tileW, tileH } = this.grid
        const col = clamp(Math.floor(listener.x / tileW), 0, cols - 1)
        const row = clamp(Math.floor(listener.y / tileH), 0, rows - 1)
        const start = row * cols + col
        if (start === this.origin) return
        this.origin = start
        this.solve(start)
    }

    // The result is one shared object, valid until the next call.
    route(source: Point) {
        const { cols, rows, tileW, tileH } = this.grid
        const col = Math.floor(source.x / tileW)
        const row = Math.floor(source.y / tileH)
        if (col < 0 || row < 0 || col >= cols || row >= rows) return null
        const i = row * cols + col
        const d = this.dist[i]!
        if (!Number.isFinite(d)) return null
        const v = this.via[i]!
        this.found.distance = d
        this.found.via.x = ((v % cols) + 0.5) * tileW
        this.found.via.y = (Math.floor(v / cols) + 0.5) * tileH
        return this.found
    }

    private solve(start: number) {
        const { dist, via, heap, grid } = this
        const { cols, tileW, tileH } = grid
        dist.fill(Infinity)
        via.fill(-1)
        dist[start] = 0
        via[start] = start
        heap.push(start, 0)
        while (heap.size) {
            const d = heap.nearest
            const cell = heap.pop()
            if (d > dist[cell]!) continue
            const c = cell % cols
            const r = (cell - c) / cols
            this.reach(cell, c + 1, r, d, d + tileW / UNIT)
            this.reach(cell, c - 1, r, d, d + tileW / UNIT)
            this.reach(cell, c, r + 1, d, d + tileH / UNIT)
            this.reach(cell, c, r - 1, d, d + tileH / UNIT)
        }
    }

    private reach(from: number, col: number, row: number, d: number, distance: number) {
        const { cols, rows } = this.grid
        if (col < 0 || row < 0 || col >= cols || row >= rows || this.grid.solid(col, row)) return
        const cell = row * cols + col
        if (distance >= this.dist[cell]!) return
        this.dist[cell] = distance
        this.via[cell] = d < VIA_DISTANCE ? cell : this.via[from]!
        this.heap.push(cell, distance)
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
    size = 0
    private readonly cells: Int32Array
    private readonly keys: Float64Array

    constructor(capacity: number) {
        this.cells = new Int32Array(capacity)
        this.keys = new Float64Array(capacity)
    }

    get nearest() {
        return this.keys[0]!
    }

    push(cell: number, key: number) {
        let i = this.size++
        this.cells[i] = cell
        this.keys[i] = key
        while (i > 0) {
            const parent = (i - 1) >> 1
            if (this.keys[parent]! <= this.keys[i]!) break
            this.swap(parent, i)
            i = parent
        }
    }

    pop() {
        const top = this.cells[0]!
        const last = --this.size
        this.cells[0] = this.cells[last]!
        this.keys[0] = this.keys[last]!
        for (let i = 0; ; ) {
            const left = i * 2 + 1
            let least = i
            if (left < last && this.keys[left]! < this.keys[least]!) least = left
            if (left + 1 < last && this.keys[left + 1]! < this.keys[least]!) least = left + 1
            if (least === i) return top
            this.swap(least, i)
            i = least
        }
    }

    private swap(a: number, b: number) {
        const { cells, keys } = this
        const cell = cells[a]!
        const key = keys[a]!
        cells[a] = cells[b]!
        keys[a] = keys[b]!
        cells[b] = cell
        keys[b] = key
    }
}
