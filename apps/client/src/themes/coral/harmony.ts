import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

const EVERY_NOTE = Array.from({ length: 12 }, (_, i) => i)
const HARP = [48, 55, 62, 69, 76, 83]

export const CORAL_HARMONY: Harmony = {
    barSeconds: 7,
    chords: [EVERY_NOTE],
    instruments: {
        harp: HARP.map((midi) => [midi, file(`harp-${midi}`)]),
        horn: ORCHESTRA.horn,
        timpani: ORCHESTRA.timpani,
        drum: ORCHESTRA.drum,
        wood: ORCHESTRA.wood,
        clave: ORCHESTRA.clave,
        deep: [[0, file('deep')]],
        bubbles: [[0, file('bubbles')]],
        splash: [[0, file('splash')]],
        kelp: [[0, file('kelp')]],
        sink: [[0, file('sink')]],
        shimmer: [[0, file('shimmer')]],
    },
}

function file(name: string) {
    return `coral/${name}.wav`
}
