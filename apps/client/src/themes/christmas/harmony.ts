import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

export const CHRISTMAS_HARMONY: Harmony = {
    barSeconds: 8,
    chords: [[0, 2, 4, 7, 9]],
    instruments: {
        box: [67, 74, 81, 88].map((midi) => [midi, file(`box-${midi}`)]),
        sleigh: [[0, file('sleigh')]],
        timpani: ORCHESTRA.timpani,
        granCassa: ORCHESTRA.granCassa,
        wood: ORCHESTRA.wood,
        chime: ORCHESTRA.chime,
    },
}

function file(name: string) {
    return `christmas/${name}.wav`
}
