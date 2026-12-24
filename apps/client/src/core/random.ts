export type Rng = () => number

let next = createRandom(Math.random() * 0x7fffffff)

export function random() {
    return next()
}

export function seedRandom(seed: number) {
    next = createRandom(seed)
}

export function createRandom(seed: number): Rng {
    const state = Int32Array.of(seed)
    return () => {
        state[0] += 0x6d2b79f5
        let t = state[0]
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

export function hashString(text: string) {
    let h = 2166136261
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i)
        h = Math.imul(h, 16777619)
    }
    return h >>> 0
}

export function hash2(x: number, y: number, seed: number) {
    let h =
        Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2246822519)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
