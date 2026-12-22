import type { ProjectileKind } from '../types'
import { collection } from '../illustration'
import { ink, rim, brass } from './draw'

export const noirProjectile = collection<ProjectileKind>(ink, {
    grenade: [
        10,
        17,
        (p) => {
            p.shape('M2 9L4 7V5H6V7L8 9V16H2Z', '#30493b')
            p.line('M3 11H7', brass, 2)
            p.shape('M4 6Q1 4 2 1L5 3L7 1L6 6Z', '#ff5923', '#873017')
            p.line('M5 5L4 3', '#ffec80')
        },
    ],
    rocket: [
        19,
        10,
        (p) => {
            p.shape('M1 1L7 3H14L18 5L14 7H7L1 9L3 5Z', '#ff7820')
            p.line('M8 3V7M11 3V7', ink)
            p.line('M12 4H15', rim)
        },
    ],
    plasma: [
        10,
        8,
        (p) => {
            p.line('M1 3V5M2 4H5', ink, 2)
            p.disc(6, 4, 3.3, '#8bdcff', '#194274')
            p.line('M5 4L6 2L7 5', '#ffffff', 1.3)
        },
    ],
    bfg: [
        20,
        20,
        (p) => {
            p.disc(10, 10, 9, '#104433')
            p.disc(10, 10, 7, '#36d779', '#81ffbd')
            p.line('M2 11L9 5L7 11L13 8L10 16L18 9', '#edfff6', 1.6)
        },
    ],
})
