import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

export const FOLKLORE_HARMONY: Harmony = {
    barSeconds: 8,
    chords: [[2, 5, 7, 9, 0]],
    instruments: {
        gusli: [50, 57, 64, 71, 78, 85].map((midi) => [midi, file(`gusli-${midi}`)]),
        timpani: ORCHESTRA.timpani,
        granCassa: ORCHESTRA.granCassa,
        drum: ORCHESTRA.drum,
        wood: ORCHESTRA.wood,
        chime: ORCHESTRA.chime,
    },
}

function file(name: string) {
    return `folklore/${name}.wav`
}
