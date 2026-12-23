import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { ballSeams, circle } from './draw'
import { B } from './palette'
import { pom } from './weapons'

export const buzzerProjectile = collection<ProjectileKind>(B.ink, {
    grenade: [
        15,
        15,
        ({ shape, line }) => {
            shape(circle(7.5, 7.5, 6.4), B.orange)
            line('M3 5.8Q4.4 2.8 7.4 2.6', B.orangeHi, 1.3)
            line(ballSeams(7.5, 7.5, 6), B.seam, 0.9)
            line(circle(7.5, 7.5, 6.4), B.ink, 1)
        },
    ],
    rocket: [
        27,
        15,
        ({ shape, line }) => {
            shape('M3 2.6H21Q26 3.6 26 7.5Q26 11.4 21 12.4H3Q1 7.5 3 2.6Z', B.cream)
            line('M5 4H20', '#ffffff', 1.4)
            line('M5 11H20', B.creamDark, 1)
            line('M21 3.6Q18.6 7.5 21 11.4M23 5.4Q21.4 7.5 23 9.6', B.creamDark, 0.8)
            for (const x of [7, 14.6])
                shape(`M${x} 2.2H${x + 2.6}V12.8H${x}Z`, B.orange, B.ink, 0.6)
        },
    ],
    plasma: [
        15,
        15,
        ({ line, disc }) => {
            pom(line, 7.5, 7.5, 6)
            disc(7.5, 7.5, 2.4, '#fff0f6', B.pink)
        },
    ],
    bfg: [
        36,
        32,
        ({ shape, line }) => {
            shape(
                'M20 3Q11 1 4 5Q8 6 9 8Q4 8 0.8 12Q5.4 11.6 7.4 13.6Q3 16 2 20Q6 18 8.4 19Q6 23 7 27Q11 23 14 25Q22 31 28 27L30 6Z',
                '#ff7a24',
            )
            shape(
                'M20 6Q13 5 9.4 7Q12.6 8.4 12.4 10.4Q8.4 11 7 13.6Q11 13.6 11.4 16Q8.4 18.4 8.6 21.4Q12 19.4 14.6 21Q20 27 26 25L28 8Z',
                '#ffc24a',
                '#ffc24a',
                0.3,
            )
            shape(circle(24, 16, 10.4), '#ff8f34')
            line('M16.4 12.6Q18.6 7.6 24 7.2', '#ffe0b0', 1.8)
            line(ballSeams(24, 16, 9.8), '#6a2410', 1.1)
            line(circle(24, 16, 10.4), B.ink, 1)
        },
    ],
})
