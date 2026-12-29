import type { Rng } from '../core/random'
import { blankCanvas } from './canvas'

const SIZE = 256
const COUNT = 46

// A repeating picture of a water surface: red and green hold the slope, blue the height.
export function paintWaves(rng: Rng) {
    const sine = Float32Array.from({ length: SIZE }, (_, i) => Math.sin((i / SIZE) * Math.PI * 2))
    const across = new Float32Array(SIZE * SIZE)
    const along = new Float32Array(SIZE * SIZE)
    const height = new Float32Array(SIZE * SIZE)
    for (let i = 0; i < COUNT; i++) {
        const turn = (rng() - 0.5) * 2.3 + Math.PI / 2
        const rate = 2 + rng() ** 1.6 * 19
        const kx = Math.round(Math.cos(turn) * rate)
        const ky = Math.max(1, Math.round(Math.sin(turn) * rate))
        const size = 1 / rate ** 0.95
        const phase = Math.floor(rng() * SIZE)
        for (let y = 0, at = 0; y < SIZE; y++)
            for (let x = 0; x < SIZE; x++, at++) {
                const a = (kx * x + ky * y + phase) & (SIZE - 1)
                const lean = sine[(a + SIZE / 4) & (SIZE - 1)]! * size
                height[at] += sine[a]! * size
                across[at] += lean * kx
                along[at] += lean * ky
            }
    }
    const canvas = blankCanvas(SIZE, SIZE)
    const ctx = canvas.getContext('2d')!
    const image = ctx.createImageData(SIZE, SIZE)
    for (let i = 0; i < height.length; i++) {
        image.data[i * 4] = 127.5 + across[i]! * 11
        image.data[i * 4 + 1] = 127.5 + along[i]! * 11
        image.data[i * 4 + 2] = 127.5 + height[i]! * 60
        image.data[i * 4 + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
    return canvas
}
