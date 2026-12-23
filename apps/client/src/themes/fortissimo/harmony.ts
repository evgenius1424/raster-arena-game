import type { Harmony } from '../types'

const D_MINOR = [2, 5, 9],
    B_FLAT = [10, 2, 5],
    F_MAJOR = [5, 9, 0],
    C_MAJOR = [0, 4, 7],
    G_MINOR = [7, 10, 2],
    A_MAJOR = [9, 1, 4]

export const FORTISSIMO_HARMONY: Harmony = {
    barSeconds: 1.6,
    chords: [D_MINOR, B_FLAT, F_MAJOR, C_MAJOR, D_MINOR, G_MINOR, A_MAJOR, A_MAJOR],
    instruments: {
        tuba: notes('tuba', 34, 41, 50),
        trumpet: notes('trumpet', 53, 57, 63, 70),
        horn: notes('horn', 46, 53, 60),
        violin: notes('violin', 62, 69, 76, 83),
        cello: notes('cello', 36, 43, 50, 57, 64, 67),
        accordion: notes('accordion', 62, 69, 74),
        piano: notes('piano', 61, 73, 81),
        timpani: [
            [41.5, file('timpani-41')],
            [49.5, file('timpani-49')],
        ],
        drum: [[0, file('drum')]],
        granCassa: [[0, file('gran-cassa')]],
        clave: [[0, file('clave')]],
        wood: [[0, file('wood')]],
    },
}

function notes(instrument: string, ...pitches: number[]): [number, string][] {
    return pitches.map((midi) => [midi, file(`${instrument}-${midi}`)])
}

function file(name: string) {
    return `fortissimo/${name}.wav`
}
