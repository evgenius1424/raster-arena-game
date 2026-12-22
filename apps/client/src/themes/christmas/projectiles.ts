import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { X } from './palette'

export const christmasProjectile = collection<ProjectileKind>(X.ink, {
    grenade: [
        15,
        16,
        ({ shape, line }) => {
            shape('M2 5H13V14H2Z', X.green)
            shape('M1 4H14V7H1Z', '#46b87c', X.ink, 0.8)
            line('M7.5 4V14M2 10H13', X.gold, 1.8)
            shape('M7.5 4Q3 4 4 1.4Q7 1 7.5 4Q8 1 11 1.4Q12 4 7.5 4Z', X.goldHi, X.ink, 0.7)
        },
    ],
    rocket: [
        22,
        11,
        ({ shape, line }) => {
            line('M1 8.6H12', X.woodHi, 1.4)
            shape('M3 3H15V8H3Z', X.red)
            shape('M15 2L21 5.5L15 9Z', X.gold)
            line('M6 3.4L8 7.6M10 3.4L12 7.6', X.snow, 1.6)
            line('M4 3.6H14', '#ffb3b0', 0.7)
        },
    ],
    plasma: [
        10,
        10,
        ({ disc, line }) => {
            disc(5, 5, 3.9, X.snow, '#2e5f96')
            line('M3.4 6.8Q5 8 7 6.4', X.snowShade, 1.4)
            line('M3.6 3.6L4.6 2.9', '#ffffff', 1.2)
        },
    ],
    bfg: [
        26,
        26,
        ({ shape, line, disc }) => {
            shape(
                'M13 1L16 9.4L24.6 8.6L18 14L21.6 23L13 18L4.4 23L8 14L1.4 8.6L10 9.4Z',
                X.gold,
                '#7a4312',
                1.2,
            )
            line('M13 4L14.6 10.6L21 10.4', '#fffbe0', 1.2)
            disc(13, 13, 3.4, '#fffde8', '#ffe28a')
        },
    ],
})
