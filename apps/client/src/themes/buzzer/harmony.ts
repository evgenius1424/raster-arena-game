import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

const EVERY_NOTE = Array.from({ length: 12 }, (_, i) => i)
const ORGAN = [60, 66, 72, 78, 84]

export const BUZZER_HARMONY: Harmony = {
    barSeconds: 7,
    chords: [EVERY_NOTE],
    instruments: {
        organ: ORGAN.map((midi) => [midi, file(`organ-${midi}`)]),
        murmur: [[0, file('crowd-murmur')]],
        cheer: [[0, file('crowd-cheer')]],
        roar: [[0, file('crowd-roar')]],
        groan: [[0, file('crowd-groan')]],
        claps: [[0, file('claps')]],
        whistle: [[0, file('whistle')]],
        chirp: [[0, file('whistle-short')]],
        buzzer: [[0, file('buzzer')]],
        ball: [[0, file('ball-1')]],
        swish: [[0, file('swish')]],
        drum: ORCHESTRA.drum,
        wood: ORCHESTRA.wood,
        clave: ORCHESTRA.clave,
    },
}

function file(name: string) {
    return `buzzer/${name}.wav`
}
