import { armory, design, type Pen } from '../illustration'
import { W } from './palette'

export const arsenal = [
    design(
        6,
        11,
        null,
        (pen) => {
            const { shape, line } = pen
            shape('M1 8.6L13 7V13L1 11.4Z', W.leaf)
            line('M2.4 9.6L12 8.8M2.4 10.8L12 11.6', W.leafDark, 0.8)
            shape('M5 7.4H8.4V12.8H5Z', W.white, W.ink, 0.8)
            line('M6.6 12.8Q5 16 3 16.6M7.4 12.8Q8.6 15.6 7.6 18', W.white, 1.3)
            shape(
                'M12 4Q16 -0.6 22 1.6Q28 4 27.4 10Q28 16 22 18.4Q16 20.6 12 16Q9.6 10 12 4Z',
                W.leaf,
            )
            rose(pen, 15.4, 5.6, 3.4, W.white)
            rose(pen, 21.6, 4.8, 3.6, W.rose)
            rose(pen, 15.6, 14, 3.5, W.rose)
            rose(pen, 22, 15, 3.4, W.white)
            rose(pen, 24.2, 10, 3.2, W.rose)
            rose(pen, 18.6, 9.8, 3.9, W.red)
        },
        { reach: 11 },
    ),
    design(8, 20, 20, ({ shape, line, disc }) => {
        shape('M6 13H11L10 18.6H6.6Z', W.goldDark)
        shape('M3 10.4H27V13.4H3Z', W.gold)
        line('M4.4 11.2H26', W.goldHi, 0.9)
        shape('M26 9.4H28.6V14.4H26Z', W.goldDark, W.ink, 0.8)
        shape('M4 10.6Q0.6 6 4.4 2.6H15.6Q19.4 6 16 10.6Z', '#e6f6f4d0')
        for (const [x, y, color] of [
            [5.4, 8.8, W.rose],
            [9.8, 9, W.white],
            [14, 8.8, '#8cc9dd'],
            [7.4, 6.2, '#f4cf74'],
            [12, 6.2, W.rose],
            [15.4, 6, W.white],
            [4.6, 5.2, '#8cc9dd'],
        ] as const)
            almond(shape, x, y, color)
        line('M4.4 7.4Q4 5.4 5.4 4', '#ffffff', 1.1)
        shape('M4 1H16V3.2H4Z', W.red, W.ink, 0.8)
        disc(10, 0.9, 1.1, W.roseHi)
        shape(
            'M21 10.4Q17 5.6 19.4 5.4Q21.4 6.4 21 10.4Q22 6 24.4 6.6Q25 8.4 21 10.4Z',
            W.rose,
            W.ink,
            0.7,
        )
    }),
    design(9, 21, 21, ({ shape, line, disc }) => {
        shape('M2 12.6Q1 6.8 6 6.8L20 6.2L30 2.6V17.4L20 13.8L6 13.4Z', W.white)
        shape('M30 2.6Q32.6 10 30 17.4Q28 10 30 2.6Z', W.lace, W.ink, 0.8)
        line('M6 8.4L20 8L28.6 5', '#ffffff', 1.2)
        line('M8 13.2L20 13L29 16', W.laceDark, 0.9)
        shape('M11 5.8H15V14.2H11Z', W.rose, W.ink, 0.8)
        line('M13 5.8Q9 1.6 10.6 1Q13.4 1.6 13 5.8Q16.6 1.6 17 3.2Q16.8 5.4 13 5.8', W.rose, 1.4)
        for (const [x, y] of [
            [27, 7.6],
            [28.4, 10.4],
            [26.8, 12.8],
            [25, 10],
        ] as const)
            line(`M${x} ${y}l1.6 -.7`, '#cdb694', 1.3)
        disc(4.6, 10, 1, W.gold)
    }),
    design(
        10,
        19,
        21,
        ({ shape, line, disc }) => {
            shape('M6 5V-2Q9 -4.6 12.6 -2V5Z', '#dba05a')
            shape('M14 5V-0.4Q17.6 -3 21 -0.4V5Z', '#dba05a')
            line('M7.6 3.6V-1Q9 -2.4 11 -1M15.6 3.6V0.6Q17.4 -0.8 19.4 0.6', '#ffd9a0', 1)
            shape('M2.4 17V7Q2.4 4 5.6 4H22.4Q25.6 4 25.6 7V17Z', W.silver)
            line('M4.6 7Q5 5.6 7 5.6H17', '#ffffff', 1.4)
            shape('M1.6 16.4H26.4V19H1.6Z', W.iron)
            line('M2.6 11.4H25.4', W.rose, 2.8)
            shape('M13 11.4L7.4 7.4V15.4ZM13 11.4L18.6 7.4V15.4Z', W.rose, W.ink, 0.8)
            disc(13, 11.4, 1.4, W.roseHi)
            shape('M25.4 8.4H29.4V11.6H25.4Z', W.iron, W.ink, 0.8)
        },
        { tall: 5 },
    ),
    design(11, 24, 24, ({ shape, line }) => {
        shape('M1.6 4Q0 10 1.6 16H16Q21 15.6 25 12.8H34V7.2H25Q21 4.4 16 4Z', W.glass)
        shape('M24.6 7H34V13H24.6Q26 10 24.6 7Z', W.gold)
        line('M27 8.6H33', W.goldHi, 1)
        shape('M33 6H36Q37.6 10 36 14H33Z', '#d9ab74')
        shape('M6 4.4H15V15.6H6Z', W.white, W.ink, 0.7)
        line('M7.8 7.4H13.2M7.8 12.8H13.2', W.gold, 1.1)
        line('M9 10.1H12', W.rose, 1.6)
        line('M3.6 6Q3 8 3.2 10M17 6Q21 6.6 23.4 8.4', W.glassHi, 1.3)
    }),
    design(13, 28, 26, ({ shape, line, disc }) => {
        shape('M2 12H19V18.4H2Z', '#7d2745')
        shape('M2 12L4 2.6H19.6L19 12Z', '#a5395c')
        shape('M5.6 4.4H17.6L17 10.4H4.6Z', W.roseHi, W.ink, 0.6)
        line('M3.4 14H17.4', '#d2708c', 1)
        disc(10.6, 15.2, 1, W.gold)
        line('M17 10.4H31', W.ink, 4)
        line('M17 10.4H31', W.gold, 2.4)
        line('M17.4 9.7H30', W.goldHi, 0.7)
        line('M24 5.2A5 5 0 1 0 24.1 5.2', W.ink, 3.4)
        line('M24 5.2A5 5 0 1 0 24.1 5.2', W.gold, 1.9)
        shape('M30 6.4L33.6 3.2L41 10L33.6 16.8L30 13.6Z', W.diamond)
        line('M33.6 3.2L34.6 10L33.6 16.8M30 6.4L34.6 10L30 13.6M34.6 10H41', '#6bb4d6', 0.8)
        line('M31.6 6.6L33.4 5', '#ffffff', 1.2)
    }),
    design(
        8,
        21,
        18,
        ({ shape, line, disc }) => {
            line('M10 -1A2 2 0 1 0 10.1 -1', W.ink, 2.4)
            line('M10 -1A2 2 0 1 0 10.1 -1', W.gold, 1.1)
            shape('M2 17V8Q2 3 10 2.6Q18 3 18 8V17Z', '#e8f3ef8c')
            dove(shape, line, disc, 9.6, 11.4, 0.62)
            for (const x of [5, 8.4, 11.8, 15.2])
                line(`M${x} 17V${x === 5 || x === 15.2 ? 4 : 3}`, W.ink, 1.7)
            for (const x of [5, 8.4, 11.8, 15.2])
                line(`M${x} 17V${x === 5 || x === 15.2 ? 4 : 3}`, W.goldHi, 0.8)
            line('M2 9H18', W.gold, 1.2)
            shape('M1 16H19V19H1Z', W.gold)
            shape('M18 6.4L28.6 4.4V15.6L18 13.6Z', W.goldDark)
            line('M19.6 8L27.4 6.4', W.goldHi, 1)
        },
        { tall: 3 },
    ),
    design(8, 21, 18, ({ shape, line, disc }) => {
        shape('M1 8.4L18 7V13L1 11.6Z', W.iron)
        line('M2.6 9.2L16.6 8.2', '#8d869e', 1)
        disc(8.6, 10, 1.2, '#ff5a63')
        shape('M17 6H20V14H17Z', W.gold, W.ink, 0.8)
        disc(24.4, 10, 5.2, W.silver)
        line(
            'M21 6.4L28 13.4M20 9.4L25.2 14.8M23.6 5L29.2 10.4M21 13.6L28 6.6M20 10.6L25.2 5.2M23.6 15L29.2 9.6',
            W.silverDark,
            0.7,
        )
        line('M21.4 7.6Q23 5.6 25 5.8', '#ffffff', 1.1)
        line('M1.4 10.6Q-0.6 14 3 17', W.iron, 1.6)
    }),
    design(
        11,
        25,
        26,
        (pen) => {
            const { shape, line, disc } = pen
            shape('M3 16.6H31V19.2H3Z', W.gold)
            tier(pen, 5, 9.6, 24, 7)
            tier(pen, 9, 3, 16, 6.6)
            tier(pen, 12.6, -2.6, 8.8, 5.6)
            for (const x of [9, 17, 25]) rose(pen, x, 14.4, 1.8, W.rose)
            shape('M28.6 8.4H36V11.6H28.6Z', W.goldDark, W.ink, 0.8)
            line('M15.2 -3V-7M18.8 -3V-7', W.ink, 2.8)
            line('M18.8 -3.4V-6.4', W.white, 1.4)
            disc(15.2, -8, 1.4, W.skin)
            disc(18.8, -8, 1.4, W.skin)
        },
        { tall: 10 },
    ),
]

export const weddingWeapon = armory(W.ink, arsenal)

export function rose({ line, disc }: Pen, x: number, y: number, r: number, color: string) {
    disc(x, y, r, color)
    line(
        `M${x - r * 0.6} ${y}q${r * 0.6} ${-r * 0.9} ${r * 1.2} 0q0 ${r * 0.7} ${-r * 0.7} ${r * 0.6}q${-r * 0.4} ${-r * 0.2} ${-r * 0.1} ${-r * 0.5}`,
        '#8a2c4a90',
        Math.max(0.6, r * 0.24),
    )
}

export function dove(
    shape: Pen['shape'],
    line: Pen['line'],
    disc: Pen['disc'],
    x: number,
    y: number,
    s: number,
) {
    const p = (dx: number, dy: number) => `${x + dx * s} ${y + dy * s}`
    shape(
        `M${p(-11, 2)}L${p(-6, -1)}Q${p(-1, -4)} ${p(4, -3)}Q${p(6, -6)} ${p(9, -5)}L${p(12, -3.4)}L${p(9, -2.4)}Q${p(8, 3)} ${p(1, 4)}Q${p(-5, 4)} ${p(-11, 2)}Z`,
        W.white,
        W.ink,
        Math.max(0.7, s),
    )
    shape(
        `M${p(1, -1)}Q${p(-3, -11)} ${p(-10, -11.6)}Q${p(-9, -4)} ${p(-3, 1.4)}Z`,
        '#ffffff',
        W.ink,
        Math.max(0.7, s),
    )
    line(`M${p(-7, -8.6)}L${p(-2, -1)}`, W.laceDark, 0.7)
    disc(x + 8 * s, y - 3.8 * s, 0.4 * s, W.ink)
}

export function tier({ shape, line, disc }: Pen, x: number, y: number, w: number, h: number) {
    shape(`M${x} ${y}H${x + w}V${y + h}H${x}Z`, W.white)
    line(`M${x + w - 1.4} ${y + 1.6}V${y + h - 1}`, W.laceDark, 1.2)
    const count = Math.round(w / 4)
    const step = w / count
    let icing = `M${x} ${y}`
    for (let i = 0; i < count; i++) icing += `q${step / 2} ${h * 0.62} ${step} 0`
    shape(`${icing}Z`, W.rose, W.ink, 0.7)
    for (let i = 1; i < count; i++) disc(x + i * step, y + 0.8, 0.5, W.goldHi, W.goldHi)
}

function almond(shape: Pen['shape'], x: number, y: number, color: string) {
    shape(
        `M${x - 2.4} ${y}Q${x - 1} ${y - 2} ${x + 2.4} ${y - 0.2}Q${x - 0.6} ${y + 2.2} ${x - 2.4} ${y}Z`,
        color,
        W.ink,
        0.7,
    )
}
