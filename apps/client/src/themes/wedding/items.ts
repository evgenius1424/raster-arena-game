import { shade } from '../canvas'
import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { W } from './palette'
import { rose } from './weapons'

export const weddingItem = collection<ItemId>(W.ink, {
    health5: [11, 14, (pen) => coupe(pen, 11, 14, '#5cc866')],
    health25: [15, 18, (pen) => coupe(pen, 15, 18, '#ffcf3f')],
    health50: [18, 22, (pen) => coupe(pen, 18, 22, '#ff8a34')],
    health100: [22, 27, (pen) => coupe(pen, 22, 27, '#3f9cff')],
    armor50: [22, 22, (pen) => present(pen, 22, 22, '#ffd23f')],
    armor100: [27, 27, (pen) => present(pen, 27, 27, '#f23f4c')],
    boost: [
        30,
        28,
        (pen) => {
            const { shape, line, disc } = pen
            shape(
                'M15 26Q1 17 2.6 9Q4 2 10 2.4Q13.6 3 15 7Q16.4 3 20 2.4Q26 2 27.4 9Q29 17 15 26Z',
                '#b65cff',
            )
            line('M5.4 10Q5.6 5.6 9.6 5', '#f1dcff', 1.8)
            for (const [x, y, color] of [
                [9, 12, W.white],
                [15, 13.4, '#e3c2ff'],
                [21, 12, W.white],
                [12, 18, '#e3c2ff'],
                [18, 18, W.white],
            ] as const)
                rose(pen, x, y, 2.7, color)
            disc(15, 7.6, 1.5, W.gold)
        },
    ],
})

function coupe({ shape, line, disc }: Pen, w: number, h: number, color: string) {
    const c = w / 2
    const bowl = h * 0.58
    line(`M${c} ${bowl}V${h - 2}M${c - w * 0.28} ${h - 1.6}H${c + w * 0.28}`, W.ink, 2.8)
    line(`M${c} ${bowl}V${h - 2}M${c - w * 0.26} ${h - 1.6}H${c + w * 0.26}`, W.white, 1.2)
    shape(`M1 1.6H${w - 1}Q${w - 0.6} ${bowl} ${c} ${bowl + 1}Q0.6 ${bowl} 1 1.6Z`, color)
    line(`M1.6 2.2H${w - 1.6}`, '#ffffff', 1.4)
    line(
        `M${w * 0.18} ${h * 0.18}Q${w * 0.18} ${h * 0.36} ${w * 0.3} ${h * 0.46}`,
        shade(color, 0.62),
        1.2,
    )
    const arm = w * 0.17
    const y = h * 0.31
    const cross = `M${c - arm} ${y}H${c + arm}M${c} ${y - arm}V${y + arm}`
    line(cross, W.ink, w * 0.2)
    line(cross, '#ffffff', w * 0.12)
    if (w > 16) disc(w * 0.78, h * 0.14, 0.5, '#ffffff', '#ffffff')
}

function present({ shape, line, disc }: Pen, w: number, h: number, color: string) {
    const c = w / 2
    shape(`M2.6 ${h * 0.42}H${w - 2.6}V${h - 1}H2.6Z`, color)
    shape(`M1 ${h * 0.3}H${w - 1}V${h * 0.48}H1Z`, shade(color, 0.22))
    line(`M4.4 ${h * 0.56}V${h - 3}`, shade(color, 0.5), 1.2)
    shape(`M${c - 2} ${h * 0.3}H${c + 2}V${h - 1}H${c - 2}Z`, W.white, W.ink, 0.8)
    line(`M4 ${h * 0.72}H${w * 0.36}M${w * 0.64} ${h * 0.72}H${w - 4}`, '#ffffff70', 1)
    shape(
        `M${c} ${h * 0.29}Q${c - w * 0.36} ${h * 0.3} ${c - w * 0.32} ${h * 0.1}Q${c - w * 0.16} ${-h * 0.02} ${c} ${h * 0.29}ZM${c} ${h * 0.29}Q${c + w * 0.36} ${h * 0.3} ${c + w * 0.32} ${h * 0.1}Q${c + w * 0.16} ${-h * 0.02} ${c} ${h * 0.29}Z`,
        W.white,
    )
    disc(c, h * 0.27, w * 0.08, W.lace)
}
