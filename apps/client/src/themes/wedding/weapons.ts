import { armory, design, type Pen } from '../illustration'
import { W } from './palette'

const FACETS = ['#8d86b0', '#c9c4e4', '#f6f2ff', '#e6a8cc', '#9fd0ea', '#6f6894']
const HEART =
    'M22 16Q14 10.4 15 5.4Q16 1.6 19.4 2.4Q21.4 3 22 5.4Q22.6 3 24.6 2.4Q28 1.6 29 5.4Q30 10.4 22 16Z'

export const arsenal = [
    design(
        6,
        11,
        null,
        ({ shape, line, disc }) => {
            shape('M0.6 7.8H9V12.2H0.6Q-0.6 10 0.6 7.8Z', W.black)
            line('M2 9H8', W.blackHi, 0.9)
            disc(6.4, 10.4, 0.9, W.pink)
            line('M9 10H19', W.ink, 3.6)
            line('M9 10H19', W.steel, 2)
            line('M13.6 8.6V11.4', W.steelDark, 0.8)
            shape('M18 7H20.4V13H18Z', W.black, W.ink, 0.8)
            shape(
                'M20 1.6Q20 0 21.6 0H26.4Q28 0 28 1.6V18.4Q28 20 26.4 20H21.6Q20 20 20 18.4Z',
                W.black,
            )
            shape('M21.4 2.2H26.6V17.8H21.4Z', '#ff9cc0', W.ink, 0.5)
            shape('M21.6 17.6V11Q24 8 26.4 11V17.6Z', '#7a5ad0', '#7a5ad0', 0.2)
            disc(24, 7.4, 1.9, W.skinPale, W.skinPale)
            line('M22.4 4.4V9.6', '#ffffff', 0.9)
        },
        { reach: 11 },
    ),
    design(8, 20, 20, ({ shape, line, disc }) => {
        shape('M5 11H11L10.4 19H6Z', W.pink)
        shape(
            'M1.6 5.6Q1.6 4 3.4 4H18Q20 4 21 6L24.6 7.4V12.6L21 13.6H3.4Q1.6 13.6 1.6 12Z',
            W.pinkHi,
        )
        line('M4 5.8H17', '#ffffff', 1.3)
        shape('M5 13.4V6.8Q5 5.6 6.2 5.6H12.4Q13.6 5.6 13.6 6.8V13.4Z', '#b9f0f8', W.ink, 0.7)
        shape('M5.4 13V9.4Q9.4 8.2 13.2 9.4V13Z', W.aqua, W.aqua, 0.2)
        for (const [x, y] of [
            [7.4, 11],
            [10.6, 10.6],
            [9, 7.4],
        ] as const)
            disc(x, y, 0.7, '#ffffff', '#ffffff')
        shape('M24 5.4H26.4V14.6H24Z', W.pink, W.ink, 0.8)
        line('M27 10A2.8 3.4 0 1 0 27 10.1', W.ink, 2.6)
        line('M27 10A2.8 3.4 0 1 0 27 10.1', W.marigold, 1.2)
        disc(17.4, 9, 1.5, W.marigold, W.ink)
    }),
    design(9, 21, 21, ({ shape, line, disc }) => {
        shape('M6 11.4H11L10 19H6.6Z', W.black)
        shape('M2 5H28Q30.6 10 28 15H2Q0.6 10 2 5Z', W.black)
        line('M3.6 6.8H26.6', W.blackHi, 1.3)
        for (const [x, color] of [
            [6, W.pink],
            [12, W.marigold],
            [18, W.aqua],
        ] as const)
            shape(`M${x} 5H${x + 3.6}L${x + 5.4} 15H${x + 1.8}Z`, color, W.ink, 0.6)
        shape('M27 3.6H30.6V16.4H27Z', W.gold)
        line('M28 5V15', W.goldHi, 0.8)
        for (const [x, y, color] of [
            [31, 6, W.pink],
            [31.4, 10, W.aqua],
            [30.8, 13.6, W.marigold],
        ] as const)
            disc(x, y, 0.9, color, W.ink)
    }),
    design(
        10,
        19,
        21,
        ({ shape, line, disc }) => {
            shape('M3 18.6V4Q3 -4 11.4 -4H15.6Q24 -4 24 4V18.6Z', W.white)
            shape(
                'M20.4 -2.4Q24 -0.6 24 4V18.6H21.4V4Q21.4 0 20.4 -2.4Z',
                W.creamDark,
                W.creamDark,
                0.2,
            )
            line('M5.4 14V4Q5.6 -1.4 10.4 -1.8', '#ffffff', 1.4)
            shape('M8 0H19.4V4.6H8Z', '#1f2a3a', W.ink, 0.7)
            line('M9.8 2.4H12M13.4 2.4H14.6M16 2.4H17.8', W.aqua, 1.3)
            shape('M7 7.4H20.6V16.4H7Z', '#4a4356', W.ink, 0.8)
            disc(13.8, 11, 3.2, W.pink)
            disc(13.8, 11, 1.2, '#4a4356')
            line('M8.6 15H19', W.gold, 1.3)
            shape('M24 7H29.4V13H24Z', W.gold, W.ink, 0.9)
            line('M25 8.4H28.4', W.goldHi, 0.8)
            shape('M4 18H8V20H4ZM19 18H23V20H19Z', W.ink)
        },
        { tall: 5 },
    ),
    design(11, 24, 24, (pen) => {
        const { shape, line, disc } = pen
        shape('M3 9H21Q23 9 23 11V14.6Q23 17 20.6 17H4Q1.6 17 1.6 14.6V10.6Q1.6 9 3 9Z', W.black)
        line('M4 10.6H20', W.blackHi, 1)
        disc(6, 13.6, 1.9, W.steelDark)
        disc(6, 13.6, 0.8, W.steel, W.steel)
        disc(18, 13.6, 1.9, W.steelDark)
        disc(18, 13.6, 0.8, W.steel, W.steel)
        shape('M9.4 11.6H14.8V15.6H9.4Z', W.aqua, W.ink, 0.6)
        line('M3.6 9V3', W.ink, 2.2)
        line('M3.6 9V3', W.steel, 0.9)
        shape('M22 8.4H27V13H22Z', W.steelDark, W.ink, 0.8)
        drone(pen, 26.4, 6.6, 0.74)
    }),
    design(13, 28, 26, ({ shape, line, disc }) => {
        shape('M2 11.6H19V18.4H2Z', '#f1eaf2')
        shape('M2 11.6L3.4 2.4H19.4L19 11.6Z', W.white)
        shape('M5 4H17.8L17.4 10H4.2Z', W.black, W.ink, 0.6)
        line('M6.4 5.4H16.4', '#d6f3ff', 1.1)
        line('M3.4 13.4H17.4', '#ffffff', 1)
        disc(10.6, 15.4, 1, W.aqua)
        line('M17 10.4H31', W.ink, 4)
        line('M17 10.4H31', W.steel, 2.4)
        line('M17.4 9.7H30', '#ffffff', 0.7)
        line('M24 5.2A5 5 0 1 0 24.1 5.2', W.ink, 3.4)
        line('M24 5.2A5 5 0 1 0 24.1 5.2', W.steel, 1.9)
        shape('M29.6 6.2L32.6 3.4H36.4L41 10L36.4 16.6H32.6L29.6 13.8Z', W.diamond)
        line('M32.6 3.4L34 10L32.6 16.6M36.4 3.4L34 10L36.4 16.6M29.6 10H41', '#6bb4d6', 0.8)
        line('M31.4 6.4L33 4.8', '#ffffff', 1.2)
    }),
    design(8, 21, 18, ({ shape, line, disc }) => {
        shape('M2 4.4Q2 2.4 4 2.4H20Q22 2.4 22 4.4V15.6Q22 17.6 20 17.6H4Q2 17.6 2 15.6Z', W.white)
        shape('M2 11H22V15.6Q22 17.6 20 17.6H4Q2 17.6 2 15.6Z', '#b9a4ec')
        line('M4 4.2H16', '#ffffff', 1)
        for (const [i, color] of [W.pink, W.marigold, W.aqua].entries())
            line(`M${8 + i * 1.8} 2.8V10.6`, color, 1.6)
        shape('M4 5H7V7.6H4Z', '#ffe9b0', W.ink, 0.6)
        shape('M5 0.2H9V2.6H5Z', W.pink, W.ink, 0.8)
        line('M5 14.6H17', W.ink, 1.6)
        shape('M20 4.6H25V15.4H20Z', W.black)
        shape('M24.4 3.4H28.6V16.6H24.4Z', W.blackHi)
        disc(28.4, 10, 1.1, W.aqua, W.ink)
        line('M25.8 5V15', '#d9d2e4', 0.8)
    }),
    design(8, 21, 18, ({ shape, line, disc }) => {
        shape('M1 7.4H12V12.6H1Q-0.4 10 1 7.4Z', W.black)
        line('M2.6 8.8H10.6', W.blackHi, 0.9)
        disc(8.4, 10.8, 0.9, W.aqua)
        line('M2 12.4Q0 17 5 18.6', W.black, 1.6)
        line('M12 10H17', W.ink, 3.2)
        line('M12 10H17', W.steel, 1.6)
        line(HEART, W.ink, 4.8)
        line(HEART, '#ff4f9a', 3)
        line(HEART, '#ffe6f2', 1.1)
        line('M27.4 10H29', W.ink, 3)
        line('M27.4 10H29', '#ffe6f2', 1.4)
    }),
    design(
        11,
        25,
        26,
        (pen) => {
            const { shape, line } = pen
            shape('M6 12H12L11 19H7Z', W.black)
            shape('M2 10.6H29Q31 13 29 15.6H2Q0.6 13 2 10.6Z', W.black)
            line('M4 12H27', W.blackHi, 1)
            for (const [x, color] of [
                [15, W.pink],
                [19, W.marigold],
                [23, W.aqua],
            ] as const)
                line(`M${x} 13.8h1.6`, color, 1.4)
            line('M9 10.6Q8 4 12 2M25 10.6Q27 4 23 2', W.ink, 3)
            line('M9 10.6Q8 4 12 2M25 10.6Q27 4 23 2', W.steel, 1.4)
            shape('M29 7H36V13H29Z', W.steelDark, W.ink, 0.9)
            line('M30.6 8.4H35', W.steel, 0.9)
            mirrorBall(pen, 17.4, 0.6, 9)
        },
        { tall: 10 },
    ),
]

export const weddingWeapon = armory(W.ink, arsenal)

export function drone({ shape, line, disc }: Pen, x: number, y: number, s: number) {
    const p = (dx: number, dy: number) => `${x + dx * s} ${y + dy * s}`
    line(`M${p(-9, -2)}L${p(0, 0.2)}L${p(9, -2)}`, W.ink, 3.4 * s)
    line(`M${p(-9, -2)}L${p(0, 0.2)}L${p(9, -2)}`, W.steel, 1.8 * s)
    for (const side of [-1, 1]) {
        line(`M${p(side * 9, -1)}V${y - 4.6 * s}`, W.ink, 2 * s)
        shape(
            `M${p(side * 9 - 5.4, -5)}Q${p(side * 9, -6.8)} ${p(side * 9 + 5.4, -5)}Q${p(side * 9, -3.6)} ${p(side * 9 - 5.4, -5)}Z`,
            '#d6f3ffd0',
            W.ink,
            Math.max(0.6, 0.8 * s),
        )
    }
    shape(
        `M${p(-5, -2)}Q${p(0, -4.4)} ${p(5, -2)}L${p(5.6, 1)}Q${p(0, 4)} ${p(-5.6, 1)}Z`,
        W.white,
        W.ink,
        1.2 * s,
    )
    disc(x + 3 * s, y + 1.8 * s, 2 * s, W.black)
    disc(x + 3.4 * s, y + 1.6 * s, 0.8 * s, W.aqua, W.aqua)
    disc(x - 2.8 * s, y - 0.6 * s, 0.8 * s, '#ff5a6e', '#ff5a6e')
}

export function mirrorBall({ shape, disc }: Pen, x: number, y: number, r: number) {
    disc(x, y, r, '#5b5480')
    const rows = Math.round(r / 1.7)
    const tall = (2 * r) / rows
    for (let row = 0; row < rows; row++) {
        const top = y - r + row * tall
        const half = Math.sqrt(r * r - (top + tall / 2 - y) ** 2) - 0.7
        const count = Math.max(2, Math.round(half * 1.1))
        for (let i = 0; i < count; i++) {
            const left = x - Math.cos((Math.PI * i) / count) * half
            const right = x - Math.cos((Math.PI * (i + 1)) / count) * half
            if (right - left < 0.7) continue
            const color = FACETS[(i * 5 + row * 3 + ((i * row) % 4)) % FACETS.length]!
            shape(
                `M${left + 0.25} ${top + 0.3}H${right - 0.25}V${top + tall - 0.3}H${left + 0.25}Z`,
                color,
                color,
                0.2,
            )
        }
    }
    disc(x - r * 0.42, y - r * 0.42, r * 0.13, '#ffffff', '#ffffff')
}
