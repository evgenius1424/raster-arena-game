import { shade } from '../canvas'
import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { circle } from './draw'
import { B } from './palette'

export const buzzerItem = collection<ItemId>(B.ink, {
    health5: [
        16,
        12,
        (pen) => {
            const { shape, line } = pen
            shape('M1 2H15Q14.4 11 8 11Q1.6 11 1 2Z', '#5cc866')
            shape('M3 2.8H13Q12.4 9.2 8 9.2Q3.6 9.2 3 2.8Z', '#d9f7c8', '#d9f7c8', 0.3)
            line('M8 3V9M8 3L4.4 7.6M8 3L11.6 7.6', '#5cc866', 1)
            line('M1.6 2H14.4', '#ffffff', 0.9)
        },
    ],
    health25: [
        15,
        20,
        (pen) => {
            const { shape, line } = pen
            shape('M5.6 1H9.4V4H5.6Z', B.cream)
            shape('M3 4H12L13 7H2Z', '#3b4a72')
            shape('M2 7H13V17Q12.6 19 11 19H4Q2.4 19 2 17Z', '#ffcf3f')
            line('M4 8.6V16.8', shade('#ffcf3f', 0.6), 1.3)
            cross(pen, 7.8, 13, 3.2)
        },
    ],
    health50: [
        22,
        18,
        (pen) => {
            const { shape, line } = pen
            shape('M7.6 1H14.4L15.4 4.4H6.6Z', B.steel)
            shape(
                'M6.6 4Q11 5.4 15.4 4Q21 6.4 21 11.4Q20.6 17 11 17Q1.4 17 1 11.4Q1 6.4 6.6 4Z',
                '#ff8a34',
            )
            line('M3.4 11Q3.6 7.8 7 6.4', '#ffd2a4', 1.4)
            line('M8.4 2.4H13.6', '#ffffff', 0.8)
            cross(pen, 11, 11, 3.8)
        },
    ],
    health100: [
        29,
        27,
        (pen) => {
            const { shape, line } = pen
            for (const [color, width] of [
                [B.ink, 3.6],
                [B.gold, 1.9],
            ] as const)
                line('M7 5Q1.4 4.4 2 9Q3 13.6 9 14M22 5Q27.6 4.4 27 9Q26 13.6 20 14', color, width)
            shape('M12.6 16.6H16.4V21.4H12.6Z', B.goldDark)
            shape('M7.6 21.4H21.4V25.8H7.6Z', '#3f9cff')
            shape('M6 2H23Q23.4 17.6 14.5 17.8Q5.6 17.6 6 2Z', B.gold)
            line('M8.4 4.4Q8.6 11 11.4 14.4', B.goldHi, 1.7)
            line('M6.4 2.4H22.6', '#fff8dc', 1.4)
            shape(circle(14.5, 9.2, 5), '#3f9cff', B.ink, 0.7)
            cross(pen, 14.5, 9.2, 3.2)
        },
    ],
    armor50: [
        26,
        19,
        ({ shape, line }) => {
            for (const x of [0, 12.6]) {
                shape(`M${x + 2} 3H${x + 11}L${x + 11.6} 16H${x + 1.4}Z`, B.charcoal)
                shape(
                    `M${x + 1.4} 5Q${x + 6.5} 1.6 ${x + 11.6} 5V13Q${x + 6.5} 18.4 ${x + 1.4} 13Z`,
                    '#ffd23f',
                )
                line(`M${x + 3.4} 6.4Q${x + 6.5} 4.4 ${x + 9.6} 6.4`, '#fff4bc', 1.2)
                line(`M${x + 3.4} 9.4H${x + 9.6}M${x + 3.8} 12.2H${x + 9.2}`, B.goldDark, 0.9)
            }
        },
    ],
    armor100: [
        29,
        27,
        ({ shape, line, disc }) => {
            shape('M4 6L1 17L6 18.6L9 11ZM25 6L28 17L23 18.6L20 11Z', shade('#f23f4c', -0.18))
            line('M4.4 8.4L2.6 16M24.6 8.4L26.4 16', B.cream, 1.2)
            shape('M10 2H19L25 6L22 25H7L4 6Z', '#f23f4c')
            shape('M10 2L14.5 7.6L19 2L16.6 1H12.4Z', B.cream)
            line('M14.5 7.6V24.6', B.ink, 1.2)
            line('M14.5 9V24', B.steelHi, 0.6)
            line('M7.4 22.6H21.6', B.cream, 1.6)
            line('M7 7.4L8.6 20', '#ff9a9a', 1.3)
            disc(18.4, 12, 2.3, B.orange)
            line('M16.4 12H20.4M18.4 10V14', B.seam, 0.6)
        },
    ],
    boost: [
        32,
        25,
        ({ shape, line }) => {
            shape(
                'M9 13Q4 12 .8 7Q5 8.4 7.4 7.4Q5 4.4 5.6 .8Q9 4.6 13 5Q14 3 13.4 .8Q19 4 19 12Z',
                '#ff8f34',
            )
            shape(
                'M10 13Q7 11.6 6 9.4Q9 10 10.6 8.6Q10 6.6 10.6 5Q15 7 16 12Z',
                '#ffd45c',
                '#ffd45c',
                0.3,
            )
            shape('M7 9H15Q16 12.6 20 13.4L27.6 15.6Q31 17 30.6 20.6H7Q5.4 14 7 9Z', '#b65cff')
            shape('M6.2 20H31V23.6H8Q6 23 6.2 20Z', '#ffffff')
            line('M8.8 11H14', '#e6c8ff', 1.4)
            line('M16 14.6L18.4 12.6M18.8 15.6L21 13.6M21.6 16.4L23.6 14.4', '#ffffff', 1.3)
            line('M8.6 18Q14 14.4 24 18.4', '#ffffff', 1.4)
        },
    ],
})

function cross({ line }: Pen, x: number, y: number, r: number) {
    const path = `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`
    line(path, B.ink, r * 1.2)
    line(path, '#ffffff', r * 0.68)
}
