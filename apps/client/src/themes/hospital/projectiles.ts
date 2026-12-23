import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { H } from './palette'

export const hospitalProjectile = collection<ProjectileKind>(H.ink, {
    grenade: [
        17,
        16,
        ({ shape, line, disc }) => {
            shape(
                'M2.6 14.4Q1 14.4 1.4 12L3.4 4Q4 1.6 8.5 1.6T13.6 4L15.6 12Q16 14.4 14.4 14.4Z',
                '#7bdc55',
            )
            line('M4.8 5.4Q5.2 3.6 8 3.6', '#e6ffc8', 1.5)
            line('M3.4 12.4H13.6', '#4aa53c', 1.2)
            disc(9, 8.6, 2, H.red, '#a5333c')
        },
    ],
    rocket: [
        30,
        15,
        ({ shape, line }) => {
            shape('M6 1.6H20Q28.6 2 28.6 7.5Q28.6 13 20 13.4H6Q4 7.5 6 1.6Z', H.oxygen)
            line('M7 3.6H20Q24.4 4 26 6.4', H.oxygenHi, 1.6)
            shape('M10.4 1.6H18.4V13.4H10.4Z', H.cream, H.ink, 0.7)
            line('M14.4 4.4Q17 4.4 17 7.5T14.4 10.6T11.8 7.5T14.4 4.4', H.ink, 1)
            shape('M1.6 5H6V10H1.6Z', H.amber)
            line('M1.4 2.6V12.4', H.red, 1.5)
        },
    ],
    plasma: [
        18,
        11,
        ({ shape, line }) => {
            shape('M9 1.4H12.6Q16.6 1.8 16.6 5.5T12.6 9.6H9Z', '#7ff0c8')
            shape('M9 1.4H5.4Q1.4 1.8 1.4 5.5T5.4 9.6H9Z', '#ffffff')
            line('M5 3.6H13', '#ffffff', 1.3)
        },
    ],
    bfg: [
        36,
        34,
        ({ shape, line, disc }) => {
            shape(
                'M4 9L9 3L18 1.4L27 3.6L33 10L34.4 18L31 27L23 32L13 32.6L5 27L1.6 18Z',
                '#fffbea',
            )
            line(
                'M9 3L14 11L4 9M14 11L25 9L27 3.6M25 9L33 10M14 11L10 21L1.6 18M10 21L13 32.6M10 21L23 24L31 27M23 24L25 9M23 24L23 32',
                '#c3bca0',
                0.9,
            )
            line('M16 13H22.6M15.6 15.6H22M15 18.2H20.6', '#8c9a94', 1)
            line('M27 13L30.4 14M26.6 16L30 17M5.6 13L8.6 15', '#8c9a94', 0.9)
            line('M13 24.6L20.4 27', H.red, 1.8)
            disc(18, 6, 2.7, H.red)
            line('M19.2 5Q17.4 4.2 17.2 5.2T18.8 6.4T17 7.2M18.1 4V8', '#ffffff', 0.7)
        },
    ],
})
