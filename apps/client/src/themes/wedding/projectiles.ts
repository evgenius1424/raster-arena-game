import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { W } from './palette'
import { dove, rose, tier } from './weapons'

export const weddingProjectile = collection<ProjectileKind>(W.ink, {
    grenade: [
        16,
        15,
        ({ shape, line }) => {
            shape('M2 13V5Q1 1.4 5 2Q8 0.4 11 2Q15 1.4 14 5V13Q8 14.6 2 13Z', '#d9964e')
            shape('M4 11.4V5.4Q8 3.4 12 5.4V11.4Q8 12.6 4 11.4Z', '#ffd999', '#b8783a', 0.7)
            line('M6 7L7.4 8.4M9.4 9.4L10.4 8', '#c98a48', 1)
        },
    ],
    rocket: [
        28,
        15,
        ({ shape, line }) => {
            shape('M2 2.6Q0.8 7.5 2 12.4H13Q17 12 19.4 10H25V5H19.4Q17 3 13 2.6Z', W.glass)
            shape('M18.8 5H25V10H18.8Z', W.gold, W.ink, 0.8)
            shape('M24.4 4.2H27V10.8H24.4Z', '#d9ab74', W.ink, 0.8)
            shape('M5 3H11.6V12H5Z', W.white, W.ink, 0.7)
            line('M6.6 5.6H10M6.6 9.6H10', W.gold, 1)
            line('M12.6 4.4Q15.4 4.6 17.4 6', W.glassHi, 1.2)
        },
    ],
    plasma: [18, 15, ({ shape, line, disc }) => dove(shape, line, disc, 9, 9.2, 0.66)],
    bfg: [
        36,
        36,
        (pen) => {
            const { shape, disc } = pen
            shape('M2 31H34V34H2Z', W.gold)
            tier(pen, 4, 21, 28, 10)
            tier(pen, 8.6, 12, 18.8, 9)
            tier(pen, 13, 4.6, 10, 7.4)
            for (const x of [8.6, 18, 27.4]) rose(pen, x, 28, 2.1, W.rose)
            disc(18, 3.2, 1.9, W.red)
        },
    ],
})
