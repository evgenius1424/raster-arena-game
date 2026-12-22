import { armory, design, type Pen } from '../illustration'
import { P } from './palette'

const SCALE_GREEN = '#2f9a55'
const SCALE_LIGHT = '#8fdc7c'
const SCALE_DARK = '#165a3a'

export const arsenal = [
    design(
        7,
        11,
        null,
        ({ shape, line, disc }) => {
            line('M1.4 12L19 9.4', P.ink, 4)
            line('M1.6 12L19 9.4', P.wood, 2.4)
            line('M3 11L4.4 12.6M6 10.6L7.4 12.2M9 10.2L10.4 11.8', P.vermilion, 1.2)
            disc(1.8, 12, 1.7, P.gold)
            shape(
                'M23.6 1L25.4 4L28.6 2.8L28.4 6L31.4 8L28.4 10L28.6 13.4L25.4 12.4L23.6 15.4L21.6 12.4L18.4 13.4L18.8 10L16.4 8.4L18.8 6L18.4 2.8L21.6 4Z',
                P.goldDark,
            )
            disc(23.6, 8.2, 5.2, P.gold)
            line('M20.6 5.6Q22.4 3.8 25 4.6', P.goldHi, 1.4)
            line('M20.2 9.4Q23.6 11.6 27 9.4M23.6 3.6V12.8', P.goldDark, 0.8)
            disc(23.6, 8.2, 1.4, P.vermilion)
        },
        { reach: 13 },
    ),
    design(10, 20, 22, ({ shape, line, disc }) => {
        shape('M1 11Q9 11 11 7H26V12H12L7 16Q2 16 1 11Z', P.woodDark)
        line('M2 12Q8 12 11 8H26', P.goldHi, 0.95)
        shape('M9 10Q12 1 21 5L25 10Q22 16 14 14Z', P.crimson)
        for (const x of [12, 16, 20]) {
            line(`M${x} 6.5q-1 3 0 6`, P.gold, 2)
            line(`M${x} 7v2`, P.goldHi, 0.8)
        }
        shape('M22 7L30 6V14L22 12Z', P.steelDark)
        line('M22 8H29', P.steelHi, 0.85)
        line('M28 6V14', P.gold, 1.4)
        line('M2 11Q5 6 9 10Q5 8 5 13', P.gold, 1)
        disc(16, 10, 2.4, P.teal, P.goldHi)
        disc(15.6, 9.5, 0.58, P.cream, P.cream)
    }),
    design(9, 21, 21, ({ shape, line, disc }) => {
        shape('M2 9H8L7 17.6H3.4Z', P.wood)
        shape('M10.4 0.8H15.6L16.6 3H9.4Z', P.crimson)
        shape('M6 4Q13 1.4 20 4Q21.6 9 17.6 14H8.4Q4.6 9 6 4Z', P.gold)
        line('M8.4 5.2Q7.2 9 9.8 12.6', P.goldHi, 1.8)
        line('M6.4 6.4Q13 8 19.8 6.4M8 12.4H18', P.goldDark, 0.8)
        shape('M8 14H18L19.4 17H6.6Z', P.goldDark)
        shape('M18.6 7.4H26L30.4 5.2V14.8L26 12.6H18.4Z', P.gold)
        line('M20 8.6H26L29.4 7', P.goldHi, 1)
        line('M22.6 7.4V4.2M20.8 4H24.4', P.ink, 2.6)
        line('M22.6 7V4.2M20.8 4H24.4', P.vermilion, 1.3)
        disc(13, 9.6, 2, P.vermilion)
    }),
    design(10, 19, 21, ({ shape, line, disc }) => {
        shape('M2 9H10V14L8 18H4L5.6 14H2Z', P.wood)
        disc(26, 9.8, 4.4, '#f0b04a')
        disc(26.6, 8.8, 0.7, P.ink, P.ink)
        line('M25.4 12Q27.4 12.8 28.6 11', P.ink, 0.8)
        shape('M7 4.4H24Q22.4 10 24 15.6H7Z', P.birch)
        for (const [x, y, w] of [
            [9, 6.4, 3],
            [15, 8, 2.4],
            [11.6, 11, 3.4],
            [18.4, 12.6, 2.6],
            [19, 6, 2],
        ] as const)
            line(`M${x} ${y}h${w}`, '#4a3a38', 1)
        line('M8 4.4V15.6M22.4 4.4Q21 10 22.4 15.6', P.vermilion, 2)
        line('M8 6V14M22 6Q21 10 22 14', P.goldHi, 0.7)
    }),
    design(11, 24, 24, ({ shape, line, disc }) => {
        shape('M8 13H13L12 18.6H8Z M20 13H24V17.2H20Z', P.wood)
        shape('M1 12.6L5 7L4 3.4L9 5.6L12 2.6L14 5.4L18 2.8L19.4 5.6H22V14.4H5.4Z', SCALE_DARK)
        shape('M4 7H23V14.4H6Q3 11 4 7Z', SCALE_GREEN)
        for (const x of [7, 11, 15, 19])
            line(`M${x} 8.6q2 1.8 4 0M${x - 2} 11.4q2 1.8 4 0`, SCALE_LIGHT, 0.8)
        shape(
            'M20 14.8Q18.6 6 23.4 2.6L20.6 -0.4Q26 0.4 27.4 3Q31 3 35.6 6.2L35.4 8.6L28.4 9.6L27.6 11.2L34 12.4L32.6 15.4L25 16.4Z',
            SCALE_GREEN,
        )
        shape('M28.4 9.4L35 8.4L34 12.2L27.8 11.2Z', '#ff8a2c', P.ink, 0.6)
        line('M29.6 10.3H33.4', '#fff0a0', 1.1)
        line('M30 9.2L30.6 10.4M32.6 8.8L33 10M31.4 12L31.8 10.8', P.cream, 1.1)
        disc(27.4, 5.8, 1.6, '#ffe04a')
        line('M27.8 5.2V6.4', P.ink, 1)
        disc(34, 6.6, 0.5, P.ink, P.ink)
        line('M8 14.4V7M15.6 14.4V7', P.gold, 1.6)
    }),
    design(13, 28, 26, ({ shape, line, disc }) => {
        shape('M1 9.4L10 8.4L13 13L10 17.6H7.4L8.4 13.4L1 15Z', P.wood)
        line('M3 10.8L9.4 10', P.woodHi, 0.9)
        line('M14 10H41', P.ink, 3.6)
        line('M14 10H41', P.steelHi, 1.6)
        line('M20 10.6H36', '#8fe4ff', 0.6)
        shape('M12 9Q13 4 20 4Q29 5 30 10Q29 15 20 16Q13 16 12 11Z', '#1f8f96')
        line('M14 7Q17 5 22 5.4', '#9ff0ea', 1.2)
        line('M16.6 4.8Q14.8 10 16.6 15.4M24.6 5Q26.8 10 24.6 15.2', P.gold, 1.5)
        for (const [x, y] of [
            [20.6, 7],
            [20.6, 13],
        ] as const)
            shape(`M${x} ${y - 1.8}l1.8 1.8l-1.8 1.8l-1.8 -1.8Z`, P.goldHi, P.goldDark, 0.6)
        disc(20.6, 10, 1.4, P.vermilion)
        shape('M29 7.8H31.4V12.2H29Z', P.gold)
        shape('M41 10L33 6L35 10L33 14Z', '#80eaff', P.ink, 0.65)
        line('M35 9L40 10H35', P.steelHi, 0.8)
    }),
    design(6, 21, null, ({ shape, line, disc }) => {
        shape('M3 11H8L7 17.4H3.6Z', P.wood)
        shape('M1 12Q0 6 6 4.4Q15 1 26 4.6V7L27 8V12L25.6 14.6Q12 16.6 1 12Z', P.woodHi)
        shape('M3.6 11Q3 7.2 7 6.2Q15 3.6 24 6.4V12.6Q13 14.4 3.6 11Z', '#7d2f2a', P.ink, 0.6)
        for (const y of [6.9, 8.5, 10.1, 11.7]) line(`M5.6 ${y}H24`, P.goldHi, 0.6)
        disc(13.4, 9.4, 2.4, '#3a1618', P.gold)
        for (const y of [6.4, 9, 11.6]) disc(25.4, y, 0.9, P.tealHi, P.teal)
    }),
    design(8, 21, 18, ({ shape, line, disc }) => {
        line('M1.6 11H19', P.ink, 4)
        line('M2 11H19', P.wood, 2.4)
        line('M5 10V12.2M9 10V12.2', P.gold, 1.2)
        line('M12.6 11.8Q14 15 17 13.6', '#7fae52', 1.2)
        shape('M17 9Q16.4 2 23 1.8Q29.6 2.2 29 8.6L27.6 11V14.6H20.4V12.4Q17.4 12 17 9Z', '#efe6cc')
        line('M18.6 7Q18.8 3.6 22.4 3.2', '#ffffff', 1.1)
        disc(25.6, 7.6, 2.3, '#46ff9a', '#0f5a3a')
        disc(26.2, 7.2, 0.9, '#f0fff0', '#f0fff0')
        disc(20.6, 7.8, 1.6, '#2fd07c', '#0f5a3a')
        line('M23.6 10L23 11.4', P.ink, 1)
        line('M22 12.4V14.4M24 12.4V14.4M26 12.4V14.4', P.ink, 0.8)
    }),
    design(11, 25, 26, ({ shape, line, disc }) => {
        shape('M8 13H13L12 18.6H8Z M22 13.6H26V17.6H22Z', P.wood)
        for (const [path, color] of [
            ['M14 10Q7 2 0.8 3.4Q4 9 14 12Z', '#e2571f'],
            ['M14 11Q6 7.4 0.8 10.4Q5 14 14 13Z', '#f2992c'],
            ['M14 12Q8 12.4 3.6 17Q10 17.6 15 14Z', '#c9341f'],
        ] as const)
            shape(path, color, P.ink, 0.8)
        disc(4, 5, 1.2, P.tealHi, P.teal)
        disc(4.4, 11, 1.2, P.tealHi, P.teal)
        shape('M11 6.4Q18 3.4 24 6L26 14.4Q18 17 11 14Z', '#f0862a')
        for (const x of [13, 16.6, 20.2])
            line(`M${x} 8q1.8 2.4 3.6 0M${x} 11.4q1.8 2.4 3.6 0`, '#ffe08a', 0.9)
        shape('M22 14.6Q20.6 4.4 27 3.4Q32 3.4 32.4 7L36.4 9.6L32 11.6Q29 15.6 22 14.6Z', '#ffab38')
        shape('M31.8 7.4L36.4 9.8L31.6 11.4Z', P.goldHi, P.ink, 0.7)
        disc(29, 7.4, 1.3, P.ink)
        disc(29.4, 7, 0.4, '#ffffff', '#ffffff')
        line('M26 3.6L23 0.8M27.6 3.2L26.6 0.6M29.2 3.4L30 0.8', P.gold, 1)
        disc(23, 1.2, 0.9, P.goldHi, P.vermilion)
        disc(26.6, 1.2, 0.9, P.goldHi, P.vermilion)
        disc(30, 1.2, 0.9, P.goldHi, P.vermilion)
        line('M24 11.6Q27 13.6 30 11.4', '#ffe9a6', 1)
    }),
]

export const folkloreWeapon = armory(P.ink, arsenal)

export function bun({ disc, line }: Pick<Pen, 'disc' | 'line'>, x: number, y: number, r: number) {
    disc(x, y, r, '#e79a35')
    disc(x - r * 0.12, y - r * 0.16, r * 0.7, '#f6c060', '#f6c060')
    line(
        `M${x - r * 0.62} ${y - r * 0.44}Q${x - r * 0.2} ${y - r * 0.86} ${x + r * 0.3} ${y - r * 0.74}`,
        '#ffe9a8',
        r * 0.18,
    )
    disc(x - r * 0.26, y - r * 0.14, r * 0.1, P.ink, P.ink)
    disc(x + r * 0.36, y - r * 0.14, r * 0.1, P.ink, P.ink)
    line(
        `M${x - r * 0.34} ${y + r * 0.26}Q${x + r * 0.06} ${y + r * 0.62} ${x + r * 0.46} ${y + r * 0.24}`,
        P.ink,
        r * 0.14,
    )
}
