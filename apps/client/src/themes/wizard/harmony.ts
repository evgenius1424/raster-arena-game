import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

export const WIZARD_HARMONY: Harmony = {
    barSeconds: 8,
    chords: [[2, 4, 6, 9, 11]],
    instruments: {
        harp: [50, 57, 64, 71, 78, 85].map((midi) => [midi, file(`harp-${midi}`)]),
        timpani: ORCHESTRA.timpani,
        granCassa: ORCHESTRA.granCassa,
        drum: ORCHESTRA.drum,
        clave: ORCHESTRA.clave,
        chime: ORCHESTRA.chime,
    },
}

function file(name: string) {
    return `wizard/${name}.wav`
}
