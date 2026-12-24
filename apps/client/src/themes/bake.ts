import { Tile, tileFromChar } from '../game/map'
import { blankCanvas } from './canvas'
import type { LiveMap, MapGrid, ThemePack, TileTeam } from './types'

export interface MapArt {
    canvas: HTMLCanvasElement | ImageBitmap
    live: LiveMap
}

const TEAMS: Record<string, TileTeam> = { 1: 'red', 2: 'blue' }
const EMPTY = ' 012'

export function createGrid(text: string, tileW: number, tileH: number): Required<MapGrid> {
    const lines = text.replaceAll('\r', '').split('\n')
    const rows = text.replaceAll('\r', '').replace(/\n+$/, '').split('\n').length
    const cols = Math.max(...lines.map((line) => line.length))
    const tiles = lines
        .slice(0, rows)
        .flatMap((line) => Array.from({ length: cols }, (_, col) => tileFromChar(line[col] ?? ' ')))
    const inside = (col: number, row: number) => col >= 0 && row >= 0 && col < cols && row < rows
    const tile = (col: number, row: number) =>
        inside(col, row) ? tiles[row * cols + col]! : Tile.SOLID
    const solid = (col: number, row: number) => tile(col, row) === Tile.SOLID
    return {
        cols,
        rows,
        tileW,
        tileH,
        tile,
        solid,
        reserved: (col, row) => !EMPTY.includes(lines[row]?.[col] ?? ' '),
        team: (col, row) =>
            solid(col, row) ? (TEAMS[lines[row]?.[col] ?? ''] ?? 'neutral') : null,
    }
}

export function bakeMapArt(
    theme: ThemePack,
    grid: MapGrid,
    seed: number,
    density: number,
    layered: boolean,
): MapArt {
    const live: LiveMap = { props: [], lamps: [], bulbs: [] }
    if (layered) live.scenery = []
    const canvas = theme.bakeMap(grid, seed, density, live)
    cacheSteadyLamps(canvas, live.lamps)
    return { canvas, live }
}

// Cache full brightness. Each live pool fades the unlit artwork back in under its own mask.
function cacheSteadyLamps(canvas: HTMLCanvasElement, lamps: LiveMap['lamps']) {
    const c = canvas.getContext('2d')!
    c.save()
    c.resetTransform()
    for (const { art, x, y, add } of lamps) {
        const left = (x - art.pivot.x) * art.density
        const top = (y - art.pivot.y) * art.density
        const pool = art.canvas
        const mask = pool.getContext('2d')!
        mask.resetTransform()
        const dark = blankCanvas(pool.width, pool.height)
        dark.getContext('2d')!.drawImage(canvas, -left, -top)
        c.globalCompositeOperation = add ? 'lighter' : 'source-over'
        c.drawImage(pool, left, top)
        mask.globalCompositeOperation = 'lighter'
        mask.drawImage(pool, 0, 0)
        mask.drawImage(pool, 0, 0)
        mask.globalCompositeOperation = 'source-in'
        mask.drawImage(dark, 0, 0)
    }
    c.restore()
}
