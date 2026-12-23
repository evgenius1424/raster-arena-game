import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { O } from './palette'

export const officeItem = collection<ItemId>(O.ink, {
    health5: [
        18,
        12,
        ({ shape, disc, line }) => {
            shape('M6 6L1 2L2 6L1 10ZM12 6L17 2L16 6L17 10Z', '#dff6ee')
            disc(9, 6, 4.4, '#ffffff')
            line('M9 1.8Q12 3 11 6M13 6.6Q11.6 9.4 9 8.8M5 6.6Q4.8 3.4 7.4 3.4', '#48b890', 1.5)
        },
    ],
    health25: [
        20,
        20,
        ({ shape, disc, line }) => {
            disc(10, 10, 9, '#d99a5c')
            shape(
                'M2.4 9.6Q1.8 2 10 2Q18.2 2 17.6 9.8Q18.4 14 15 14.6Q14 17.4 11 16Q8 18.4 6 15.4Q2 15.4 2.4 9.6Z',
                O.pink,
                O.ink,
                0.6,
            )
            disc(10, 10, 2.9, '#4a3540')
            line('M4.6 7Q6 4 9 3.8', '#ffe0e8', 1.2)
            line('M13.6 5l1 1M15 9.6l.2 1.2M5.6 12l1 .8M12.6 14l-1 .4M8.6 5.6l1 -.6', O.note, 1.2)
            line('M5 9.6l.2 -1.2M11.4 5l1.2 .2M14 12.4l.8 -.8', '#ffffff', 1.2)
        },
    ],
    health50: [
        20,
        25,
        ({ shape, line }) => {
            shape('M3.4 6H16.6L15 24H5Z', O.paper)
            shape('M3.9 10H16.1L15.4 18.6H4.7Z', '#b07a50')
            shape('M2.6 3.6H17.4V6.4H2.6Z', '#33343f')
            shape('M4.4 1.4H15.6L16.4 3.6H3.6Z', '#4a4c5a')
            cross(line, 10, 14.3, 2.7, 1.9)
            line('M5.6 7.6L6.4 22', '#ffffff', 1)
        },
    ],
    health100: [
        30,
        29,
        ({ shape, line }) => {
            line('M21 9H27Q28.6 14 26 20H22', O.ink, 4)
            line('M21 9H27Q28.6 14 26 20H22', '#4a4c5a', 2.2)
            shape('M6 6H20L24 15Q25 25 20 27.6H6Q1 25 2 15Z', '#cfe4ec')
            shape(
                'M2.4 13.4Q8 11.8 13 13.4T23.6 13.4Q25.4 24.6 20 27.6H6Q1 25 2.4 13.4Z',
                '#6b3f2c',
            )
            shape('M5 2.6H20L21.4 6H3L1 4.4Z', '#33343f')
            line('M4.6 16Q4.2 22 7 25', '#c08a68', 1.6)
            cross(line, 13, 19.6, 4, 2.6)
        },
    ],
    armor50: [
        24,
        24,
        ({ shape, line }) => {
            shape('M5 2L9 1L12 9L15 1L19 2Q18.6 8 22 10V22.6H2V10Q5.4 8 5 2Z', '#c9a24a')
            for (const x of [6, 12, 18])
                shape(
                    `M${x} 11.6L${x + 2.7} 15.4L${x} 19.2L${x - 2.7} 15.4Z`,
                    x === 12 ? '#a8443f' : '#3f5f74',
                    O.ink,
                    0.5,
                )
            line('M8.4 2L12 11L15.6 2', O.paper, 1.4)
            line('M3 21H21', '#8a6a2c', 1.4)
        },
    ],
    armor100: [
        28,
        27,
        ({ shape, line, disc }) => {
            shape('M8 1.6L14 4L20 1.6L26 5L27 20H22.6L23 26H5L5.4 20H1L2 5Z', '#46587c')
            shape('M9.4 1.6L14 14L18.6 1.6L14 3.6Z', O.paper, O.ink, 0.7)
            shape('M12.8 3.6H15.2L16 11L14 14L12 11Z', O.red, O.ink, 0.6)
            shape(
                'M8 1.6L14 15L10 13.4L7.4 8Z M20 1.6L14 15L18 13.4L20.6 8Z',
                '#6a80a8',
                O.ink,
                0.7,
            )
            line('M14 15V25.6M5.6 12V20M22.4 12V20', O.ink, 0.8)
            disc(15.8, 18, 0.8, O.woodHi)
            disc(15.8, 21.6, 0.8, O.woodHi)
            shape('M18.4 11.4H21.4L20.8 14H19Z', O.paper, O.ink, 0.5)
        },
    ],
    boost: [
        32,
        28,
        ({ shape, line, disc }) => {
            shape('M10 2L16 5L22 2L31 8L27.6 15L24 13V26.6H8V13L4.4 15L1 8Z', '#e8603c')
            for (const [x, y, c] of [
                [6.4, 9, '#ffe9b0'],
                [12, 11, '#ffd23f'],
                [11.4, 20.6, '#ffe9b0'],
                [20.8, 15.6, '#ffe9b0'],
                [25.6, 9, '#ffd23f'],
                [20, 23, '#ffd23f'],
            ] as const) {
                for (let i = 0; i < 5; i++) {
                    const a = (i * Math.PI * 2) / 5 - 1.57
                    disc(x + Math.cos(a) * 1.7, y + Math.sin(a) * 1.7, 0.9, c, c)
                }
                disc(x, y, 0.6, '#a8332c', '#a8332c')
            }
            line('M9.6 15.6q2 -1.6 4 0M18 9.6q2 -2 4 -.4M17.6 19q2 .6 2.8 -1.4', '#2f8f7a', 1.4)
            shape('M10 2L16 5L22 2L19.4 8L16 6L12.6 8Z', '#ff8a5c')
            line('M16 6V26', O.ink, 0.8)
            for (const y of [10, 15, 20]) disc(17.2, y, 0.5, O.paper, O.paper)
        },
    ],
})

function cross(line: Pen['line'], x: number, y: number, r: number, width: number) {
    const path = `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`
    line(path, O.ink, width + 1.6)
    line(path, '#ffffff', width)
}
