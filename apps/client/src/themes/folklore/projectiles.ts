import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { P } from './palette'
import { bun } from './weapons'

export const folkloreProjectile = collection<ProjectileKind>(P.ink, {
    grenade: [15, 15, (pen) => bun(pen, 7.5, 7.5, 6.6)],
    rocket: [
        28,
        15,
        ({ shape, line, disc }) => {
            shape(
                'M20 1.4Q11 0.6 1 4.6Q6 5.6 8 6.4Q4 7.4 1.6 10Q7 9.6 9.4 10Q8 11.6 7 14Q13 12.4 20 13.6Z',
                '#d8402c',
                '#7a1c18',
                0.8,
            )
            shape(
                'M20 3.4Q13 3 7 6.4Q12 7 13 7.6Q10.6 9 10 11Q15 10.6 20 11.6Z',
                '#ff9a2e',
                '#ff9a2e',
                0,
            )
            disc(20.4, 7.5, 6, '#ffbf45', '#d8402c')
            disc(21.4, 7.5, 3.6, '#fff2b0', '#fff2b0')
            line('M13 5.4H17M12.4 9.6H16', '#ffe08a', 0.9)
        },
    ],
    plasma: [
        15,
        15,
        ({ line, disc }) => {
            disc(7.5, 7.5, 6, '#1b7f8c', '#8ff5ea')
            line('M6 10.4V4.4Q9 4 10.4 5.6', '#eafff8', 1.3)
            disc(5, 10.4, 1.5, '#eafff8', '#eafff8')
        },
    ],
    bfg: [
        36,
        30,
        ({ shape, line, disc }) => {
            for (const [path, color] of [
                ['M17 16Q8 13 1 17Q8 21 17 19Z', '#e2571f'],
                ['M17 17Q10 20 5 27Q13 25 19 20Z', '#f2992c'],
                ['M17 14Q10 9 3.4 8.4Q8 14 17 17Z', '#c9341f'],
            ] as const)
                shape(path, color, P.ink, 0.8)
            for (const [x, y] of [
                [4.6, 17],
                [8.4, 23.6],
                [7, 10.6],
            ] as const)
                disc(x, y, 1.3, P.tealHi, P.teal)
            shape('M20 15Q14 5 17 0.8Q24 3 26 13Z', '#f2992c', P.ink, 0.8)
            shape('M20 18Q15 25 18 29.2Q25 27 26 18Z', '#e2571f', P.ink, 0.8)
            line('M18.6 3.6Q19 9 22.4 13M19.6 26.6Q20.6 22 23 19', P.goldHi, 0.9)
            shape(
                'M14 16Q20 11.4 26 12.6Q31.4 12 31.8 15L35.2 16.4L31.6 17.8Q28 21 21 20Q16.6 19 14 16Z',
                '#ffb53c',
            )
            line('M18 16.4Q22 18.4 27 16.8', '#fff0b4', 1.2)
            disc(29.4, 15, 0.9, P.ink, P.ink)
        },
    ],
})
