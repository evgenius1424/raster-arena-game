import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { circle } from './draw'
import { C } from './palette'

export const pizzaItem = collection<ItemId>(C.ink, {
    health5: [
        15,
        16,
        (pen) => {
            const { shape, line } = pen
            shape(circle(7.5, 9, 6), '#e2432a')
            line('M3.6 8.4Q4.2 5.4 6.8 4.6', '#ffc0a4', 1.4)
            shape(
                'M7.5 4.6Q5 6.4 2.6 4.8Q4.8 4 5.4 2.8L7 3.4L7.6 .8L8.8 3.2L10.6 2.6Q10.8 4 12.6 4.6Q10 6.4 7.5 4.6Z',
                C.basil,
                C.ink,
                0.7,
            )
        },
    ],
    health25: [
        21,
        19,
        (pen) => {
            const { shape, line } = pen
            line('M15.4 7.4Q20.4 6.8 19.4 10.6Q18.4 13.4 14.6 13', C.ink, 3)
            line('M15.4 7.4Q20.4 6.8 19.4 10.6Q18.4 13.4 14.6 13', C.linen, 1.4)
            shape('M1 15.4H17Q16 18.2 13.4 18.2H4.6Q2 18.2 1 15.4Z', C.linenDark)
            shape('M2.4 5.4H16Q16.4 13.4 12.4 16H6Q2 13.4 2.4 5.4Z', C.linen)
            shape('M3.4 5Q9.2 3.4 15 5Q14.6 6.8 9.2 6.8Q3.8 6.8 3.4 5Z', '#5a2f1c', C.ink, 0.7)
            line('M5 5.2Q8 4.4 11 4.8', '#d9a066', 0.8)
            line('M6.4 2.8Q5.4 1.8 6.6 .8M10.6 2.8Q9.6 1.8 10.8 .8', '#fff4e0', 0.8)
            cross(pen, 9.2, 11, 2.9)
        },
    ],
    health50: [
        25,
        24,
        (pen) => {
            const { shape, line, disc } = pen
            shape(
                'M2 6.4Q12.5 1.6 23 6.4L18.4 14Q18.2 17.4 17 17.2Q15.8 16.8 16.4 15.4L12.8 22.4L7.6 14Q7.4 16.6 6.2 16.2Q5 15.6 5.8 11.6Z',
                '#ffd884',
            )
            shape(
                'M1 7.6Q-.2 4.4 3.4 3.4Q12.5 -1.4 21.6 3.4Q25.2 4.4 24 7.6Q22.6 9 20.4 8Q12.5 5.2 4.6 8Q2.4 9 1 7.6Z',
                C.crust,
            )
            line('M4 5Q12.5 1.2 21 5', C.crustHi, 1.1)
            disc(6.6, 10.4, 1.7, '#c43d27')
            disc(18.4, 10.6, 1.7, '#c43d27')
            cross(pen, 12.6, 12.4, 3.1)
        },
    ],
    health100: [
        33,
        33,
        (pen) => {
            const { shape, line, disc } = pen
            const [x, y] = [16.5, 16.5]
            shape(circle(x, y, 15.4), C.crust)
            line(circle(x, y, 14), C.crustHi, 1.6)
            for (const a of [0.4, 1.3, 2.4, 3.3, 4.4, 5.6])
                disc(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 1.1, '#6b3417', '#6b3417')
            shape(circle(x, y, 12), C.sauce, '#7c1d14', 0.6)
            shape(circle(x, y, 11.1), '#ffd884', '#e8a74a', 0.6)
            for (let i = 0; i < 6; i++) {
                const a = i * 1.047 + 0.52
                disc(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 2.4, '#c43d27')
            }
            for (const a of [0, 2.1, 4.2]) {
                const [px, py] = [x + Math.cos(a) * 7.8, y + Math.sin(a) * 7.8]
                shape(
                    `M${px - 2.2} ${py}Q${px} ${py - 2.2} ${px + 2.2} ${py}Q${px} ${py + 2} ${px - 2.2} ${py}Z`,
                    C.basil,
                    C.basilDark,
                    0.5,
                )
            }
            cross(pen, x, y, 4)
        },
    ],
    armor50: [
        27,
        22,
        ({ shape, line, disc }) => {
            shape('M1 11.4H26Q24.6 15 21.6 15H5.4Q2.4 15 1 11.4Z', C.steelDark)
            shape('M4 12Q4.6 2.6 13.5 2.4Q22.4 2.6 23 12Z', C.steel, C.ink)
            line('M6.4 10Q7.4 5 12 4.2', '#ffffff', 1.3)
            for (let row = 0; row < 3; row++)
                for (let col = 0; col < 6 - row; col++)
                    disc(7.4 + row * 1.2 + col * 2.6, 10.4 - row * 2.6, 0.55, C.ink, C.ink)
            line('M1.8 12.4H25.2', C.steelHi, 0.9)
            shape('M7.4 15H19.6L18.4 18.6H8.6Z', C.steelDark, C.ink, 0.8)
            shape('M10.6 2.6Q10.8 .6 13.5 .6Q16.2 .6 16.4 2.6Z', C.brass, C.ink, 0.7)
        },
    ],
    armor100: [
        29,
        29,
        ({ shape, line, disc }) => {
            shape(
                'M9 2.4Q14.5 6.4 20 2.4L27.4 5.6L25.8 13L23.6 12.4L24 25.6Q14.5 29.4 5 25.6L5.4 12.4L3.2 13L1.6 5.6Z',
                '#d84a34',
            )
            line('M4 6.6L4.6 10.6', '#ffb49a', 1)
            shape(
                'M10.4 7.4H18.6L18.8 12Q21 13 22 16L21.6 25.6Q14.5 28 7.4 25.6L7 16Q8 13 10.2 12Z',
                C.linen,
            )
            line('M10.4 7.4L9.4 3M18.6 7.4L19.6 3', C.linen, 1.7)
            line('M8 16Q14.5 18.4 21 16', C.linenDark, 0.8)
            shape('M10.4 18.6H18.6V23Q14.5 25 10.4 23Z', '#fffaf0', C.linenDark, 0.8)
            shape('M12.2 19.6H16.8L14.5 23.2Z', '#ffd884', C.sauceDark, 0.6)
            disc(14, 20.8, 0.5, '#c43d27', '#c43d27')
            line('M11.6 9H17.4', C.brass, 1.4)
        },
    ],
    boost: [
        30,
        27,
        ({ shape, line, disc }) => {
            shape('M2 11Q3 3.4 15 3Q27 3.4 28 11V18.4Q27 25.6 15 26Q3 25.6 2 18.4Z', '#8b3ddc')
            line('M4 19.4Q7 23.6 15 23.8Q21 23.6 24.6 21', '#5a1fa0', 1.4)
            line('M3.6 12.4Q6 17.6 15 17.8', '#c48bff', 1.1)
            shape(
                'M2.4 10.6Q3.4 4 15 3.6Q26.6 4 27.6 10.6Q26.6 17 15 17.2Q3.4 17 2.4 10.6Z',
                '#b26bff',
                C.ink,
                0.8,
            )
            shape('M15 10.6L27.4 8Q29 12.4 27.4 19.6L15 25Z', '#ffcf5e')
            shape('M15 10.6L27.4 8L27.6 10.6Q26.8 15.4 15 17.2Z', '#ffe9a8', C.ink, 0.7)
            line('M6 8.6Q9 5.6 14 5.4', '#f0dcff', 1.4)
            for (const [x, y, r] of [
                [18.6, 20, 1.2],
                [23.4, 15.4, 1.1],
                [24, 19, 0.8],
            ] as const)
                disc(x, y, r, '#c9862c', '#8f5a18')
            shape('M18 17.6Q18.8 20 18.4 22.6', '#00000000', '#ffe9a8', 0.8)
        },
    ],
})

function cross({ line }: Pen, x: number, y: number, r: number) {
    const path = `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`
    line(path, C.ink, r * 1.2)
    line(path, '#ffffff', r * 0.68)
}
