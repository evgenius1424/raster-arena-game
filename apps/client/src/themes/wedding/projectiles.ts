import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { W } from './palette'
import { drone, mirrorBall } from './weapons'

export const weddingProjectile = collection<ProjectileKind>(W.ink, {
    grenade: [
        16,
        16,
        ({ shape, line, disc }) => {
            disc(8, 8, 6.8, '#d9964e')
            shape(
                'M2.4 8Q2 2.6 8 2.4Q14 2.6 13.6 8Q14 11 11.6 11.4Q10 14 8 12.6Q5.4 14 4.4 11.4Q2.2 11 2.4 8Z',
                W.pink,
                '#b8456f',
                0.6,
            )
            line('M4.6 6Q5.4 4.2 7.6 4', W.pinkHi, 1.1)
            for (const [x, y, color] of [
                [10.6, 4.8, W.white],
                [12, 8, W.marigold],
                [4.6, 9.4, W.aqua],
                [10, 11.2, W.white],
                [6.4, 11, W.marigold],
            ] as const)
                line(`M${x} ${y}l.9 .7`, color, 1)
            disc(8, 8, 2.1, '#5b3650')
        },
    ],
    rocket: [28, 15, (pen) => drone(pen, 14, 8.6, 0.92)],
    plasma: [
        16,
        14,
        ({ shape, disc, line }) => {
            shape('M1.6 1.4H14.4V12.6H1.6Z', W.white)
            shape('M3 2.6H13V9.4H3Z', '#8a78dc', '#5f4fa8', 0.5)
            shape('M3.4 9.2V8Q5.6 5.4 8 8Q10.4 5.4 12.6 8V9.2Z', '#4b3a86', '#4b3a86', 0.2)
            disc(5.8, 5.6, 1.3, W.skinDeep, W.skinDeep)
            disc(10.2, 5.4, 1.3, W.skinPale, W.skinPale)
            line('M11.4 11H12.4', W.pink, 1)
        },
    ],
    bfg: [36, 36, (pen) => mirrorBall(pen, 18, 18, 16.4)],
})
