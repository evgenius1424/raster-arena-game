import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { circle } from './draw'
import { M } from './palette'

export const metalItem = collection<ItemId>(M.ink, {
    health5: [
        20,
        14,
        ({ shape, line }) => {
            shape(
                'M3.600 4.400L13.600 1.200Q17.600 .6 18.600 4Q19.200 7.800 15.800 9.200L6 12.600Q2 13.400 1.200 9.800Q.8 6 3.600 4.400Z',
                '#e8b89a',
            )
            shape('M7 3.600L12.600 1.800L14.600 9.400L8.800 11.200Z', '#fbeadc', M.ink, 0.5)
            shape(
                'M11 9Q8 7 8.400 5.400Q9.400 4.200 10.400 5Q11.200 3.800 12.600 4.600Q13.200 6.400 11 9Z',
                '#c8263e',
                M.ink,
                0.4,
            )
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
            shape('M1.600 11H12.400V18H1.600Z', '#fbf4e8', M.ink, 0.6)
            heart(pen, 7, 14.7, 3)
        },
    ],
    health50: [
        26,
        21,
        (pen) => {
            const { shape, line } = pen
            shape(
                'M7 9Q5.400 3.400 9.600 1.200Q11.600 4 14.600 1.400Q19.600 3.600 18.600 9Z',
                '#ffffff',
            )
            line('M10 3.600Q9 6 10 8.600M14.400 3.400Q15.600 6 14.600 8.600', '#b9b0cc', 0.8)
            shape('M1.600 8H24.400V20H1.600Z', '#5a3c78')
            shape('M6 7.400H20V9.400H6Z', '#1d1528', M.ink, 0.5)
            line('M3 10.200H23', '#a486c8', 0.9)
            heart(pen, 13, 14.8, 4)
        },
    ],
    health100: [
        34,
        24,
        (pen) => {
            const { shape, line, disc } = pen
            shape(
                'M2.600 1.200H31.400Q32.800 1.200 32.800 2.600V21.400Q32.800 22.800 31.400 22.800H2.600Q1.200 22.800 1.200 21.400V2.600Q1.200 1.200 2.600 1.200Z',
                '#2c2636',
            )
            line('M3 2.800H31', '#7d7294', 0.9)
            shape('M4.600 4.600H29.400V16.600H4.600Z', '#fbf4e8', M.ink, 0.7)
            shape('M4.600 4.600H29.400V8H4.600Z', '#c8263e', M.ink, 0.5)
            line('M7 6.400H18', '#ffffff', 0.9)
            shape('M9 9.600H25V14.600H9Z', '#1d1528', M.ink, 0.5)
            for (const x of [11.6, 22.4]) disc(x, 12.1, 2, '#fbf4e8')
            heart(pen, 17, 12.2, 2.2)
            shape('M8 22.800L10 18.600H24L26 22.800Z', '#4a4258', M.ink, 0.7)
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
            shape('M9.600 2H20.400L26 5.600L23.600 26H6.400L4 5.600Z', '#2f2838')
            shape('M9.600 2L15 9L20.400 2L18 1H12Z', '#c8263e')
            line('M15 9V25.400', M.ink, 1.3)
            line('M6 7L7.800 24', '#7d7294', 1.2)
            line('M7 24.400H23', '#a4a8b8', 1)
            disc(9.8, 11.6, 3.2, '#c8263e')
            line(
                'M8 11Q9.600 9.200 11.200 11Q11 13 9.400 12.600M9.800 14.800V20.400',
                '#6a1024',
                0.8,
            )
            line('M9.800 15V21M9.800 18L12 16.600', '#6f8a5c', 1.1)
            line('M18 13H23M18 19H22.400', '#a4a8b8', 1)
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

function heart({ shape }: Pen, x: number, y: number, r: number) {
    const at = (dx: number, dy: number) => `${x + dx * r} ${y + dy * r}`
    shape(
        `M${at(0, 1.1)}Q${at(-1.5, 0)} ${at(-1, -0.8)}Q${at(-0.4, -1.3)} ${at(0, -0.4)}Q${at(0.4, -1.3)} ${at(1, -0.8)}Q${at(1.5, 0)} ${at(0, 1.1)}Z`,
        '#c8263e',
        M.ink,
        0.6,
    )
}
