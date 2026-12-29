import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

const EVERY_NOTE = Array.from({ length: 12 }, (_, i) => i)
const GUITAR = [45, 52, 57, 64, 69, 76]

export const PIZZA_HARMONY: Harmony = {
    barSeconds: 7,
    chords: [EVERY_NOTE],
    instruments: {
        guitar: GUITAR.map((midi) => [midi, file(`guitar-${midi}`)]),
        accordion: ORCHESTRA.accordion,
        drum: ORCHESTRA.drum,
        wood: ORCHESTRA.wood,
        clave: ORCHESTRA.clave,
        bell: [[0, file('bell')]],
        box: [[0, file('box')]],
        coins: [[0, file('coins')]],
        droop: [[0, file('droop')]],
        pop: [[0, file('plop-0')]],
        splat: [[0, file('splat')]],
        stretch: [[0, file('stretch')]],
    },
}

function file(name: string) {
    return `pizza/${name}.wav`
}
