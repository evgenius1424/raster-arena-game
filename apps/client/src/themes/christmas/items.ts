import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { X } from './palette'

export const christmasItem = collection<ItemId>(X.ink, {
    health5: [
        17,
        11,
        ({ shape, line, disc }) => {
            shape('M5 5.5L1 2V9Z M12 5.5L16 2V9Z', '#bff7d2', X.ink, 0.8)
            disc(8.5, 5.5, 4.2, '#6fe39a')
            line('M6.2 3.4Q8.6 5 8 9M9.6 1.9Q11 4 10.8 8', X.snow, 1.3)
        },
    ],
    health25: [
        17,
        17,
        ({ shape, line, disc }) => {
            disc(12.6, 10.5, 2.9, '#ffce54')
            disc(12.6, 10.5, 1, X.ink)
            shape('M2 6H12.4L11.4 15.6H3Z', '#ffce54')
            line('M3.6 8V13', X.goldHi, 1.2)
            shape('M1.6 6Q1.6 3.4 4 4Q5 1.6 7.2 3.4Q9.6 1.8 10.4 4Q12.8 3.8 12.6 6.4Z', X.snow)
            cross({ line }, 7.2, 11, 2.2)
        },
    ],
    health50: [
        18,
        21,
        ({ shape, line, disc }) => {
            shape(
                'M6 9Q0.6 8 1.4 11Q2 13 6 12.4L4.4 19Q5.6 21 8 18.6L9 16.4L10 18.6Q12.4 21 13.6 19L12 12.4Q16 13 16.6 11Q17.4 8 12 9Z',
                '#ff9442',
            )
            disc(9, 5.6, 4.6, '#ff9442')
            line('M7 5H7.1M11 5H11.1', X.ink, 1.6)
            line('M7 7.2Q9 8.8 11 7.2', X.snow, 1)
            line('M2.4 10.6L4 10.4M15.6 10.6L14 10.4M5.4 18H7.4M12.6 18H10.6', X.snow, 1.1)
            cross({ line }, 9, 13, 2)
        },
    ],
    health100: [
        22,
        25,
        ({ shape, line, disc }) => {
            disc(11, 10.6, 9.4, '#5cc4ff')
            shape(
                'M3.6 14.6Q11 11.4 18.4 14.6Q16.6 19.6 11 19.8Q5.4 19.6 3.6 14.6Z',
                X.snow,
                X.snow,
                0,
            )
            shape('M11 4.6L14.6 10H13L16 14.4H6L9 10H7.4Z', '#1f7d59', X.ink, 0.7)
            line('M5 8Q6.4 4.4 9.4 3.4', '#ffffff', 1.6)
            line('M6 12H6.1M16.6 8.6H16.7M14.6 5H14.7', '#ffffff', 1.4)
            shape('M4 18.6H18L19.6 23.6H2.4Z', X.wood)
            line('M4.6 20H17.4', X.woodHi, 1)
        },
    ],
    armor50: [20, 18, (pen) => sweater(pen, false)],
    armor100: [23, 21, (pen) => sweater(pen, true)],
    boost: [
        20,
        25,
        ({ shape, line, disc }) => {
            disc(10, 3, 2, X.ink, X.gold)
            shape('M7.6 4.4H12.4V7H7.6Z', X.gold)
            disc(10, 15, 8.6, '#a95cf0')
            shape(
                'M10 9.6L11.6 13.2L15.4 13.6L12.6 16.2L13.4 20L10 18L6.6 20L7.4 16.2L4.6 13.6L8.4 13.2Z',
                X.goldHi,
                '#5f2a99',
                0.8,
            )
            line('M3.6 12.4Q4.8 9 7.4 8', '#ead0ff', 1.4)
        },
    ],
})

function sweater({ shape, line }: Pick<Pen, 'shape' | 'line'>, heavy: boolean) {
    const [main, trim, w, h] = heavy
        ? (['#ff5c69', '#ffffff', 23, 21] as const)
        : (['#ffd34d', '#8d4a1d', 20, 18] as const)
    const c = w / 2
    const cuff = h - 6
    shape(
        `M${c - 4} 1.4L${c - 7} 3L1 ${cuff}L4.4 ${cuff + 2}L6 ${cuff - 4}V${h - 1}H${w - 6}V${cuff - 4}L${w - 4.4} ${cuff + 2}L${w - 1} ${cuff}L${c + 7} 3L${c + 4} 1.4Q${c} 4.4 ${c - 4} 1.4Z`,
        main,
    )
    line(`M${c - 3.6} 2.2Q${c} 5 ${c + 3.6} 2.2M6.6 ${h - 2.4}H${w - 6.6}`, trim, 1.4)
    line(`M1.8 ${cuff}L4.4 ${cuff + 1.2}M${w - 1.8} ${cuff}L${w - 4.4} ${cuff + 1.2}`, trim, 1.4)
    let zigzag = `M6.8 ${h / 2 + 1}`
    for (let x = 6.8, up = true; x + 1.8 <= w - 6.5; x += 1.8, up = !up)
        zigzag += `l1.8 ${up ? -2 : 2}`
    line(zigzag, trim, 1.2)
    if (heavy) {
        line(`M7 ${h / 2 + 4}H${w - 7}`, '#ffd76a', 1.4)
        line(`M4 ${h / 2}L6.4 ${h / 2 + 1}M${w - 4} ${h / 2}L${w - 6.4} ${h / 2 + 1}`, trim, 1.3)
    }
}

function cross({ line }: Pick<Pen, 'line'>, x: number, y: number, r: number) {
    line(`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`, X.ink, r * 0.65)
}
