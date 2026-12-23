import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { circle } from './draw'
import { M } from './palette'
import { winged } from './weapons'

export const metalProjectile = collection<ProjectileKind>(M.ink, {
    grenade: [
        16,
        20,
        ({ shape, line, disc }) => {
            shape(
                'M6 4H10V7Q14.600 8.600 14.600 13Q14.400 18.600 8 18.800Q1.600 18.600 1.400 13Q1.400 8.600 6 7Z',
                '#4c3a70',
            )
            shape(
                'M2.800 12.600Q5.400 11 8 12.600T13.200 12.400Q13.600 17.400 8 17.400Q2.600 17.400 2.800 12.600Z',
                '#8ed83c',
                '#8ed83c',
                0.3,
            )
            shape('M5.400 1.200H10.600V4.600H5.400Z', '#a8744c')
            line('M3.600 11Q4 9.400 6 8.600', '#c9b4f0', 1)
            disc(8, 13, 2.2, M.boneHi)
            disc(7.2, 13, 0.4, M.ink)
            disc(8.9, 13, 0.4, M.ink)
        },
    ],
    rocket: [
        26,
        18,
        ({ shape, line, disc }) => {
            shape(
                'M9 9Q4 5 1 7.600Q3 8.400 2.400 9.600Q3.400 11.600 1.400 12.600Q6 13.400 9 10Z',
                '#ff8a34',
            )
            shape('M7 5H12V13H7Z', M.steelDark)
            shape('M11.600 6L20 1.200V16.800L11.600 12Z', '#3b3644')
            line('M13.400 6.400L19 3.400', '#8a8298', 1)
            shape('M20 1Q24 9 20 17Q17.400 9 20 1Z', '#191520')
            disc(20.6, 9, 2, M.bone)
        },
    ],
    plasma: [
        20,
        15,
        ({ shape, line }) => {
            shape('M1.600 2.400H18.400V12.800H1.600Z', '#fbf4e8')
            line('M2.200 3L10 8.200L17.800 3', '#b9a792', 0.9)
            shape(
                'M10 11Q6.400 8.400 7 6.400Q8 4.800 9.400 5.600L10 6.400L10.600 5.600Q12.200 4.800 13 6.400Q13.400 8.400 10 11Z',
                '#c8263e',
                M.ink,
                0.6,
            )
        },
    ],
    bfg: [
        46,
        32,
        ({ shape, line, disc }) => {
            shape(
                'M23 3Q12 -.6 5 6Q9 6.600 9.600 9Q4 9.400 1 14Q6 13.400 8 15.600Q3 18 2.400 22.600Q7 20 9.400 21.400Q8 26 10 30Q14 25.400 18 27.400Q28 31 34 26L36 6Z',
                '#e2402c',
            )
            shape(
                'M24 6Q15 4 10.800 8Q14 9 13.600 11.200Q9.400 12 8 15Q12.400 15 12.600 17.600Q9.600 20 10.400 23.600Q14 21 17 22.800Q26 27 32 23L33 8Z',
                '#ffb04a',
                '#ffb04a',
                0.3,
            )
            line(circle(29, 16, 8), '#ffe2a0', 1)
            winged({ shape, line, disc }, 29, 16, 1.7)
        },
    ],
})
