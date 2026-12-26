import type { Harmony } from '../themes/types'

export const ORCHESTRA = {
    tuba: notes('tuba', 34, 41, 50),
    trumpet: notes('trumpet', 53, 57, 63, 70),
    horn: notes('horn', 46, 53, 60),
    violin: notes('violin', 62, 69, 76, 83),
    cello: notes('cello', 36, 43, 50, 57, 64, 67),
    accordion: notes('accordion', 62, 69, 74),
    piano: notes('piano', 61, 73, 81),
    chime: notes('chime', 62, 69, 76, 83, 90),
    timpani: [
        [41.5, file('timpani-41')],
        [49.5, file('timpani-49')],
    ],
    drum: [[0, file('drum')]],
    granCassa: [[0, file('gran-cassa')]],
    clave: [[0, file('clave')]],
    wood: [[0, file('wood')]],
} satisfies Harmony['instruments']

function notes(instrument: string, ...pitches: number[]): [number, string][] {
    return pitches.map((midi) => [midi, file(`${instrument}-${midi}`)])
}

function file(name: string) {
    return `orchestra/${name}.wav`
}
