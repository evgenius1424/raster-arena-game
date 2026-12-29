import { Tile } from '../../game/map'
import { openFloors, surfaces } from '../grid'
import { weatherRandom } from '../../render/random'
import type { Point, MapGrid } from '../types'

interface Stroke extends Point {
    width: number
    height: number
    color: number
    alpha: number
}

export interface Drip extends Point {
    end: number
    flight: number
    period: number
    offset: number
    strokes: Stroke[]
}

export const FALL = 0.00024
export const SAG = 2.5

export function edgeDrips(grid: MapGrid, seed: number, lamps: Point[]) {
    const random = weatherRandom(seed ^ 0x821)
    const result: Drip[] = []
    const { tileW: w, tileH: h, rows } = grid
    const floors = openFloors(grid)
    function add(x: number, y: number, end: number) {
        const phase = random()
        const period = 4000 + random() * 8000
        result.push({
            x,
            y,
            end,
            flight: Math.sqrt((end - y - SAG - 1.5) / FALL),
            offset: phase * period,
            period,
            strokes: [],
        })
    }
    for (let c = 0; c < grid.cols; c++) {
        const row = floors[c]
        if (row < 0 || row === rows - 1) continue
        for (const side of [-1, 1]) {
            const col = c + side
            if (grid.solid(col, row) || random() > 0.55) continue
            let end = row + 1
            while (end < rows && !grid.solid(col, end)) end++
            if (end < rows) add((c + (side > 0 ? 1 : 0)) * w + side * 1.5, row * h + 2, end * h)
        }
    }

    // The upper lips drain onto other ledges. Trace up from the street to
    // find the last seam above each stretch of water, including lamp housings.
    const bottom = (rows - 1) * h
    for (const run of surfaces(grid).floors) {
        if (run.row !== rows - 1) continue
        let seam = -1,
            lip = 0
        const before = result.length
        for (let col = run.from; col <= run.to; col++) {
            if (grid.tile?.(col, rows - 2) === Tile.LAVA) continue
            let row = rows - 2
            while (row > 0 && !grid.solid(col, row)) row--
            const y = (row + 1) * h
            if (row === 0 || bottom - y < 32) continue
            const left = col * w
            const lamp = lamps.find((p) => p.y === y + 5 && p.x >= left && p.x < left + w)
            if (lamp) add(lamp.x + 2, lamp.y, bottom)
            else if (y > lip) {
                seam = left + 10
                lip = y
            }
        }
        if (result.length === before && seam >= 0) add(seam, lip, bottom)
    }
    return result
}
