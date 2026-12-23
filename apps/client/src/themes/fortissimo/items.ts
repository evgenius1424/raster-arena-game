import { shade } from '../canvas'
import { collection, type Pen } from '../illustration'
import type { ItemId } from '../types'
import { F } from './palette'

export const fortissimoItem = collection<ItemId>(F.ink, {
    health5: [15, 12, (pen) => teacup(pen, 0.62, '#5cc866')],
    health25: [18, 15, (pen) => teacup(pen, 0.76, '#ffcf3f')],
    health50: [22, 18, (pen) => teacup(pen, 0.92, '#ff8a34')],
    health100: [27, 22, (pen) => teacup(pen, 1.12, '#3f9cff')],
    armor50: [23, 20, (pen) => score(pen, 23, 20, '#ffd23f')],
    armor100: [28, 24, (pen) => score(pen, 28, 24, '#f23f4c')],
    boost: [
        26,
        29,
        ({ shape, line, disc }) => {
            shape('M7 12L19 12L14.6 24L18 28H8L11.4 24Z', '#fff6e6')
            line('M10 14L12.4 23M16 14L13.6 23M13 14V23', '#cbb8dc', 0.8)
            shape('M9.4 20.4H16.6V23.4H9.4Z', '#b65cff')
            for (const [x, y] of [
                [5.4, 10],
                [20.6, 10],
                [9, 4.8],
                [17, 4.8],
                [13, 10.4],
            ] as const) {
                line(`M${x} ${y}L13 15`, '#3f8a56', 1.4)
                rose(shape, disc, line, x, y)
            }
        },
    ],
})

function rose(shape: Pen['shape'], disc: Pen['disc'], line: Pen['line'], x: number, y: number) {
    shape(`M${x - 5} ${y + 2}q3 -1 4 3q-4 1 -4 -3Z`, '#4fa668', F.ink, 0.6)
    disc(x, y, 3.9, '#b65cff')
    line(`M${x - 2.2} ${y}q2 -3 4.2 -.2q0 2.4 -2.4 2.2q-1.4 -.6 -.4 -1.8`, '#f3dcff', 0.9)
}

function teacup({ shape, line }: Pen, s: number, color: string) {
    const p = (x: number, y: number) => `${(12 + x) * s} ${(9.6 + y) * s}`
    line(`M${p(6, -3)}Q${p(11.4, -3)} ${p(9.6, 1)}Q${p(8, 3)} ${p(4.6, 2.6)}`, F.ink, 3 * s)
    line(`M${p(6, -3)}Q${p(11.4, -3)} ${p(9.6, 1)}Q${p(8, 3)} ${p(4.6, 2.6)}`, F.ivory, 1.4 * s)
    shape(`M${p(-11, 5.4)}H${23 * s}Q${p(8, 9)} ${p(0, 9)}Q${p(-8, 9)} ${p(-11, 5.4)}Z`, F.ivory)
    line(`M${p(-8, 6.6)}H${20 * s}`, F.brass, 1.2 * s)
    shape(`M${p(-8, -6)}H${19.6 * s}Q${p(8, 5.6)} ${p(0, 6)}Q${p(-8, 5.6)} ${p(-8, -6)}Z`, color)
    line(`M${p(-6.4, -4)}Q${p(-6.2, 1.6)} ${p(-3.6, 3.6)}`, shade(color, 0.6), 1.5 * s)
    line(`M${p(-7.6, -5.8)}H${19.2 * s}`, F.ivory, 1.4 * s)
    line(`M${p(-3.4, -0.4)}H${15.4 * s}M${p(0, -3.8)}V${12.6 * s}`, F.ink, 4 * s)
    line(`M${p(-3.4, -0.4)}H${15.4 * s}M${p(0, -3.8)}V${12.6 * s}`, '#ffffff', 2.3 * s)
}

function score({ shape, line, disc }: Pen, w: number, h: number, color: string) {
    const c = w / 2
    shape(
        `M1 3Q${c * 0.6} 1 ${c} 4Q${w - c * 0.6} 1 ${w - 1} 3V${h - 3}Q${w - c * 0.6} ${h - 5} ${c} ${h - 1}Q${c * 0.6} ${h - 5} 1 ${h - 3}Z`,
        color,
    )
    shape(
        `M3 4.4Q${c * 0.6} 2.8 ${c} 5.6Q${w - c * 0.6} 2.8 ${w - 3} 4.4V${h - 5}Q${w - c * 0.6} ${h - 6.6} ${c} ${h - 3.4}Q${c * 0.6} ${h - 6.6} 3 ${h - 5}Z`,
        F.ivory,
        F.ink,
        0.7,
    )
    for (let y = 7; y < h - 7; y += 2.1)
        line(
            `M4.6 ${y}Q${c * 0.6} ${y - 1.2} ${c - 1.4} ${y + 1}M${c + 1.4} ${y + 1}Q${w - c * 0.6} ${y - 1.2} ${w - 4.6} ${y}`,
            '#a08a7c',
            0.6,
        )
    for (const [x, y] of [
        [0.32, 0.5],
        [0.68, 0.42],
        [0.8, 0.6],
    ] as const) {
        disc(w * x, h * y, 1.3, F.ink, F.ink)
        line(`M${w * x + 1.1} ${h * y}V${h * y - 5}`, F.ink, 0.9)
    }
    line(`M${c} 5V${h - 3}`, F.ink, 0.9)
}
