import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { S } from './palette'
import { star } from './weapons'

export const sakuraProjectile = collection<ProjectileKind>(S.ink, {
    grenade: [
        15,
        16,
        ({ line, disc }) => {
            disc(7.5, 9, 6, '#8b4a3c')
            line('M4 7Q5.4 4.6 8 4.4', '#e0a080', 1.2)
            line('M2 10.4Q7.5 13.4 13 10.4M3 6.6Q7.5 9.4 12 6.6', S.straw, 1.3)
            line('M9 3.4Q9.6 1.6 12 1.4', S.strawDark, 1.4)
            disc(12.2, 1.8, 1.2, '#ffe08a', '#ff8a3a')
        },
    ],
    rocket: [
        26,
        11,
        ({ shape, line }) => {
            line('M2 5.5H20', S.ink, 2.6)
            line('M2 5.5H20', S.woodHi, 1.3)
            shape('M1 5.5L3 2H8L6 5.5L8 9H3Z', S.paper, S.ink, 0.8)
            line('M3.6 5.5L5.4 3.2M3.6 5.5L5.4 7.8', S.lacquer, 0.9)
            shape('M13 2.6H19V8.4H13Z', S.lacquer)
            line('M14.6 3V8M17.4 3V8', S.gold, 1)
            shape('M19 2.4L25.4 5.5L19 8.6L20.4 5.5Z', S.steelHi)
        },
    ],
    plasma: [14, 14, (pen) => star(pen, 7, 7, 6.2)],
    bfg: [
        28,
        28,
        ({ shape, line, disc }) => {
            disc(14, 14, 8, '#b06cf2', '#5a2c9c')
            disc(14, 14, 5.4, '#dcb4ff', '#dcb4ff')
            disc(12.4, 12, 2.2, '#ffffff', '#ffffff')
            const coil =
                'M3 20Q-0.6 10 7 5Q15 0.6 22 5.4Q28.6 11 24.6 19Q21 25.6 13 25.4Q8.6 25 7.4 22'
            line(coil, S.ink, 3.8)
            line(coil, S.gold, 2.4)
            line('M5 9Q8 4.6 13 3.8M25 12Q25.6 17 22 21', S.goldHi, 0.9)
            shape('M10.6 26.6L6 25.4L3 21.6L4.6 20L7.4 20.6L9 18.6L10.6 22Z', S.goldHi, S.ink, 0.8)
            disc(7.2, 22.6, 0.6, S.lacquer, S.lacquer)
        },
    ],
})
