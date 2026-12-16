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

export interface Art {
    canvas: HTMLCanvasElement
    density: number
    pivot: Point
}

export interface CharacterArt {
    head: Art
    torso: Art
    upperArm: Art
    foreArm: Art
    thigh: Art
    shin: Art
}

export interface CharacterSizes {
    thigh: number
    shin: number
    torso: number
    upperArm: number
    foreArm: number
    neck: number
    hipY: number
    hipSpread: number
    shoulderSpread: number
    stride: number
    stepLift: number
}

export interface WeaponArt extends Art {
    rearGrip: Point
    frontGrip: Point | null
    muzzle: Point
}

export interface ThemePack {
    id: string
    name: string
    clearColor: number
    bakeMap(map: MapGrid, seed: number, density: number): HTMLCanvasElement
    background(width: number, height: number, density: number): HTMLCanvasElement
    sizes: CharacterSizes
    skinColor(skinId: string): string
    character(skin: string, shade: number, density: number): CharacterArt
    weapon(weaponId: number, density: number): WeaponArt
}
