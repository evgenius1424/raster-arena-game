import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

export const FOUNDRY_HARMONY: Harmony = {
    barSeconds: 8,
    chords: [[9, 0, 2, 4, 7]],
    instruments: {
        keys: [45, 53, 62, 71, 80].map((midi) => [midi, file(`keys-${midi}`)]),
        anvil: [[0, file('anvil')]],
        press: [[0, file('press')]],
        timpani: ORCHESTRA.timpani,
        granCassa: ORCHESTRA.granCassa,
    },
}

function file(name: string) {
    return `foundry/${name}.wav`
}
