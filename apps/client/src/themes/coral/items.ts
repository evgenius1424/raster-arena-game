import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { circle } from './draw'
import { C } from './palette'

export const coralItem = collection<ItemId>(C.ink, {
    health5: [
        15,
        15,
        (pen) => {
            const { shape, line, disc } = pen
            shape(
                'M7.5 .8Q9.4 3.6 9.4 5.2Q12 4.4 14.4 5.8Q12.6 8.2 10.8 9Q12 11.4 11.8 14.2Q9 13.4 7.5 11.4Q6 13.4 3.2 14.2Q3 11.4 4.2 9Q2.4 8.2 .6 5.8Q3 4.4 5.6 5.2Q5.6 3.6 7.5 .8Z',
                '#b9593f',
            )
            line('M7.5 3V7M4 7L7 7.8M11 7L8 7.8M5.4 11.6L7 8.6M9.6 11.6L8 8.6', '#eab891', 1)
            disc(7.5, 7.8, 1, '#ffffff', '#ffffff')
        },
    ],
    health25: [
        17,
        21,
        (pen) => {
            const { shape, line } = pen
            shape('M6.2 1H10.8V4.4H6.2Z', C.woodHi)
            shape(
                'M5.6 4H11.4V6.6Q16 8.6 15.8 13.4Q15.4 19.8 8.5 19.8Q1.6 19.8 1.2 13.4Q1 8.6 5.6 6.6Z',
                '#3d9484',
            )
            line('M3.6 13Q3.8 10 6.4 8.6', '#b9e0d0', 1.5)
            line('M5 5.2H12', C.sandHi, 1.4)
            cross(pen, 8.8, 13.2, 3.5)
        },
    ],
    health50: [
        25,
        20,
        (pen) => {
            const { shape, line } = pen
            shape('M2 9Q1 2.6 7 3Q8.6 -.4 12.5 1.4Q16.4 -.4 18 3Q24 2.6 23 9L12.5 13Z', '#b98a4a')
            line('M6.4 4.6L10.6 10M12.5 3V10M18.6 4.6L14.4 10', '#7a5528', 0.9)
            shape('M1.6 11Q12.5 5.6 23.4 11Q22 19 12.5 19Q3 19 1.6 11Z', '#a3743c')
            line('M4 13.4Q6 17 11 17.4', '#e3c48a', 1.2)
            shape(circle(12.5, 10, 5.4), '#e9e4d0')
            cross(pen, 12.5, 10, 3)
        },
    ],
    health100: [
        31,
        28,
        (pen) => {
            const { shape, line, disc } = pen
            line(
                'M15.5 14L4 5M15.5 14L27 5M15.5 14V1.6M15.5 14L9 1.8M15.5 14L22 1.8',
                '#f3dc9a',
                1.3,
            )
            shape('M3 12Q3 5.6 9 5.6H22Q28 5.6 28 12Z', C.wood)
            line('M5 10Q5.4 7.4 9 7.4H20', C.woodHi, 1.3)
            shape('M5 12H26V14.6H5Z', '#f3dc9a')
            for (const [x, y, color] of [
                [8, 13, C.gold],
                [12, 12, C.pearl],
                [16, 12.6, C.coral],
                [20, 12, C.gold],
                [23.6, 13, C.pearl],
            ] as const)
                disc(x, y, 1.8, color)
            shape('M2.6 14.4H28.4V25.6Q28 26.6 27 26.6H4Q3 26.6 2.6 25.6Z', C.wood)
            line('M4 16H27M4 21H9M22 21H27', C.woodHi, 1)
            shape('M5.6 14.4H8.4V26.6H5.6ZM22.6 14.4H25.4V26.6H22.6Z', C.gold, C.ink, 0.7)
            shape(circle(15.5, 20, 5), '#3d7f96', C.ink, 0.9)
            cross(pen, 15.5, 20, 3.1)
        },
    ],
    armor50: [
        27,
        21,
        ({ shape, line, disc }) => {
            shape('M21 9.6Q26.4 7 26.2 11.6Q26 15.4 21 14Z', '#7f8f5a')
            shape('M5 14.6L3 19.6H7.6L9 15.6ZM17 15.6L18.6 19.6H22.6L21 14.6Z', '#7f8f5a')
            shape('M1.6 14.6Q2 1.4 12.4 1.4Q22.6 1.4 23 14.6Q12.4 18.6 1.6 14.6Z', '#a9884a')
            line(
                'M12.4 2.4L8 7.4L9.6 13H15.2L17 7.4ZM8 7.4L3 9.6M17 7.4L21.8 9.6M9.6 13L8 16M15.2 13L17 16',
                C.goldDark,
                1,
            )
            line('M5 7Q7 3.6 10.6 2.8', C.goldHi, 1.2)
            disc(24.2, 10.8, 0.5, C.ink)
        },
    ],
    armor100: [
        29,
        28,
        ({ shape, line, disc }) => {
            shape('M4 5L.8 13L6 15.6L8.6 9ZM25 5L28.2 13L23 15.6L20.4 9Z', '#7d2c31')
            shape(
                'M9 2.6Q14.5 6.6 20 2.6L25.4 6Q24.6 11 25 15Q24.4 23.6 14.5 26.8Q4.6 23.6 4 15Q4.4 11 3.6 6Z',
                '#a83c3c',
            )
            line(
                'M14.5 24.6V8.6M14.5 24.6L8.6 9M14.5 24.6L20.4 9M14.5 24.6L5.8 14M14.5 24.6L23.2 14',
                '#5a1c22',
                1.1,
            )
            line('M6 7.4Q6.4 12 6 15', '#e09a86', 1.3)
            line('M9 2.6Q14.5 6.6 20 2.6', C.goldHi, 1.8)
            shape('M4.2 16.6Q14.5 20.6 24.8 16.6L24.2 19.6Q14.5 23.6 4.8 19.6Z', C.gold, C.ink, 0.8)
            disc(14.5, 19.6, 2.4, C.pearl)
        },
    ],
    boost: [
        30,
        28,
        ({ shape, line, disc }) => {
            shape('M3 13L1.4 3.6L7.6 8L10.6 .8L15 7.4L19.4 .8L22.4 8L28.6 3.6L27 13Z', C.gold)
            line('M4.6 11.6H25', C.goldHi, 1.2)
            disc(10.6, 2, 1.4, C.pearl)
            disc(19.4, 2, 1.4, C.pearl)
            shape(circle(15, 18, 9), '#b26bff')
            shape(
                'M7 20Q10 14 15 18Q20 22 23.4 16Q24 26 15 27Q8.6 26.6 7 20Z',
                '#7a35d6',
                '#7a35d6',
                0.2,
            )
            line('M8 19.6Q11 14.4 15 18Q19.6 21.8 23 16.6', '#f1dcff', 1.4)
            line('M9.6 14.6Q11 12 13.8 11.4', '#ffffff', 1.7)
            line(circle(15, 18, 9), C.ink, 1)
        },
    ],
})

function cross({ line }: Pen, x: number, y: number, r: number) {
    const path = `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`
    line(path, C.ink, r * 1.2)
    line(path, '#ffffff', r * 0.68)
}
