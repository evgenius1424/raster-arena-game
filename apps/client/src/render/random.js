import { createRandom } from '../core/random'

let next = createRandom((Math.random() * 0x7fffffff) | 0)

export function visualRandom() {
    return next()
}

export function seedVisualRandom(seed) {
    next = createRandom(seed)
}
