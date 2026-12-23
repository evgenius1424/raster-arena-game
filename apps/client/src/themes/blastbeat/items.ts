import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { circle } from './draw'
import { M } from './palette'

export const metalItem = collection<ItemId>(M.ink, {
    health5: [
        17,
        13,
        ({ shape, line }) => {
            for (const [x, y] of [
                [1, 1.4],
                [9, 3.4],
            ] as const) {
                shape(
                    `M${x} ${y + 3}Q${x} ${y} ${x + 3} ${y}Q${x + 6} ${y} ${x + 6} ${y + 3}L${x + 6.6} ${y + 8}H${x - 0.2}Z`,
                    '#ff9a4a',
                )
                line(`M${x + 1.6} ${y + 2.6}V${y + 6.4}`, '#ffd9b0', 1)
            }
        },
    ],
    health25: [
        14,
        22,
        (pen) => {
            const { shape, line } = pen
            shape('M4.600 1H9.400V4H4.600Z', '#4aa0e8')
            shape(
                'M4.600 4H9.400L12.400 8V20Q12.400 21 11.400 21H2.600Q1.600 21 1.600 20V8Z',
                '#bfe6ff',
            )
            line('M3.400 9V19', '#ffffff', 1.2)
            shape('M1.600 11H12.400V18H1.600Z', '#4aa0e8', M.ink, 0.6)
            cross(pen, 7, 14.5, 2.6)
        },
    ],
    health50: [
        26,
        16,
        ({ shape, line, disc }) => {
            shape(
                'M2 7Q1 2 7 1.600L20 3Q25 4 24.600 8Q25 13 19 14L6 14.600Q1.400 14 2 7Z',
                '#ecd3a0',
            )
            for (const [x, y] of [
                [16, 5],
                [19, 9.6],
                [15, 11.4],
                [18.6, 5.4],
            ] as const)
                disc(x, y, 0.5, '#b98850', '#b98850')
            shape(
                'M1.600 7Q1 2 7 1.600L12.400 2.200L11 14.400L6 14.600Q1.200 14 1.600 7Z',
                M.steelHi,
            )
            line('M4 4.600L8.400 3.400M4 8L10 6.800M4.600 11.600L10 10.600', M.steelDark, 0.8)
            shape(
                'M21 4.400Q25 5 24.600 8.200Q24.600 12.400 21.400 13Q19.800 8.600 21 4.400Z',
                '#7dbb4a',
                M.ink,
                0.7,
            )
            disc(22.6, 7, 0.7, '#e0503c', '#e0503c')
            disc(22.8, 10, 0.7, '#3a2a26', '#3a2a26')
        },
    ],
    health100: [
        30,
        27,
        (pen) => {
            const { shape, line, disc } = pen
            line('M9 8Q9 2 15 2Q21 2 21 8', M.ink, 3.4)
            line('M9 8Q9 2 15 2Q21 2 21 8', '#f2efe8', 1.7)
            shape('M2 10Q2 7 5 7H25Q28 7 28 10V24Q28 26 26 26H4Q2 26 2 24Z', '#5a86d8')
            line('M4.400 9.400H25.600', '#c0d8ff', 1.3)
            shape('M2 14.600H28V17H2Z', '#f2efe8', M.ink, 0.6)
            shape('M12.600 13.400H17.400V18.400H12.600Z', M.steelHi)
            shape(circle(15, 21.4, 0.1), '#ffffff')
            cross(pen, 7.4, 21.4, 2.2)
            shape(
                'M22.600 23.600L20 21Q19.400 19 21.200 19Q22.200 19 22.600 20Q23 19 24 19Q25.800 19 25.200 21Z',
                '#ff6a7a',
                M.ink,
                0.6,
            )
            disc(15, 15.8, 0.6, M.ink)
        },
    ],
    armor50: [
        30,
        18,
        ({ shape, line }) => {
            shape('M3 5Q15 .6 27 5Q29.400 9 27 13Q15 17.600 3 13Q.6 9 3 5Z', '#2b2732')
            shape(
                'M6.600 7Q15 4.200 23.400 7Q24.600 9 23.400 10.600Q15 7.600 6.600 10.600Q5.400 9 6.600 7Z',
                '#120c14',
            )
            for (let i = 0; i < 6; i++) {
                const x = 4.6 + i * 4.16
                const y = 11.6 + Math.sin((i / 5) * Math.PI) * 2.2
                shape(
                    `M${x - 1.7} ${y}L${x} ${y - 1.9}L${x + 1.7} ${y}L${x} ${y + 1.9}Z`,
                    M.goldHi,
                    M.ink,
                    0.6,
                )
            }
            line('M5 5.600Q15 2.400 25 5.600', '#7a7286', 0.9)
        },
    ],
    armor100: [
        30,
        28,
        ({ shape, line, disc }) => {
            shape('M9.600 2H20.400L26 5.600L23.600 26H6.400L4 5.600Z', '#5674a8')
            shape('M9.600 2L15 9L20.400 2L18 1H12Z', '#33486e')
            line('M15 9V25.400', M.ink, 1.3)
            line('M6 7L7.800 24', '#a8c0e8', 1.2)
            line('M7 24.400H23', '#c89a5a', 1)
            shape('M7.600 9.400H12.600V13.400H7.600Z', M.bone, M.ink, 0.6)
            line('M8.600 12.400L10 10.400L11.600 12.400', M.crimson, 1)
            disc(20, 11.4, 2.5, M.crimson)
            line('M18.800 11.400H21.200M20 10.200V12.600', '#ffffff', 0.9)
            shape('M8.200 16.600H13V20.800H8.200Z', '#e8b84a', M.ink, 0.6)
            shape('M17.200 17H22.200L19.700 21.600Z', '#74d0b8', M.ink, 0.6)
            for (const x of [5.6, 24.4])
                for (const y of [4.2, 6.6])
                    shape(`M${x - 1} ${y}L${x} ${y - 3}L${x + 1} ${y}Z`, M.steelHi, M.ink, 0.5)
        },
    ],
    boost: [
        24,
        32,
        ({ shape, line }) => {
            shape(
                'M4.600 14V3.400Q4.800 1 6.800 1Q8.800 1 9 3.400V13H15V5.400Q15.200 3 17.200 3Q19.200 3 19.400 5.400V19Q19.400 24 16 25H8Q4.400 23.600 4.600 14Z',
                '#b872ff',
            )
            shape(
                'M8.400 12Q8.600 9.800 10.400 9.800Q12 9.800 12 12V17H8.400Z',
                '#a058ee',
                M.ink,
                0.8,
            )
            shape(
                'M12 12Q12.200 9.800 13.800 9.800Q15.400 9.800 15.400 12V17H12Z',
                '#a058ee',
                M.ink,
                0.8,
            )
            shape(
                'M4.400 17Q7 13.800 13.600 15.400Q15.600 16.600 13.800 18.400Q9 17.800 7.600 20.600Z',
                '#d4a4ff',
            )
            line('M6.400 3.600V11M16.800 5.600V9', '#f2ddff', 1.2)
            shape('M6.400 24H17.600V30.400H6.400Z', M.tolex)
            for (const x of [8.2, 12, 15.8])
                shape(
                    `M${x - 1.5} 27.200L${x} 25.400L${x + 1.5} 27.200L${x} 29Z`,
                    M.steelHi,
                    M.ink,
                    0.5,
                )
        },
    ],
})

function cross({ line }: Pen, x: number, y: number, r: number) {
    const path = `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`
    line(path, M.ink, r * 1.2)
    line(path, '#ffffff', r * 0.68)
}
