const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

export function bayer(x: number, y: number): number {
    return ((BAYER_4[(y & 3) * 4 + (x & 3)] as number) + 0.5) / 16
}

export function ditherStep(value: number, steps: number, x: number, y: number): number {
    const scaled = Math.max(0, Math.min(1, value)) * (steps - 1)
    const base = Math.floor(scaled)
    return Math.min(steps - 1, base + (scaled - base > bayer(x, y) ? 1 : 0))
}
