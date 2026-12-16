import type { PixelBuffer, Rgba } from '@game/sprites'

export type TileTeam = 'neutral' | 'red' | 'blue'

export interface MapGrid {
    cols: number
    rows: number
    tileW: number
    tileH: number
    solid(col: number, row: number): boolean
    team(col: number, row: number): TileTeam | null
}

export interface Point {
    x: number
    y: number
}

export interface PartArt {
    buffer: PixelBuffer
    pivot: Point
}

export interface CharacterArt {
    head: PartArt
    torso: PartArt
    upperArm: PartArt
    foreArm: PartArt
    thigh: PartArt
    shin: PartArt
}

export interface CharacterSizes {
    thigh: number
    shin: number
    torso: number
    upperArm: number
    foreArm: number
    neck: number
    hipY: number
    crouchHipY: number
}

export interface WeaponArt {
    buffer: PixelBuffer
    pivot: Point
    rearGrip: Point
    frontGrip: Point | null
    muzzle: Point
}

export interface ThemePack {
    id: string
    name: string
    renderMode: 'pixel' | 'smooth'
    clearColor: number
    parallax: number
    bakeMap(map: MapGrid, seed: number): PixelBuffer
    farBackground(seed: number): PixelBuffer
    sizes: CharacterSizes
    skinColor(skinId: string): Rgba
    character(skin: Rgba): CharacterArt
    weapon(weaponId: number): WeaponArt
}
