import { ORCHESTRA } from '../../audio/orchestra'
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
    instruments: ORCHESTRA,
}
