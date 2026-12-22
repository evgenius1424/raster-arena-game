import type { MapGrid } from './types'

export interface Run {
    row: number
    from: number
    to: number
}

export function forEachSolid(map: MapGrid, fn: (col: number, row: number) => void) {
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) if (map.solid(col, row)) fn(col, row)
}

export function solidRuns(map: MapGrid) {
    return findRuns(map, (col, row) => map.solid(col, row))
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

export function reachBelow(map: MapGrid, x: number, startRow: number, max = 110): number {
    const col = Math.floor(x / map.tileW)
    let row = startRow
    while (row < map.rows && !map.solid(col, row) && (row - startRow) * map.tileH < max) row++
    return Math.max(24, (row - startRow) * map.tileH + 6)
}

function isCeiling(map: MapGrid, col: number, row: number, floorRow: number) {
    return row < floorRow && map.solid(col, row) && !map.solid(col, row + 1)
}

function lowestSolidRow(map: MapGrid) {
    for (let row = map.rows - 1; row >= 0; row--)
        for (let col = 0; col < map.cols; col++) if (map.solid(col, row)) return row
    return 0
}

interface Corner {
    x: number
    y: number
    dx: number
    dy: number
}

const shelter = new WeakMap<MapGrid, Int32Array>()

export function openFloors(map: MapGrid) {
    const cached = shelter.get(map)
    if (cached) return cached
    const floors = new Int32Array(map.cols).fill(-1)
    for (let col = 0; col < map.cols; col++) {
        let row = 0
        while (row < map.rows && map.solid(col, row)) row++
        while (row < map.rows && !map.solid(col, row)) row++
        if (row < map.rows) floors[col] = row
    }
    shelter.set(map, floors)
    return floors
}

const analyses = new WeakMap<MapGrid, ReturnType<typeof analyze>>()

// Each bake gets a new grid, shared by the theme and the character layer.
export function surfaces(map: MapGrid) {
    let result = analyses.get(map)
    if (!result) {
        result = analyze(map)
        analyses.set(map, result)
    }
    return result
}

export function paintContacts(ctx: CanvasRenderingContext2D, map: MapGrid) {
    const { floors, ceilings, walls, inner } = surfaces(map)
    const { tileW: w, tileH: h } = map
    ctx.save()
    ctx.fillStyle = faceGradient(ctx, 0, 12, 0.54)
    for (const run of ceilings) {
        const y = (run.row + 1) * h
        ctx.translate(0, y)
        ctx.fillRect(run.from * w, 0, (run.to - run.from + 1) * w, 12)
        ctx.translate(0, -y)
    }
    ctx.fillStyle = faceGradient(ctx, 0, -5, 0.27)
    for (const run of floors) {
        const y = run.row * h
        ctx.translate(0, y)
        ctx.fillRect(run.from * w, 0, (run.to - run.from + 1) * w, -5)
        ctx.translate(0, -y)
    }
    for (const side of [-1, 1]) {
        ctx.fillStyle = faceGradient(ctx, side * 6, 0, 0.29)
        for (const { x, y, dx } of walls) {
            if (dx !== side) continue
            ctx.translate(x, 0)
            ctx.fillRect(0, y, dx * 6, h)
            ctx.translate(-x, 0)
        }
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 12)
    g.addColorStop(0, 'rgba(2,2,9,0.55)')
    g.addColorStop(1, 'rgba(2,2,9,0)')
    ctx.fillStyle = g
    for (const { x, y, dx, dy } of inner) {
        ctx.translate(x, y)
        ctx.fillRect(0, 0, dx * 12, dy * 12)
        ctx.translate(-x, -y)
    }
    ctx.restore()
}

export function paintLips(ctx: CanvasRenderingContext2D, map: MapGrid, tint: string) {
    ctx.save()
    ctx.fillStyle = tint
    ctx.globalAlpha = 0.48
    for (const { x, y, dx, dy } of surfaces(map).outer)
        if (dy < 0) ctx.fillRect(x - dx * 2, y + 0.5, -dx * 6, 0.85)
    ctx.restore()
}

function analyze(map: MapGrid) {
    const { tileW: w, tileH: h, solid, cols, rows } = map
    const floors = findRuns(map, (c, r) => r > 0 && solid(c, r) && !solid(c, r - 1))
    const bottom = lowestSolidRow(map)
    const ceilings = findRuns(map, (c, r) => isCeiling(map, c, r, bottom))
    const platforms = findRuns(map, (c, r) => solid(c, r) && !solid(c, r - 1) && !solid(c, r + 1))
    const open = findRuns(map, (c, r) => !solid(c, r))
    const receivers = new Array<Run | undefined>(rows * cols)
    for (const run of floors)
        receivers.fill(run, run.row * cols + run.from, run.row * cols + run.to + 1)
    const walls = []
    const inner: Corner[] = []
    const outer: Corner[] = []
    for (const run of open) {
        for (const dx of [-1, 1]) {
            const c = dx === 1 ? run.from : run.to
            const wall = c - dx
            if (wall < 0 || wall >= cols) continue
            const x = (dx === 1 ? c : c + 1) * w
            walls.push({ x, y: run.row * h, dx })
            for (const dy of [-1, 1]) {
                const r = run.row - dy
                if (r < 0 || r >= rows) continue
                const y = (dy === 1 ? run.row : run.row + 1) * h
                if (solid(c, r)) inner.push({ x, y, dx, dy })
                if (!solid(wall, r)) outer.push({ x, y, dx, dy: -dy })
            }
        }
    }
    const long = platforms.filter((run) => run.to - run.from >= 2)
    const short = platforms.filter((run) => run.to - run.from < 2)
    const suspended = platforms.filter(
        ({ from, to, row }) =>
            from > 0 && to + 1 < cols && !solid(from - 1, row) && !solid(to + 1, row),
    )
    const clearance = new Uint16Array(cols)
    const corridors: Run[] = []
    const bays: Run[] = []
    for (let row = 0; row < rows; row++) {
        let start = 0
        let last = 0
        for (let c = 0; c <= cols; c++) {
            const floor = c < cols && solid(c, row)
            const height = clearance[c]
            const kind = !floor ? 0 : height >= 4 ? 2 : height && height < row ? 1 : 0
            if (kind !== last) {
                if (last && c - start >= 2)
                    (last === 1 ? corridors : bays).push({ row, from: start, to: c - 1 })
                start = c
                last = kind
            }
            if (c < cols) clearance[c] = floor ? 0 : height + 1
        }
    }
    const supports = ceilings.filter(({ row, from, to }) => {
        if (row === 0 || to - from < 2 || row + 2 >= rows) return false
        for (let c = from; c <= to; c++) if (solid(c, row + 2)) return false
        return !corridors.some(
            (c) => c.row > row && c.row - row <= 4 && c.from <= to && c.to >= from,
        )
    })
    return {
        supports,
        floors,
        ceilings,
        platforms,
        walls,
        inner,
        outer,
        receivers,
        open,
        long,
        short,
        suspended,
        corridors,
        bays,
    }
}

function faceGradient(ctx: CanvasRenderingContext2D, dx: number, dy: number, alpha: number) {
    const g = ctx.createLinearGradient(0, 0, dx, dy)
    g.addColorStop(0, `rgba(2,2,9,${alpha})`)
    g.addColorStop(0.45, `rgba(2,2,9,${alpha * 0.34})`)
    g.addColorStop(1, 'rgba(2,2,9,0)')
    return g
}
