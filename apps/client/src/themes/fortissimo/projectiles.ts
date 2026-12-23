import { collection } from '../illustration'
import type { ProjectileKind } from '../types'
import { F } from './palette'

export const fortissimoProjectile = collection<ProjectileKind>(F.ink, {
    grenade: [
        15,
        16,
        ({ shape, line }) => {
            shape('M4.6 1H10.4L13.6 14.6H1.4Z', F.walnutHi)
            shape('M5.8 3.4H9.2L11 11.4H4Z', F.ivory, F.ink, 0.6)
            line('M7.5 11L10.6 2.6', F.ink, 1.9)
            line('M7.5 11L10.6 2.6', F.brass, 1)
            line('M1.6 13.4H13.4', F.brassHi, 1)
        },
    ],
    rocket: [
        28,
        15,
        ({ shape, line, disc }) => {
            shape(
                'M2 2.6Q6 7.5 2 12.4Q10 12.6 15 13Q24 12.6 27 7.5Q24 2.4 15 2Q10 2.4 2 2.6Z',
                F.brass,
            )
            line('M6 4.4Q15 3.2 22 5', F.brassHi, 1.5)
            line('M8 2.8V12.2M10.4 2.6V12.4', F.brassDark, 1)
            line('M14 5.4Q18 4 18.4 7Q18.4 9.6 14.6 11', F.ink, 1.5)
            disc(14.6, 6.4, 0.9, F.ink, F.ink)
            disc(21, 6, 0.6, F.ink, F.ink)
            disc(21, 8.6, 0.6, F.ink, F.ink)
        },
    ],
    plasma: [
        16,
        15,
        ({ line, disc }) => {
            line('M5.4 11V3.4L13 2V9.6', F.ink, 3.4)
            disc(3.8, 11.2, 2.6, '#ffe08a')
            disc(11.4, 9.8, 2.6, '#ffe08a')
            line('M5.4 11V3.6L13 2.2V9.6', '#fff3c4', 1.9)
        },
    ],
    bfg: [
        38,
        30,
        ({ shape, line }) => {
            line('M7 18V28M30 18V28M18 19V27', F.ink, 3.6)
            line('M7 18V27M30 18V27M18 19V26', '#5b4756', 1.4)
            shape('M4 12Q5 1.4 17 1.2Q25 1.6 27 7L34 9.6L30 13Z', '#4a3846')
            line('M7 10Q8.6 3.6 17 3.2Q23 3.6 25 8', F.brass, 1)
            shape('M3 11.4H35V20H3Z', '#2f222e')
            line('M4.4 13H33.6', '#8d6f86', 1.1)
            shape('M4 15.4H34V19.4H4Z', F.ivory, F.ink, 0.7)
            for (let x = 6.4; x < 33; x += 2.6) line(`M${x} 15.4V19.4`, '#8a7670', 0.5)
            for (const x of [7.7, 10.3, 15.5, 18.1, 20.7, 25.9, 28.5])
                line(`M${x} 15.6V17.4`, F.ink, 1.5)
        },
    ],
})
