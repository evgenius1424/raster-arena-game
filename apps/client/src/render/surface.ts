import { surfaces, type Run } from '../themes/grid'
import type { SolidGrid } from '../themes/types'

export interface Span {
    left: number
    right: number
}

export const FADE_HEIGHT = 64
const FOOT_REACH = 9

export function findSurface(grid: SolidGrid, x: number, feet: number) {
    const { cols, rows, tileW, tileH } = grid
    const { receivers } = surfaces(grid)
    const first = Math.max(0, Math.floor((x - FOOT_REACH) / tileW))
    const last = Math.min(cols - 1, Math.floor((x + FOOT_REACH) / tileW))
    const end = Math.min(rows, Math.ceil((feet + FADE_HEIGHT) / tileH))
    for (let row = Math.max(0, Math.ceil((feet - 1) / tileH)); row < end; row++) {
        for (let col = first; col <= last; col++) {
            const run = receivers[row * cols + col]
            if (run) return run
        }
    }
    return null
}

export function clipSpan(out: Span, run: Run, tileW: number, x: number, radius: number) {
    out.left = Math.max(run.from * tileW, x - radius)
    out.right = Math.min((run.to + 1) * tileW, x + radius)
}
