import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { O } from './palette'

export const officeProjectile = collection<ProjectileKind>(O.ink, {
    grenade: [
        18,
        16,
        ({ shape, line }) => {
            shape('M1.6 14.6Q1 6 4.6 3Q9 .4 13.4 3Q17 6 16.4 14.6Q9 16 1.6 14.6Z', O.jelly)
            shape('M6 5.4L12.4 4.6L13.2 12L6.8 12.8Z', '#3d6a56', '#2c5444', 0.7)
            line('M7.4 6.8L11.4 6.4', '#d6ffd0', 1.3)
            line('M7.8 9.2h.6M9.8 9h.6M11.6 8.8h.4M8 11.2h.6M10 11h.6', '#d6ffd0', 1)
            line('M3.4 11Q3 6.4 5.4 4.6', O.jellyHi, 1.4)
        },
    ],
    rocket: [
        28,
        16,
        ({ shape, line, disc }) => {
            shape(
                'M1.6 3Q2 1.2 4 1H17Q20.4 1.4 21.6 5L26.4 5.6V10.4L21.6 11Q20.4 14.6 17 15H4Q2 14.8 1.6 13Z',
                O.water,
            )
            line('M8 1.2V14.8M13 1.2V14.8', O.waterDark, 0.9)
            line('M3.8 3.2H16.4Q18.6 3.6 19.6 5.4', O.waterHi, 1.6)
            line('M3 9Q8 7 12 9T21 8.4', '#ffffff', 0.9)
            shape('M24.4 5H27V11H24.4Z', '#f4f8fb', O.ink, 0.8)
            disc(5.4, 11.6, 1, O.waterHi, '#ffffff')
            disc(10.4, 12, 0.8, O.waterHi, '#ffffff')
        },
    ],
    plasma: [
        15,
        15,
        ({ shape, line }) => {
            shape('M1.6 3L12.4 1.4L13.8 9.6L9.6 13.4L3 13Z', O.note)
            shape('M13.8 9.6L9.6 13.4L9.4 10Z', '#d8b03a', O.ink, 0.7)
            line('M4 5.4L10.6 4.4M4.4 7.8L10 7M4.8 10.2L7.4 9.8', '#8a6a28', 0.9)
        },
    ],
    bfg: [
        36,
        34,
        ({ shape, line }) => {
            shape(
                'M6 8L12 2.4L20 3.6L27 2L33 10L31.6 17L34 24L26 31.6L18 30L10 32L3 24.6L4.6 17Z',
                O.paper,
            )
            shape('M12 2.4L20 3.6L17 12L6 8Z', '#ffffff', O.paperDark, 0.6)
            shape('M17 12L31.6 17L24 21L14 20Z', '#e8e0d0', O.paperDark, 0.6)
            shape('M4.6 17L14 20L10 32L3 24.6Z', '#ded4c2', O.paperDark, 0.6)
            shape('M24 21L34 24L26 31.6L18 30Z', '#d3c8b4', O.paperDark, 0.6)
            line('M17 12L14 20M24 21L18 30M27 2L20 3.6M17 12L33 10', O.paperDark, 1)
            line('M20 14.6L27 16.6M21 17L25.4 18.2M9 5.8L14 7.4M8.4 23L10.6 25.6', '#6a7a8c', 1.1)
            line(
                'M6 8L12 2.4L20 3.6L27 2L33 10L31.6 17L34 24L26 31.6L18 30L10 32L3 24.6L4.6 17Z',
                O.ink,
                1.2,
            )
        },
    ],
})
