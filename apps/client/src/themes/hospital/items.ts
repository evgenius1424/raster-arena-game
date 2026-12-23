import { shade } from '../canvas'
import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { H } from './palette'

export const hospitalItem = collection<ItemId>(H.ink, {
    health5: [
        20,
        14,
        ({ shape, line, disc }) => {
            shape(
                'M3.4 7.4L13.4 1.6Q17 0.6 18.4 3.4T16.6 7.8L6.6 13Q3 13.8 1.6 11T3.4 7.4Z',
                '#5cc866',
            )
            shape('M7.2 5.3L12.8 2L15.6 8.4L9.8 11.4Z', '#d8f7d4', H.ink, 0.6)
            for (const [x, y] of [
                [10, 6],
                [12.6, 5],
                [11.2, 8.4],
            ] as const)
                disc(x, y, 0.3, H.ink)
            line('M3.6 10L5 8.6', '#c6f5c4', 1)
        },
    ],
    health25: [
        16,
        24,
        ({ shape, line }) => {
            shape('M4.6 1H11.4V5.4H4.6Z', '#ffffff')
            shape(
                'M4.6 5.4H11.4Q15 7 15 10.4V21Q15 23 13 23H3Q1 23 1 21V10.4Q1 7 4.6 5.4Z',
                '#ffcf3f',
            )
            line('M3 11V20', '#fff2b4', 1.5)
            line('M8 11.4V19.4M4 15.4H12', H.ink, 4)
            line('M8 11.4V19.4M4 15.4H12', '#ffffff', 2.3)
        },
    ],
    health50: [
        26,
        22,
        ({ shape, line }) => {
            line('M7 6Q5 3.6 7.4 1.6M13 6Q11 3.6 13.4 1.6M19 6Q17 3.6 19.4 1.6', '#e8f7f2', 1.2)
            shape('M2 8.4H24Q24 18.6 17.6 20.6H8.4Q2 18.6 2 8.4Z', '#ff8a34')
            shape('M1 7H25V10H1Z', '#ffe1bd')
            line('M5 12Q5.6 16 8.4 18', '#ffc894', 1.5)
            line('M13 11.6V18M9.8 14.8H16.2', H.ink, 4)
            line('M13 11.6V18M9.8 14.8H16.2', '#ffffff', 2.3)
        },
    ],
    health100: [
        32,
        28,
        ({ shape, line }) => {
            line('M8 9V4.6Q8 2 11 2H21Q24 2 24 4.6V9', H.ink, 3.6)
            line('M8 9V4.6Q8 2 11 2H21Q24 2 24 4.6V9', H.steel, 1.6)
            shape('M2 12H30V25Q30 27 28 27H4Q2 27 2 25Z', '#3f9cff')
            shape('M1 7.4H31V13H1Z', '#eefaff')
            line('M4 15V24', '#a9d8ff', 1.5)
            shape(
                'M16 25.4Q8.4 20.6 9 17Q10 13.8 13.4 14.6Q15.4 15.2 16 17Q16.6 15.2 18.6 14.6Q22 13.8 23 17Q23.6 20.6 16 25.4Z',
                H.red,
                '#ffffff',
                1.2,
            )
            line('M11.2 17.4Q11.6 16.2 13 16.4', '#ffb4ac', 1.2)
        },
    ],
    armor50: [24, 25, (pen) => apron(pen, '#ffd23f', 24, 25)],
    armor100: [29, 29, (pen) => apron(pen, '#f23f4c', 29, 29)],
    boost: [
        30,
        30,
        ({ shape, line, disc }) => {
            line('M20 11Q27.4 10 26.6 17T19.6 23', H.ink, 4)
            line('M20 11Q27.4 10 26.6 17T19.6 23', '#e9d2ff', 1.8)
            shape('M6 6.4H18L21.6 22Q21.6 28 17 28H7Q2.4 28 2.4 22Z', '#e9ddf6')
            shape(
                'M4.2 14.4H19.8L21.2 22Q21.2 27.6 17 27.6H7Q2.8 27.6 2.8 22Z',
                '#8b3fd0',
                '#8b3fd0',
                0.3,
            )
            line('M5.6 17L5 22', '#dca8ff', 1.7)
            shape('M5 3.6H19V7.4H5Z', '#b65cff')
            line('M9 3Q8 1.6 9.4 0.6M14 3Q13 1.6 14.4 0.6', '#ffffff', 1)
            disc(12, 21, 3.7, H.cream)
            line('M12 21V18.6M12 21L13.8 22', H.ink, 1)
        },
    ],
})

function apron({ shape, line }: Pen, color: string, w: number, h: number) {
    const c = w / 2
    line(`M${c - 5} 6Q${c} -3.6 ${c + 5} 6`, H.ink, 3.2)
    line(`M${c - 5} 6Q${c} -3.6 ${c + 5} 6`, shade(color, 0.4), 1.4)
    shape(
        `M${c - 6} 4.6H${c + 6}Q${c + 6} 10 ${w - 1.4} 11.4L${w - 2.4} ${h - 1.4}H2.4L1.4 11.4Q${c - 6} 10 ${c - 6} 4.6Z`,
        color,
    )
    line(`M4 13L4.8 ${h - 4}`, shade(color, 0.6), 1.4)
    line(
        `M${c} 9V${h - 7}M${c - 5} 12.4Q${c} 9.6 ${c + 5} 12.4M${c - 5.6} 15.6Q${c} 12.8 ${c + 5.6} 15.6M${c - 5} 18.8Q${c} 16 ${c + 5} 18.8`,
        H.ink,
        3,
    )
    line(
        `M${c} 9V${h - 7}M${c - 5} 12.4Q${c} 9.6 ${c + 5} 12.4M${c - 5.6} 15.6Q${c} 12.8 ${c + 5.6} 15.6M${c - 5} 18.8Q${c} 16 ${c + 5} 18.8`,
        '#ffffff',
        1.4,
    )
}
