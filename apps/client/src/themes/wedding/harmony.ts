import { ORCHESTRA } from '../../audio/orchestra'
import type { Harmony } from '../types'

const D_MAJOR = [2, 6, 9],
    A_MAJOR = [9, 1, 4],
    B_MINOR = [11, 2, 6],
    F_SHARP_MINOR = [6, 9, 1],
    G_MAJOR = [7, 11, 2]

const { violin, cello, piano, horn, trumpet, timpani, drum, granCassa, clave, wood } = ORCHESTRA

export const WEDDING_HARMONY: Harmony = {
    barSeconds: 1.8,
    chords: [D_MAJOR, A_MAJOR, B_MINOR, F_SHARP_MINOR, G_MAJOR, D_MAJOR, G_MAJOR, A_MAJOR],
    instruments: { violin, cello, piano, horn, trumpet, timpani, drum, granCassa, clave, wood },
}
