import type { PixelBuffer } from '@game/sprites'

export type TileTeam = 'neutral' | 'red' | 'blue'

export interface MapGrid {
    cols: number
    rows: number
    tileW: number
    tileH: number
    solid(col: number, row: number): boolean
    team(col: number, row: number): TileTeam | null
}

export interface ThemePack {
    id: string
    name: string
    renderMode: 'pixel' | 'smooth'
    clearColor: number
    parallax: number
    bakeMap(map: MapGrid, seed: number): PixelBuffer
    farBackground(seed: number): PixelBuffer
}
