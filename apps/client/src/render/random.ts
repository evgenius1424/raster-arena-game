import { createRandom } from '../core/random'

let next = createRandom((Math.random() * 0x7fffffff) | 0)

export function weatherRandom(seed: number) {
    return createRandom(seed ^ 0x7e32b16)
}

export function visualRandom() {
    return next()
}

export function seedVisualRandom(seed: number) {
    next = createRandom(seed)
}
