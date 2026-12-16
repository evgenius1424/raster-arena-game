export const N = 1
export const NE = 2
export const E = 4
export const SE = 8
export const S = 16
export const SW = 32
export const W = 64
export const NW = 128

export type SolidAt = (col: number, row: number) => boolean

export function neighborMask(solid: SolidAt, col: number, row: number): number {
    let mask = 0
    if (solid(col, row - 1)) mask |= N
    if (solid(col + 1, row - 1)) mask |= NE
    if (solid(col + 1, row)) mask |= E
    if (solid(col + 1, row + 1)) mask |= SE
    if (solid(col, row + 1)) mask |= S
    if (solid(col - 1, row + 1)) mask |= SW
    if (solid(col - 1, row)) mask |= W
    if (solid(col - 1, row - 1)) mask |= NW
    return mask
}

export function blobMask(mask: number): number {
    let m = mask
    if (!(m & N) || !(m & E)) m &= ~NE
    if (!(m & S) || !(m & E)) m &= ~SE
    if (!(m & S) || !(m & W)) m &= ~SW
    if (!(m & N) || !(m & W)) m &= ~NW
    return m
}

export function has(mask: number, dir: number) {
    return (mask & dir) !== 0
}
