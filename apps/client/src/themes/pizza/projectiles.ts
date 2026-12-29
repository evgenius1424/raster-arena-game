import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { circle, margherita } from './draw'
import { C } from './palette'
import { pineapple } from './weapons'

export const pizzaProjectile = collection<ProjectileKind>(C.ink, {
    grenade: [18, 24, (pen) => pineapple(pen, 9, 14)],
    rocket: [
        36,
        17,
        ({ shape, line, disc }) => {
            shape(
                'M11 5.4Q5 1.4 .8 4.6Q4 5.6 3 8Q.6 9.6 1.4 12.6Q6 14.4 11 11.4Z',
                '#ff9a3a',
                '#c23a1f',
                0.6,
            )
            shape('M11 6.6Q7 5 4.6 6.6Q6.6 8 4.8 10.4Q8 11.6 11 10.2Z', '#fff0a8', '#ffcf5a', 0.4)
            shape(
                'M11 3.4Q21 1.4 28 4.8Q32.6 7 35 12.4Q30.6 10.6 26 12.4Q18 15.4 11 13Q9.6 8 11 3.4Z',
                '#d63a22',
            )
            line('M13.4 5.4Q21 3.6 27.6 6.8', '#ffb49a', 1.5)
            line('M13 11.6Q19 13 26 10.6', '#8f1d12', 1.2)
            shape(
                'M12.8 2.6Q8.6 3 7.6 6L9.8 8.2L7.6 10.6Q9 13.6 12.8 14Q14.6 11 13.4 8.4Q14.8 5.4 12.8 2.6Z',
                C.basil,
                C.ink,
                0.8,
            )
            line('M10 5.4L12 8.2L10 11', C.basilHi, 0.8)
            disc(28.6, 7.6, 0.6, '#ffd8c4', '#ffd8c4')
        },
    ],
    plasma: [
        15,
        15,
        ({ shape, line, disc }) => {
            shape(circle(7.5, 7.5, 6.2), '#c43d27')
            line(circle(7.5, 7.5, 5.2), '#8f2318', 1)
            line('M3.4 6Q4.4 3.2 7.4 2.8', '#ffb08c', 1.2)
            for (const [x, y, r] of [
                [6, 6, 0.9],
                [9.4, 5.6, 0.7],
                [9, 9.4, 1],
                [5.4, 9.4, 0.7],
                [7.4, 7.8, 0.5],
            ] as const)
                disc(x, y, r, '#f6c4a4', '#f6c4a4')
        },
    ],
    bfg: [
        44,
        34,
        ({ shape, canvas }) => {
            const ctx = canvas.getContext('2d')!
            for (const [y, long, sag] of [
                [6, 13, -1.6],
                [12, 16, 1],
                [18.4, 17, -1],
                [26.6, 13.4, 1.6],
            ] as const)
                shape(
                    `M22 ${y - 3.4}Q${20 - long * 0.5} ${y - 1.6 + sag} ${18 - long} ${y + sag}Q${20 - long * 0.5} ${y + 1.4 + sag} 22 ${y + 3.4}Z`,
                    C.cheese,
                    '#b5762c',
                    0.7,
                )
            margherita(ctx, 27, 17)
        },
    ],
})
