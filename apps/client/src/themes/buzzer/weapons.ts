import { armory, design, type Pen } from '../illustration'
import { ballSeams, circle } from './draw'
import { B } from './palette'

export const arsenal = [
    design(
        7,
        11,
        null,
        ({ shape, line }) => {
            shape('M2 5.4H9V14.8H2Z', B.cream)
            line('M3.6 7.4V12.8M6 7.4V12.8', B.creamDark, 0.9)
            shape(
                'M8 3.8Q8.6 2.4 11 2.4L13 -.6Q15.4 -1 15.6 1.4L15 3.4H20Q22 4 21.4 6.2H32.6Q35.6 7.6 32.6 10.2H22Q23.4 11.4 22 12.8Q22.8 14.4 21 15.4Q20.6 17.2 18 17.2H11Q8.4 17 8 14.8Z',
                B.gold,
            )
            line('M10.4 4.4H18M23 7.4H31.4', B.goldHi, 1.1)
            line('M15.6 10.2H21.6M16 12.9H21.6M16.4 15.4H20.6', B.goldDark, 0.9)
            line('M11.6 7.2V13.6M10.4 8.2L11.6 7.2', B.red, 1.3)
        },
        { reach: 17, tall: 1 },
    ),
    design(9, 20, 22, ({ shape, line, disc }) => {
        shape('M7 13H11.6L10.8 18.6H6.4Z', B.charcoal)
        shape('M17 8.4H28V12.4H17Z', B.steel)
        line('M18 9.6H27', B.steelHi, 0.9)
        shape('M27 7.6H29.6V13H27Z', B.steelDark)
        shape('M2.4 5H17.6L16 15H4Z', B.cream)
        for (const x of [4.6, 9, 13.4])
            shape(
                `M${x} 5H${x + 2}L${x + 1.8 - (x - 9) * 0.1} 15H${x + 0.4 - (x - 9) * 0.1}Z`,
                B.gold,
                B.gold,
                0.3,
            )
        line('M2.4 5H17.6L16 15H4Z', B.ink, 1)
        for (const [x, y, r] of [
            [4, 4, 1.8],
            [15.4, 4, 1.9],
            [6.8, 2.9, 2.1],
            [12.8, 2.9, 2.1],
            [9.8, 2.2, 2.1],
        ] as const) {
            disc(x, y, r, '#ffefb4')
            line(`M${x - 0.8} ${y - 0.6}q.8 -.8 1.6 0`, '#ffffff', 0.7)
            line(`M${x + 0.2} ${y + 0.9}h.4`, B.goldDark, 0.9)
        }
    }),
    design(9, 21, 21, ({ shape, line, disc }) => {
        shape('M4 6.6H13V17.6Q8.4 19.4 4 17.6Z', B.red)
        shape('M4 10H13V13.6H4Z', B.cream, B.ink, 0.6)
        line('M5.6 7.6V9M5.6 14.6V16.8', B.redHi, 1.1)
        shape('M5.4 4.2H11.6V6.6H5.4Z', B.steel)
        shape('M6.4 1.6H10.6V4.2H6.4Z', B.gold)
        shape('M11.6 6.4H17Q24 6 30 1.4V18.2Q24 13.6 17 13H11.6Z', B.steelHi)
        line('M13 8H18Q24 7.4 28.4 4.4', '#ffffff', 1.2)
        line('M13.6 11.6H18Q24 12.4 28.4 15.6', B.steelDark, 1)
        shape('M30 1Q32 10 30 18.6Q28 10 30 1Z', B.steelDark, B.ink, 0.8)
        disc(8.5, 11.8, 1, B.red, B.red)
    }),
    design(10, 19, 21, ({ shape, line, disc }) => {
        shape(circle(19, 9.6, 8.6), B.orange)
        line('M12.6 7.4Q14.4 3 19 2.6', B.orangeHi, 1.6)
        line(ballSeams(19, 9.6, 8.1), B.seam, 1)
        line(circle(19, 9.6, 8.6), B.ink, 1)
        disc(26.8, 6.4, 1.6, '#ff4a3c')
        shape('M7 10.6H11.6V15H7Z', B.cream)
    }),
    design(
        11,
        24,
        24,
        ({ shape, line, disc }) => {
            shape('M9 13H13.4L12.4 19.6H8.4Z', B.charcoal)
            shape('M22 13H25.6V18H22Z', B.charcoal)
            shape('M6 13.4H20V18.4Q13 20 6 18.4Z', '#46527a')
            line('M7.6 14.8H18.4', '#8b9ac6', 1)
            shape('M2 3.6H27V13.6H2Q.6 8.6 2 3.6Z', B.cream)
            for (const x of [6.6, 13, 19.4]) shape(`M${x} 3.6H${x + 2.8}V13.6H${x}Z`, '#46527a')
            line('M3.4 5.2H26', '#ffffff', 1.2)
            line('M3.4 12H26', B.creamDark, 0.9)
            shape('M26.4 1.6H33V15.6H26.4Z', B.orange)
            line('M27.8 3.2V14', B.orangeHi, 1.2)
            shape('M33 4.6Q36.4 5 36 8.6Q36.4 12.2 33 12.6Z', '#ffffff')
            line('M34 6.6Q35 8.6 34 10.6', B.creamDark, 0.7)
            disc(4.4, 1.6, 1.8, B.steel)
            line('M4.4 3.4V2', B.ink, 1)
        },
        { tall: 1 },
    ),
    design(
        13,
        28,
        26,
        ({ shape, line, disc }) => {
            shape('M23 13.4H26.4L25.8 20.6H23.6Z', B.charcoal)
            shape('M4 1.4H12V5H4Z', B.charcoal)
            shape('M1.4 4H15V16.4H1.4Z', '#38415f')
            line('M2.8 5.4H13.6', '#7e8bb4', 1)
            shape('M3.4 8.4H9V13.4H3.4Z', '#1b2136', B.ink, 0.6)
            disc(12, 7.4, 1, B.red)
            shape('M15 4.6H25V15.4H15Z', '#e6e8ee')
            shape('M25 3.4H37V16.6H25Z', '#f5f6fa')
            line('M16.4 6H24M26.4 5H36', '#ffffff', 1.4)
            line('M16.4 14H24M26.4 15H36', '#b0b7ca', 1)
            for (let x = 17; x < 24; x += 1.9) line(`M${x} 7.6V12.6`, '#9aa3bb', 0.7)
            shape('M29 3.4H31V16.6H29Z', B.red, B.ink, 0.5)
            shape('M37 2.2H40.4V17.8H37Z', B.charcoal)
            shape('M40.2 4.6Q42 10 40.2 15.4Z', B.lens, B.ink, 0.7)
        },
        { tall: 1 },
    ),
    design(
        6,
        21,
        null,
        ({ shape, line, disc }) => {
            shape('M1.4 8.4H12V11.8H1.4Z', B.cream)
            line('M2.8 9.4H10', '#ffffff', 0.8)
            pom(line, 18, 9.8, 9)
            disc(18, 9.8, 3.4, B.pink, B.pink)
            line('M16.6 8.6Q17.8 7.4 19.4 8.4', '#ffffff', 1.1)
        },
        { reach: 1 },
    ),
    design(
        8,
        21,
        18,
        ({ shape, line, disc }) => {
            shape('M2.6 3.4H18L17 17.6H3.6Z', B.orange)
            line('M4.6 5.4L5.4 16', B.orangeHi, 1.5)
            shape('M1.6 .2H19V4H1.6Z', B.cream)
            line('M3 1.4H17.6', '#ffffff', 0.9)
            shape('M3 8.6H17.6L17.3 12.6H3.3Z', B.cream, B.ink, 0.6)
            line('M7 12L8.6 9.2L10.2 12L11.8 9.2L13.4 12', '#46527a', 1.1)
            shape('M17.4 8.4H25V11.8H17.4Z', B.steel)
            line('M18.4 9.4H24', B.steelHi, 0.8)
            shape('M24.6 7H28.6L30 8.4V11.6L28.6 13H24.6Z', '#46527a')
            line('M21 8.4V5.8M19.4 5.6H22.6', B.ink, 1.5)
            disc(29, 10, 1.1, '#ffb25c', '#ff8a2c')
        },
        { tall: 1 },
    ),
    design(
        11,
        25,
        26,
        ({ shape, line, disc }) => {
            shape('M9 13H13.2L12.2 19.4H8.4Z', B.steelDark)
            shape('M2 5.4H17V15H2Z', B.charcoal)
            shape('M3.8 7.2H15.2V13H3.8Z', '#0b0f1c', '#66749a', 0.7)
            line('M6 8.4V11.8M10.4 8.4H12.8M13 8.6V10M12.8 10.2H10.6V11.8H13', '#ffb04a', 1)
            disc(8.4, 11.6, 0.5, '#ffb04a', '#ffb04a')
            shape(
                'M20 6Q14 4 12 -1Q17 1 19.4 1Q17 -3 18 -6Q21 -2 25 -1.6Q26 -4 24.8 -6.4Q31 -3 34 4L28 16H20Z',
                '#ff7a24',
            )
            shape(
                'M21 6.4Q17.6 4.6 16.6 2Q20 3.4 22 3Q20.6 .4 21 -1.8Q24 .8 27 .8Q28 -.8 27.4 -2.4Q31 0 32 5Z',
                '#ffc24a',
                '#ffc24a',
                0.3,
            )
            shape(circle(27, 8.4, 7.4), '#ff8f34')
            line('M21.6 6.4Q23.2 2.8 27 2.6', '#ffd9a0', 1.4)
            line(ballSeams(27, 8.4, 6.9), '#6a2410', 0.9)
            line(circle(27, 8.4, 7.4), B.ink, 1)
            line('M16 14.6Q26 20.6 35.4 13', B.ink, 3.2)
            line('M16 14.6Q26 20.6 35.4 13', B.steel, 1.6)
        },
        { tall: 7 },
    ),
]

export const buzzerWeapon = armory(B.ink, arsenal)

export function pom(line: Pen['line'], x: number, y: number, r: number) {
    const strands = (from: number, to: number, count: number, turn: number) => {
        let path = ''
        for (let i = 0; i < count; i++) {
            const a = ((i + turn) / count) * Math.PI * 2
            const reach = to * (i % 2 ? 1 : 0.86)
            path += `M${x + Math.cos(a) * from} ${y + Math.sin(a) * from}L${x + Math.cos(a) * reach} ${y + Math.sin(a) * reach}`
        }
        return path
    }
    line(strands(0, r, 18, 0), B.ink, 2.6)
    line(strands(0, r, 18, 0), B.pink, 1.4)
    line(strands(0, r * 0.92, 18, 0.5), B.pinkHi, 0.9)
}
