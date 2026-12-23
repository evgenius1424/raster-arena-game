import { shade } from '../canvas'
import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { W } from './palette'

export const weddingItem = collection<ItemId>(W.ink, {
    health5: [11, 14, (pen) => spritz(pen, 11, 14, '#5cc866')],
    health25: [15, 18, (pen) => spritz(pen, 15, 18, '#ffcf3f')],
    health50: [18, 22, (pen) => spritz(pen, 18, 22, '#ff8a34')],
    health100: [22, 27, (pen) => spritz(pen, 22, 27, '#3f9cff')],
    armor50: [20, 24, (pen) => giftBag(pen, 20, 24, '#ffd23f')],
    armor100: [25, 29, (pen) => giftBag(pen, 25, 29, '#f23f4c')],
    boost: [
        28,
        34,
        ({ shape, line }) => {
            line('M14 25Q11 28 14 30Q17 32 14 33.4', W.ink, 1.8)
            line('M14 25Q11 28 14 30Q17 32 14 33.4', W.white, 0.8)
            shape(
                'M14 25Q0 16 1.6 8Q3 1.6 9 2Q12.6 2.6 14 6.4Q15.4 2.6 19 2Q25 1.6 26.4 8Q28 16 14 25Z',
                '#b65cff',
            )
            shape('M12 24.4H16L15 27H13Z', '#8a3ad6', W.ink, 0.8)
            line('M4.6 10Q4.8 5.4 9 4.8', '#f6e6ff', 2.2)
            line('M22.6 12Q20.6 17.6 15.6 21', '#8a3ad6', 1.6)
            line('M18 5.6Q21.6 5.2 22.8 8', '#e3c2ff', 1.2)
        },
    ],
})

function spritz({ shape, line, disc }: Pen, w: number, h: number, color: string) {
    const c = w / 2
    const bowl = h * 0.62
    line(`M${c + w * 0.1} ${h * 0.4}L${w * 0.86} 1`, W.ink, 2.4)
    line(`M${c + w * 0.1} ${h * 0.4}L${w * 0.86} 1`, W.white, 1.1)
    line(`M${c} ${bowl}V${h - 2}M${c - w * 0.27} ${h - 1.6}H${c + w * 0.27}`, W.ink, 2.8)
    line(`M${c} ${bowl}V${h - 2}M${c - w * 0.25} ${h - 1.6}H${c + w * 0.25}`, W.white, 1.2)
    const glass = (inset: number, from: number) =>
        `M${w * 0.14 + inset} ${from}Q${-w * 0.02 + inset} ${bowl} ${c} ${bowl + 1 - inset}Q${w * 1.02 - inset} ${bowl} ${w * 0.86 - inset} ${from}Z`
    shape(glass(0, 2), '#f2f6ffc0')
    shape(glass(0, h * 0.16), color)
    line(`M${w * 0.18} ${h * 0.2}H${w * 0.82}`, shade(color, 0.5), 1)
    if (w > 14) {
        disc(w * 0.17, h * 0.13, w * 0.13, W.marigold)
        disc(w * 0.17, h * 0.13, w * 0.06, W.goldHi, W.goldHi)
    }
    const arm = w * 0.16
    const y = h * 0.4
    const cross = `M${c - arm} ${y}H${c + arm}M${c} ${y - arm}V${y + arm}`
    line(cross, W.ink, w * 0.2)
    line(cross, '#ffffff', w * 0.12)
}

function giftBag({ shape, line, disc }: Pen, w: number, h: number, color: string) {
    const c = w / 2
    const top = h * 0.34
    shape(
        `M${w * 0.2} ${top + 1}L${w * 0.14} ${h * 0.16}L${w * 0.34} ${h * 0.24}L${w * 0.46} ${h * 0.1}L${w * 0.6} ${h * 0.24}L${w * 0.8} ${h * 0.13}L${w * 0.8} ${top + 1}Z`,
        W.white,
    )
    const handle = `M${w * 0.32} ${top + 1.6}Q${w * 0.32} 1.2 ${c} 1.2Q${w * 0.68} 1.2 ${w * 0.68} ${top + 1.6}`
    line(handle, W.ink, 2.8)
    line(handle, shade(color, 0.4), 1.3)
    shape(`M1.6 ${top}H${w - 1.6}L${w - 2.6} ${h - 1}H2.6Z`, color)
    shape(
        `M${w * 0.76} ${top}H${w - 1.6}L${w - 2.6} ${h - 1}H${w * 0.74}Z`,
        shade(color, -0.2),
        W.ink,
        0.7,
    )
    line(`M4.4 ${top + 2.6}V${h - 4}`, shade(color, 0.55), 1.3)
    const [x, y, s] = [w * 0.42, h * 0.64, w * 0.15]
    shape(
        `M${x} ${y + s * 1.2}Q${x - s * 1.8} ${y} ${x - s} ${y - s * 0.8}Q${x - s * 0.3} ${y - s} ${x} ${y - s * 0.2}Q${x + s * 0.3} ${y - s} ${x + s} ${y - s * 0.8}Q${x + s * 1.8} ${y} ${x} ${y + s * 1.2}Z`,
        W.white,
        W.ink,
        0.8,
    )
    disc(w * 0.86, h * 0.4, 0.7, W.ink)
}
