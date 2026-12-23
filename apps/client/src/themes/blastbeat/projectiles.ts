import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { circle } from './draw'
import { M } from './palette'
import { winged } from './weapons'

export const metalProjectile = collection<ProjectileKind>(M.ink, {
    grenade: [
        14,
        18,
        ({ shape, line }) => {
            shape('M3 3H11L12.400 5V14L11 16H3L1.600 14V5Z', '#23202b')
            shape('M2.800 1.400H11.200L11 3.200H3Z', M.steelHi)
            shape('M3 15.400H11L10.400 17H3.600Z', M.steel)
            shape('M8 4.600L4.400 9.400H6.600L5.400 13.800L10 8.400H7.400Z', M.acid, M.ink, 0.6)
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
        14,
        16,
        ({ shape, line, disc }) => {
            line('M8 12V2.400Q11.600 3.600 11.400 7.400', M.ink, 3.2)
            line('M8 12V2.400Q11.600 3.600 11.400 7.400', '#e2b0ff', 1.6)
            shape(
                'M8.800 11.800Q8.800 14.600 5.400 14.600Q2 14.200 2.400 11.800Q3 9.600 5.800 9.600Q8.800 9.800 8.800 11.800Z',
                '#e2b0ff',
            )
            disc(4.8, 11.6, 0.5, '#ffffff', '#ffffff')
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
