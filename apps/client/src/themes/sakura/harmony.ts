import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

export const SAKURA_HARMONY: Harmony = {
    barSeconds: 8,
    chords: [[2, 4, 7, 9, 11]],
    instruments: {
        koto: [52, 59, 66, 73, 80].map((midi) => [midi, file(`koto-${midi}`)]),
        flute: [69, 76].map((midi) => [midi, file(`flute-${midi}`)]),
        taiko: [[0, file('taiko')]],
        timpani: ORCHESTRA.timpani,
        granCassa: ORCHESTRA.granCassa,
        clave: ORCHESTRA.clave,
        chime: ORCHESTRA.chime,
    },
}

function file(name: string) {
    return `sakura/${name}.wav`
}
