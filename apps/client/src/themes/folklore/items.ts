import { shade } from '../canvas'
import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { P } from './palette'

export const folkloreItem = collection<ItemId>(P.ink, {
    health5: [10, 12, (pen) => matryoshka(pen, 10, 12, '#5cc866')],
    health25: [14, 17, (pen) => matryoshka(pen, 14, 17, '#ffcf3f')],
    health50: [17, 21, (pen) => matryoshka(pen, 17, 21, '#ff8a34')],
    health100: [22, 27, (pen) => matryoshka(pen, 22, 27, '#3f9cff')],
    armor50: [
        21,
        21,
        ({ shape, line, disc }) => {
            disc(10.5, 10.5, 9.4, P.gold)
            disc(10.5, 10.5, 7.2, '#ffd23f')
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4
                shape(
                    `M${10.5 + Math.cos(a) * 6.6} ${10.5 + Math.sin(a) * 6.6}L${10.5 + Math.cos(a + 0.34) * 3} ${10.5 + Math.sin(a + 0.34) * 3}L${10.5 + Math.cos(a - 0.34) * 3} ${10.5 + Math.sin(a - 0.34) * 3}Z`,
                    P.vermilion,
                    P.ink,
                    0.4,
                )
            }
            disc(10.5, 10.5, 2.8, P.goldHi)
            line('M3.4 7.4Q5.4 3.4 9.4 2.4', '#fff4c4', 1.2)
        },
    ],
    armor100: [
        22,
        27,
        ({ shape, line, disc }) => {
            shape('M11 1Q21 2 21 9Q20.6 19 11 26Q1.4 19 1 9Q1 2 11 1Z', P.gold)
            shape('M11 3.4Q18.6 4 18.6 9.4Q18 17.6 11 23Q4 17.6 3.4 9.4Q3.4 4 11 3.4Z', '#f23f4c')
            line('M2.4 7.6Q3.6 3.4 9 2.4', '#fff4c4', 1.1)
            for (const [x, y, a, b] of [
                [11, 11.6, -4.6, -5],
                [11, 11.6, 4.6, -5],
                [11, 11.6, -5, 0.6],
                [11, 11.6, 5, 0.6],
            ] as const)
                line(`M${x} ${y}q${a * 0.3} ${b * 0.9} ${a} ${b}`, P.goldHi, 1.3)
            line('M11 11V5.6M11 12V20', P.goldHi, 1.4)
            disc(11, 11.4, 2.3, P.goldHi)
        },
    ],
    boost: [
        28,
        27,
        ({ shape, line, disc }) => {
            line('M4 25.6Q8 17 14.6 12', P.ink, 2.6)
            line('M4 25.6Q8 17 14.6 12', P.goldHi, 1.3)
            shape(
                'M7.4 20Q2.8 11 9 5Q15 -0.4 25.4 1.4Q27.4 11.6 21.8 17.4Q15.6 23 7.4 20Z',
                '#b65cff',
            )
            shape(
                'M9.6 18Q6.6 11.4 11.4 7.4Q16 3.6 23 4.4Q24 11.4 20 15.4Q15.6 19.4 9.6 18Z',
                '#ff9a3a',
                '#7a2fc0',
                0.7,
            )
            line(
                'M6 21L22 5.6M10.4 9.4L11.4 15.8M14 6.4L15 12.2M17.6 19L12.4 14.6M21.4 15L16 11.4',
                '#ffe9a6',
                0.9,
            )
            disc(16.6, 10.4, 3.9, P.goldHi, '#7a2fc0')
            disc(16.6, 10.4, 2.4, P.teal, P.teal)
            disc(17.2, 9.8, 1, '#e9fff8', '#e9fff8')
        },
    ],
})

function matryoshka({ shape, line, disc }: Pen, w: number, h: number, color: string) {
    const c = w / 2
    const s = h / 27
    const at = (x: number, y: number) => `${c + x * s} ${y * s}`
    shape(
        `M${at(0, 1)}C${at(6, 1)} ${at(8.6, 5.6)} ${at(7, 10.6)}C${at(11, 14.6)} ${at(10.6, 21.6)} ${at(7.4, 26)}H${c - 7.4 * s}C${at(-10.6, 21.6)} ${at(-11, 14.6)} ${at(-7, 10.6)}C${at(-8.6, 5.6)} ${at(-6, 1)} ${at(0, 1)}Z`,
        color,
    )
    line(`M${at(-7.6, 15)}Q${at(-9, 19.6)} ${at(-6.4, 24)}`, shade(color, 0.5), 1.5 * s)
    shape(
        `M${at(0, 12)}C${at(6.6, 12)} ${at(7.6, 20)} ${at(5, 25.6)}H${c - 5 * s}C${at(-7.6, 20)} ${at(-6.6, 12)} ${at(0, 12)}Z`,
        P.cream,
        P.ink,
        0.7 * s,
    )
    disc(c, 7.4 * s, 4.7 * s, P.skin)
    shape(
        `M${at(-4.6, 7)}Q${at(-4, 2.6)} ${at(0, 2.6)}Q${at(4, 2.6)} ${at(4.6, 7)}Q${at(2, 6)} ${at(0, 4)}Q${at(-2, 6)} ${at(-4.6, 7)}Z`,
        P.hairDark,
        P.ink,
        0.5 * s,
    )
    for (const k of [-1, 1]) {
        disc(c + k * 1.9 * s, 7.8 * s, 0.6 * s, P.ink, P.ink)
        disc(c + k * 2.9 * s, 9.4 * s, 0.7 * s, P.blush, P.blush)
    }
    line(`M${at(-0.9, 10)}Q${at(0, 10.8)} ${at(0.9, 10)}`, P.vermilion, 0.9 * s)
    for (const [x, y] of [
        [0, -2.6],
        [0, 2.6],
        [-2.6, 0],
        [2.6, 0],
    ] as const)
        disc(c + x * s, (18.6 + y) * s, 1.7 * s, P.vermilion, P.vermilion)
    disc(c, 18.6 * s, 1.3 * s, P.gold, P.gold)
}
