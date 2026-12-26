import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

export const NOIR_HARMONY: Harmony = {
    barSeconds: 8,
    chords: [[2, 5, 9, 0, 4]],
    instruments: {
        vibes: [57, 64, 71, 78, 85].map((midi) => [midi, file(`vibes-${midi}`)]),
        sax: [58, 65, 72].map((midi) => [midi, file(`sax-${midi}`)]),
        bass: [38, 45].map((midi) => [midi, file(`bass-${midi}`)]),
        brush: [[0, file('brush')]],
        timpani: ORCHESTRA.timpani,
        granCassa: ORCHESTRA.granCassa,
        wood: ORCHESTRA.wood,
    },
}

function file(name: string) {
    return `noir/${name}.wav`
}
