export function noise(x: number, y: number) {
    const [ix, iy] = [Math.floor(x), Math.floor(y)]
    const [fx, fy] = [x - ix, y - iy]
    const u = fx * fx * (3 - 2 * fx)
    const v = fy * fy * (3 - 2 * fy)
    const top = lattice(ix, iy) * (1 - u) + lattice(ix + 1, iy) * u
    const bottom = lattice(ix, iy + 1) * (1 - u) + lattice(ix + 1, iy + 1) * u
    return top * (1 - v) + bottom * v
}

export function fbm(x: number, y: number, octaves: number) {
    let [sum, level, total] = [0, 0.5, 0]
    for (let i = 0; i < octaves; i++) {
        sum += noise(x, y) * level
        total += level
        level *= 0.5
        ;[x, y] = [x * 1.62 + y * 1.21 + 7.3, y * 1.62 - x * 1.21 + 3.1]
    }
    return sum / total
}

export function ridges(x: number, y: number, octaves: number) {
    let [sum, level, total] = [0, 0.5, 0]
    for (let i = 0; i < octaves; i++) {
        sum += (1 - Math.abs(noise(x, y) * 2 - 1)) * level
        total += level
        level *= 0.5
        ;[x, y] = [x * 2.03 + 5.7, y * 2.03 + 1.9]
    }
    return sum / total
}

export function smooth(from: number, to: number, value: number) {
    const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
    return t * t * (3 - 2 * t)
}

function lattice(x: number, y: number) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
    n = Math.imul(n ^ (n >>> 13), 1274126177)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
