import { hash2 } from './rng.ts'

export function valueNoise(x: number, y: number, seed: number): number {
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = smooth(x - x0)
    const fy = smooth(y - y0)
    const a = hash2(x0, y0, seed)
    const b = hash2(x0 + 1, y0, seed)
    const c = hash2(x0, y0 + 1, seed)
    const d = hash2(x0 + 1, y0 + 1, seed)
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
}

export function fbm(x: number, y: number, seed: number, octaves = 4): number {
    let sum = 0
    let amp = 0.5
    let freq = 1
    let norm = 0
    for (let i = 0; i < octaves; i++) {
        sum += valueNoise(x * freq, y * freq, seed + i * 101) * amp
        norm += amp
        amp *= 0.5
        freq *= 2
    }
    return sum / norm
}

function smooth(t: number) {
    return t * t * (3 - 2 * t)
}
