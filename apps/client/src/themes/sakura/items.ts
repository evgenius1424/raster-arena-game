import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { S } from './palette'

export const sakuraItem = collection<ItemId>(S.ink, {
    health5: [
        20,
        9,
        ({ line, disc }) => {
            line('M1 4.5H19', S.ink, 2.2)
            line('M1 4.5H19', S.woodHi, 1)
            for (const [x, color] of [
                [6, '#8fd07c'],
                [10.8, '#b4e39c'],
                [15.6, '#8fd07c'],
            ] as const) {
                disc(x, 4.5, 3.2, color)
                line(`M${x - 1.4} 3.4Q${x} 2 ${x + 1.2} 2.8`, '#f2ffe9', 0.9)
            }
        },
    ],
    health25: [
        17,
        18,
        ({ shape, line }) => {
            line('M6 4Q4.6 2.6 6 1M10.6 4Q9.2 2.6 10.6 1', '#fff6e4', 1.1)
            shape('M2 5.6H15L14 14Q12.6 16.6 8.5 16.6Q4.4 16.6 3 14Z', '#f6c34c')
            shape('M2 5.6Q8.5 3.6 15 5.6Q8.5 8 2 5.6Z', '#87a14c', S.ink, 0.8)
            line('M4 8.6L4.8 13.4', S.goldHi, 1.2)
            cross({ line }, 9, 11.8, 2.2)
        },
    ],
    health50: [
        20,
        20,
        ({ shape, line }) => {
            shape(
                'M10 5.4Q18.6 3.6 18.6 11Q18 18.4 10 18.6Q2 18.4 1.4 11Q1.4 3.6 10 5.4Z',
                '#ff9442',
            )
            shape('M10 6.4Q5 7.4 3.6 3.6Q7.4 2.4 10 5Q12.6 2.4 16.4 3.6Q15 7.4 10 6.4Z', '#6f9a4c')
            line('M10 5V1.4', '#5b4030', 1.8)
            line('M4 9.4Q4 13 6 15', '#ffd2a0', 1.4)
            cross({ line }, 10.6, 12.6, 2.6)
        },
    ],
    health100: [
        26,
        23,
        ({ shape, line, disc }) => {
            line('M9 6Q7 4 9 1.4M15 5.4Q13 3.4 15 1', '#ffffff', 1.3)
            line('M17 7.6L25 1.6M19 8.4L25.4 4', S.ink, 2.2)
            line('M17 7.6L25 1.6M19 8.4L25.4 4', S.lacquer, 1.1)
            shape('M2 9.4H24Q23.4 17 17 19V21.6H9V19Q2.6 17 2 9.4Z', '#4aa2f2')
            shape('M2 9.4Q13 4.4 24 9.4Q13 13.4 2 9.4Z', '#f4c777')
            line('M6 9.6Q9 7.4 12 9.6T18 9.6', '#fff1c4', 1.1)
            disc(17.6, 8.6, 2, '#fffaf0')
            disc(17.6, 8.6, 0.9, '#ffb03a', '#ffb03a')
            line('M4.4 13.4Q13 17.4 21.6 13.4', '#ffffff', 1.4)
            cross({ line }, 13, 17.4, 1.9)
        },
    ],
    armor50: [21, 20, (pen) => cuirass(pen, false)],
    armor100: [25, 23, (pen) => cuirass(pen, true)],
    boost: [
        26,
        22,
        ({ shape, line, disc }) => {
            shape('M13 20L1.4 8.4Q13 -4.4 24.6 8.4Z', '#a55cf0')
            line('M13 19L4.6 7.2M13 19L8.6 4.4M13 19V3M13 19L17.4 4.4M13 19L21.4 7.2', '#7434b8', 1)
            line('M2.6 8.4Q13 -2.6 23.4 8.4', S.goldHi, 1.5)
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI / 2 + (i * Math.PI * 2) / 5
                disc(13 + Math.cos(a) * 2.6, 8.6 + Math.sin(a) * 2.6, 1.7, S.petalHi, '#d97fd0')
            }
            disc(13, 8.6, 1, S.gold, S.gold)
            disc(13, 19.4, 1.6, S.gold)
        },
    ],
})

function cuirass({ shape, line, disc }: Pen, heavy: boolean) {
    const [lace, w, h] = heavy ? (['#f34a58', 25, 23] as const) : (['#f7c93f', 21, 20] as const)
    const c = w / 2
    const waist = h * 0.62
    if (heavy)
        for (const k of [-1, 1]) {
            shape(`M${c + k * 6} 3L${c + k * 11.4} 5V${waist - 1}H${c + k * 7}Z`, lace)
            line(`M${c + k * 7} 7.4H${c + k * 11}M${c + k * 7} 10.4H${c + k * 11}`, S.ink, 0.7)
        }
    for (const i of [-1, 0, 1]) {
        const x = c + i * 5
        shape(
            `M${x - 2.6} ${waist}H${x + 2.6}L${x + 2.8 + i * 0.8} ${h - 1}H${x - 2.8 + i * 0.8}Z`,
            lace,
        )
        line(`M${x - 2} ${h - 3.4}H${x + 2}`, S.ink, 0.7)
    }
    shape(
        `M${c - 6} 1.4H${c - 3.4}Q${c} 5 ${c + 3.4} 1.4H${c + 6}L${c + 7.4} 6V${waist + 0.6}H${c - 7.4}V6Z`,
        '#3b4068',
    )
    line(`M${c - 6.6} 7H${c + 6.6}M${c - 6.6} ${waist - 2.2}H${c + 6.6}`, lace, 2)
    line(`M${c - 5.4} 2.6L${c - 6.2} 5M${c - 3} 2.4Q${c} 5.8 ${c + 3} 2.4`, '#8d95c4', 0.9)
    disc(c, 9.4, 1.6, S.gold)
}

function cross({ line }: Pick<Pen, 'line'>, x: number, y: number, r: number) {
    line(`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`, S.ink, r * 0.65)
}
