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

export function findRuns(map: MapGrid, test: (col: number, row: number) => boolean): Run[] {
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

export function isCeiling(map: MapGrid, col: number, row: number, floorRow: number) {
    return row < floorRow && map.solid(col, row) && !map.solid(col, row + 1)
}

export function lowestSolidRow(map: MapGrid) {
    for (let row = map.rows - 1; row >= 0; row--)
        for (let col = 0; col < map.cols; col++) if (map.solid(col, row)) return row
    return 0
}
