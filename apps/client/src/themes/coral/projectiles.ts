import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { circle } from './draw'
import { C } from './palette'
import { gaze, urchin } from './weapons'

export const coralProjectile = collection<ProjectileKind>(C.ink, {
    grenade: [17, 17, (pen) => urchin(pen, 8.5, 8.5, 7.6)],
    rocket: [
        34,
        17,
        ({ shape, line, disc }) => {
            const blue = '#4a6f96'
            shape('M5.6 8.4L.8 2Q6 3 8.4 7.2ZM5.6 8.6L.8 15Q6 14 8.4 9.8Z', blue)
            shape('M12 5Q13 .8 18 .8Q16.6 3 18 5Z', blue)
            shape(
                'M5 8.5Q11 3.6 18 4Q23 4.4 25 7.6L33.4 8.6L25 9.8Q22 13.4 16 13.2Q10 12.8 5 8.5Z',
                blue,
            )
            shape('M7 9.6Q15 11.4 25 9.8Q22 13.4 16 13.2Q10.6 12.8 7 9.6Z', '#c3d3d3', C.ink, 0.6)
            line('M9 7Q14 5 19 5.6', '#a9c3d3', 1.1)
            line('M25.6 8.6H32', '#ffffff', 0.7)
            gaze(disc, 21.4, 7.4, 0.98)
        },
    ],
    plasma: [
        15,
        15,
        ({ shape, line, disc }) => {
            shape(circle(7.5, 7.5, 6), '#7fc9ccb0', '#e9f7f0', 1.3)
            line('M3.8 7Q4.2 4.4 6.6 3.7', '#ffffff', 1.5)
            line('M11 9Q10.2 11 8.2 11.5', '#d99ab0', 1.1)
            disc(10.2, 5, 0.6, '#ffffff', '#ffffff')
        },
    ],
    bfg: [
        40,
        32,
        ({ shape, line }) => {
            const hide = '#84496c'
            for (const path of [
                'M23 7Q15 1 10 5Q6 8 2.6 3.6',
                'M20 11Q12 7.4 8 11Q5 13.4 1.8 10.6',
                'M19 16Q12 14 8.4 17Q5 19.4 2 17.4',
                'M20 20Q12 19 8.4 23Q5.6 26 3 23.6',
                'M23 24.6Q16 26 12 28.6Q8.6 30.6 5 28.6',
            ]) {
                line(path, C.ink, 3.8)
                line(path, hide, 2.6)
                line(path, '#d3a09c', 0.5)
            }
            shape(
                'M18 7.4Q23 2 30 3.6Q38.4 6.4 38.6 16Q38.4 25.6 30 28.4Q23 30 18 24.6Q15 16 18 7.4Z',
                hide,
                C.ink,
                0.9,
            )
            line('M22.6 7.4Q27 4.8 32 6.6', '#d3a09c', 1)
            line(
                'M22 11h.1M25 8.6h.1M21 18h.1M24 23.4h.1M29 25.6h.1M33.6 23h.1M35.6 11h.1M29.4 8h.1',
                '#4a2440',
                1.2,
            )
            shape('M23.4 16.6Q28.6 10.6 35.4 14.6Q31 21.6 23.4 16.6Z', '#e6b84e', C.ink, 0.8)
            line('M26.6 16.2H32.6', C.ink, 1.4)
            line('M22 14Q28 7.8 36 12', '#4a2440', 1.2)
        },
    ],
})
