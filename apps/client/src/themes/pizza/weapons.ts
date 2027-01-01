import { shade } from '../canvas'
import { armory, design, type Pen } from '../illustration'
import { circle } from './draw'
import { C } from './palette'

type Brush = Pick<Pen, 'shape' | 'line' | 'disc'>

const POD = '#d63a22'

export const arsenal = [
    design(
        7,
        11,
        null,
        ({ shape, line, disc }) => {
            shape('M1 8.2Q.4 10 1 11.8L13 12.2V7.8Z', C.wood)
            line('M2.4 8.9L12 8.7', C.woodHi, 0.9)
            for (const x of [4, 7, 10]) line(`M${x} 8.2V11.8`, C.woodDark, 0.7)
            disc(2.4, 10, 0.9, C.brass)
            shape('M13 7.6H16.4V12.4H13Z', C.brass, C.ink, 0.8)
            line('M14 8.4V11.6', C.brassHi, 0.6)
            shape(circle(27, 10, 9.4), C.steel)
            line(circle(27, 10, 8.4), C.steelHi, 0.9)
            line(circle(27, 10, 6.4), C.steelDark, 0.4)
            line('M20.6 6.4Q23 3 27 2.6M31 16.6Q34 14.6 34.6 11', '#ffffff', 1.3)
            shape('M33 14.4Q31.6 17.6 28.2 18.6L28.4 16.8Q31 15.8 32 13.6Z', C.sauce, C.sauce, 0.2)
            shape(
                'M20.4 15.4Q21 17.4 23.4 18.4L23.6 21Q24.4 21.8 24.8 20.6L25 18.8Q23.6 17.4 22.6 15.6Z',
                C.cheese,
                C.cheeseDark,
                0.4,
            )
            shape('M15.6 7.6L27.6 7.4Q30.2 10 27.6 12.6L15.6 12.4Z', C.steelDark, C.ink, 0.8)
            line('M16.6 8.6H26.6', C.steel, 0.8)
            disc(27, 10, 1.9, C.brass)
            disc(26.6, 9.6, 0.5, C.brassHi, C.brassHi)
        },
        { reach: 20, tall: 2 },
    ),
    design(9, 20, 22, ({ shape, line, disc }) => {
        shape('M6 12.6H11.4L10.4 18.8H6.6Z', C.woodDark, C.ink, 0.8)
        const mill =
            'M3.4 6.4Q8 4.4 11.4 7.6Q13.6 9 16 7Q20 4.6 23 6.8V13.2Q20 15.4 16 13Q13.6 11 11.4 12.4Q8 15.6 3.4 13.6Q1.8 10 3.4 6.4Z'
        shape(mill, '#7a3f24')
        line('M4.6 7.4Q8 5.8 11 8.6Q13.6 10 16.4 8Q19.6 6 22 7.6', '#c9824c', 1)
        line('M4 12.6Q8 14.2 11.2 11.6', '#4a2415', 0.9)
        shape('M12.2 6.8H14.4V13.2H12.2Z', C.brass, C.ink, 0.6)
        disc(2.4, 10, 2, C.brass)
        line('M7.4 5.8V2.4L13 1.6', C.ink, 2.2)
        line('M7.4 5.8V2.4L13 1.6', C.steel, 1)
        disc(13.6, 1.8, 1.7, POD)
        shape('M22.6 5.8H25.6L28.8 7.6V12.4L25.6 14.2H22.6Z', C.steel, C.ink, 0.8)
        line('M23.6 7V13M25.2 7.2V12.8', C.steelDark, 0.6)
        line('M26 7.6L28 8.6', C.steelHi, 0.8)
        for (const [x, y] of [
            [27, 9.2],
            [27.2, 11],
            [25.8, 10.2],
        ] as const)
            disc(x, y, 0.5, '#2a1c1a', '#2a1c1a')
    }),
    design(
        9,
        21,
        21,
        ({ shape, line, disc }) => {
            shape('M7 13H12L11.2 19H7Z', C.woodDark, C.ink, 0.8)
            line('M8.6 14.4L8.8 18', C.woodHi, 0.6)
            shape('M3 6.6Q-.4 7.4 .6 10.4Q1 12.8 4.4 12.6', '#00000000', C.ink, 2.6)
            line('M3 6.6Q-.4 7.4 .6 10.4Q1 12.8 4.4 12.6', POD, 1.3)
            shape('M4 3.6L25.6 2.2V17.4L4 15.4Z', C.steel)
            line('M5 4.8L25 3.5', C.steelHi, 1.1)
            line('M5 14.4L25 16.2', C.steelDark, 1)
            for (let col = 0; col < 7; col++)
                for (let row = 0; row < 4; row++) {
                    const x = 7 + col * 2.7 + (row % 2) * 1.3
                    if (x > 24.4) continue
                    const y = 6 + row * 2.6
                    disc(x, y, 0.72, '#2c2529', C.steelDark)
                    line(`M${x - 0.8} ${y + 0.7}q.8 .7 1.6 0`, '#ffffff', 0.5)
                }
            shape('M25 1.4H28V18.2H25Z', POD, C.ink, 0.8)
            line('M26 2.4V17', '#f59a80', 0.6)
            shape('M28 4.4H30.4V15.6H28Z', '#2a1a1c', C.ink, 0.6)
            for (const [y, long] of [
                [6, 1.7],
                [8.6, 1.9],
                [11.4, 1.6],
                [13.8, 1.8],
            ] as const)
                line(`M28.6 ${y}q.8 .7 ${long} 0`, C.cheese, 1)
            shape('M8 3.4L10.4 -.8Q15 -1.8 17.6 .4L18.4 2.8Z', '#f3c862', C.ink, 0.8)
            line('M10.8 .4Q14 -.6 16.6 1', '#fff0b8', 0.8)
            disc(13, 1.7, 0.7, '#c9902f', '#c9902f')
        },
        { tall: 2 },
    ),
    design(
        10,
        19,
        21,
        ({ shape, line, disc }) => {
            shape('M6.4 11H12L10.8 19H7Z', C.woodDark, C.ink, 0.8)
            line('M8.4 12.4L8.6 17.8', C.woodHi, 0.6)
            shape('M4 8.4H15L18 10.6L15 12.6H4Q2.6 10.4 4 8.4Z', C.steelDark, C.ink, 0.8)
            line('M5 9.3H14.4', C.steelHi, 0.7)
            shape('M10.6 7Q11.6 19 20 19Q28.6 18.8 29.6 7Z', '#c9743f', C.ink, 0.9)
            line('M12.6 9.6Q13.8 16 18 17.4', '#ffd0a0', 1)
            line('M26.8 9.6Q25.6 15.6 22 17.4', '#7a3a20', 1)
            artichoke({ shape, line, disc }, 20, 5.4, 8)
            shape('M9.8 7Q20 10.4 30 7L29.6 9.6Q20 12.6 10.2 9.6Z', '#e39a62', C.ink, 0.8)
            line('M11.4 8.6Q20 11 28.6 8.6', '#ffe0bc', 0.6)
        },
        { tall: 5 },
    ),
    design(
        11,
        24,
        24,
        ({ shape, line, disc }) => {
            shape('M8.8 13.4H13.6L12.6 19.6H8.4Z', C.woodDark, C.ink, 0.8)
            shape('M21.6 13.4H25.4V18.4H21.6Z', C.woodDark, C.ink, 0.8)
            chiliPod({ shape, line, disc }, 23, 10, 1)
            shape('M2 4.4Q14 1.8 26 3.6V16.4Q14 18.2 2 15.6Q.2 10 2 4.4Z', '#c9744a')
            line('M3.4 5.6Q14 3.2 25 4.8', '#ffd6ae', 1.1)
            line('M3.4 14.6Q14 16.8 25 15.2', '#6f321f', 1.1)
            shape('M4.6 3.4H8V16.6H4.6Z', C.brass, C.ink, 0.7)
            shape('M22.4 2.8H26.4V17.2H22.4Z', C.brass, C.ink, 0.8)
            line('M5.6 4.4V15.6M23.6 4V16', C.brassHi, 0.7)
            shape('M10.4 6.6H20V13.4H10.4Z', '#f6e7c8', C.ink, 0.7)
            shape(
                'M12.4 8.4Q15.6 7 17.6 9.4Q18.6 11 18.4 12.4Q16.6 10.6 14.6 10.6Q12.4 10.2 12.4 8.4Z',
                POD,
                '#7c1d14',
                0.4,
            )
            line('M12.6 8.4L11.4 7.6', C.basil, 0.9)
            shape('M9 3Q11 -.6 15 -.4L19 .4V2.8Z', C.steelDark, C.ink, 0.7)
            line('M11.4 1.6Q13 .6 17.6 1.2', C.steelHi, 0.6)
            for (const y of [5.4, 14.6]) disc(6.3, y, 0.4, C.brassHi, C.brassDark)
        },
        { tall: 1 },
    ),
    design(
        13,
        28,
        26,
        ({ shape, line, disc }) => {
            shape('M9.6 12.6H14.6L13.4 19H9.2Z', C.woodDark, C.ink, 0.8)
            line('M4.4 7.6Q-.2 6 1 11.4Q1.8 15.6 6.4 14.2', C.ink, 2.6)
            line('M4.4 7.6Q-.2 6 1 11.4Q1.8 15.6 6.4 14.2', C.steel, 1.2)
            shape(
                'M5 6.4Q5.6 3.4 9.4 3.4H18.6L24 7.4V12.6L18.6 16.4H9Q5.4 16.4 4.8 13Q4.2 9.6 5 6.4Z',
                '#567a3e',
            )
            shape(
                'M5 9.6Q12 8.4 23.8 9.8V12.6L18.6 16.4H9Q5.4 16.4 4.8 13Z',
                '#c89019',
                '#c89019',
                0.2,
            )
            line('M7 5.6Q7.6 4.8 10 4.8H18', '#f4fbc4', 1.2)
            line('M7 7V12Q7 14 9 14M20 10L19 13', '#fff7a4', 0.9)
            line('M6 9.8Q14 8.8 23 9.8', '#fbeb94', 0.7)
            disc(11, 12.6, 0.8, '#f7e88a', '#f7e88a')
            disc(15.6, 11.6, 0.55, '#f7e88a', '#f7e88a')
            line(
                'M5 6.4Q5.6 3.4 9.4 3.4H18.6L24 7.4V12.6L18.6 16.4H9Q5.4 16.4 4.8 13Q4.2 9.6 5 6.4Z',
                C.ink,
                1,
            )
            shape('M9.4 .6H16.6V3.6H9.4Z', C.wood, C.ink, 0.8)
            line('M10.4 1.4H15.6', C.woodHi, 0.6)
            shape('M23.4 6.6H27V13.4H23.4Z', C.brass, C.ink, 0.7)
            line('M24.4 7.4V12.6', C.brassHi, 0.6)
            shape('M27 7.8L41.4 9.2V10.8L27 12.2Z', C.steel, C.ink, 0.8)
            line('M28 8.9L40 9.7', '#ffffff', 0.7)
            shape('M17.6 5.4Q20 4.4 21.8 6.4Q20 8 17.6 7.2Z', C.basil, C.ink, 0.5)
            shape('M39.6 11Q40.4 12.8 39.8 14Q38.6 14.4 38.6 12.8Z', '#e8c63a', '#8f6a14', 0.4)
        },
        { tall: 1 },
    ),
    design(
        6,
        21,
        null,
        ({ shape, line, disc }) => {
            shape('M2 8.4H14V12H2Z', C.steelDark, C.ink, 0.8)
            shape('M11 5L3 0L5 4L.6 3L4 7L1 10L11 9Z', '#216045')
            line('M3 4L10 7L4 8', '#a6ca55', 0.85)
            shape('M7 3Q6 8 8 12H17V3Z', '#b85b18')
            for (const x of [8, 11, 14]) {
                line(`M${x} 3Q${x - 1} 6 ${x} 11`, '#ffb724', 2.2)
                line(`M${x} 3Q${x - 0.6} 4 ${x - 0.5} 6`, '#fff394', 1)
            }
            disc(18, 7.5, 7.3, '#316353')
            disc(18, 7.5, 6.1, '#ffb221', '#723718')
            line(circle(18, 7.5, 4.7), '#ffe561', 2)
            line('M13.5 6Q14 3.4 18 2.7', '#fff8b6', 1.25)
            disc(18, 7.5, 2.4, '#42302a', '#aa5214')
            shape('M14.6 9.6H26.4V13.6L22 15H14Z', '#d8d2c8', C.ink, 0.8)
            line('M15.6 10.8H25.4', '#ffffff', 0.8)
            shape('M24.6 6.4H27.4V13.6H24.6Z', C.brass, C.ink, 0.7)
            line('M25.6 7.4V12.6', C.brassHi, 0.6)
            disc(23, 7.8, 2.2, '#f89b1d')
            disc(22.5, 7.2, 0.5, '#ffefab', '#ffefab')
        },
        { reach: 1, tall: 1 },
    ),
    design(
        8,
        21,
        18,
        ({ shape, line, disc }) => {
            shape('M1 9.2Q0 11 1 12.8L12 12.4V9.6Z', C.wood, C.ink, 0.9)
            line('M2.4 10.2L11 10.4', C.woodHi, 0.8)
            shape(
                'M12 9.4H19Q22 5.4 23.4 5.4V7.4Q22 9 23 10Q22 11.4 23.4 13V15Q21.6 14.6 19 12.6H12Z',
                C.steel,
                C.ink,
                0.8,
            )
            line('M13 10.4H20', C.steelHi, 0.7)
            shape(
                'M17.6 4.4Q19.4 .2 24 1.6Q29.4 2 29.2 6.6Q31 10 28.8 13Q28 17.4 23.4 17.4Q18.4 17.6 17.6 13.2Q15.6 9 17.6 4.4Z',
                '#fff3d6',
            )
            shape(
                'M18 11.4Q22 14 29.2 11.6Q28.6 17 23.4 17.2Q18.6 17.2 18 11.4Z',
                '#f2cf90',
                '#f2cf90',
                0.2,
            )
            line('M19.6 5.6Q20.8 3 24 3', '#ffffff', 1.5)
            line('M20 8.6Q23.6 10 27.6 8.2M19 11Q21 13 25 12M26 4Q28 6 27 8', '#dda35e', 0.65)
            shape('M16 5L19 6Q17 10 19 14L16 15Q14 10 16 5Z', C.brass, C.ink, 0.65)
            line('M16 7L16 11', C.brassHi, 0.95)
            shape(
                'M19 16.4Q19.6 18 19.4 20Q18.6 21.6 17.8 20.2Q18 18 17.6 15Z',
                C.cheese,
                '#b5762c',
                0.5,
            )
            shape(
                'M24 17.4Q25 19.4 24.6 22.4Q23.6 23.8 22.8 22.2Q23 19.6 22 17.4Z',
                C.cheese,
                '#b5762c',
                0.5,
            )
            shape('M26 1.8Q24.4 -.8 27 -2.6Q28.4 -.4 27.4 2.2Z', C.basil, C.ink, 0.6)
            shape('M25.6 2Q22.8 1.2 22 -1.4Q25 -1.6 26.4 1.4Z', shade(C.basil, 0.16), C.ink, 0.6)
            disc(29, 10, 0.9, '#ffffff', '#ffffff')
        },
        { reach: 1, tall: 4 },
    ),
    design(
        11,
        25,
        26,
        ({ shape, line, disc }) => {
            shape('M8.8 14H13.6L12.6 20H8.4Z', C.woodDark, C.ink, 0.8)
            shape('M22 15H25.8V19.4H22Z', C.woodDark, C.ink, 0.8)
            shape('M10 -6.6H15V1H10Z', '#6d3a2e', C.ink, 0.8)
            shape('M9 -8H16V-5.8H9Z', '#a5654a', C.ink, 0.7)
            shape('M3 14.6Q-.6 -2.6 15 -3.4Q29 -3.4 30.4 2.6V17H3.6Z', '#b0533a')
            shape('M7 14Q6 1 17 1Q27 1 27 14Z', '#67302a', '#ed9964', 1.8)
            shape('M9 14Q9 4 17 4Q25 4 25 14Z', '#3a1c20')
            shape(
                'M10 14Q9 11 13 8L14 12Q18 9 17 5Q22 7 20 11L23 9L24 14Z',
                '#f97326',
                '#ba3717',
                0.65,
            )
            shape('M13 14Q16 13 18 10L20 14Z', '#ffe093', '#ffc343', 0.7)
            line('M8 8L6 7M11 4L9 2M17 2V0M23 4L25 2M26 8L28 7', '#8d4730', 0.85)
            line('M4 9Q4.4 -.4 14 -1.8', '#ffd9b4', 1)
            shape('M3 14.4H31V17.8H3Z', '#cbb59c', C.ink, 0.8)
            line('M4 15.2H30', '#fff2dc', 0.6)
            shape('M28.6 .4H35.4Q36.6 8.8 35.4 17.8H28.6Q30.8 9 28.6 .4Z', C.brass)
            line('M30.6 2Q32.4 9 30.6 16.4', C.brassDark, 0.8)
            line('M34 1.8Q35 9 34 16.4', C.brassHi, 0.8)
            shape(
                'M30.8 4.4Q34.6 5 34.8 9.4Q34.6 14 30.8 14.6Q32 9.4 30.8 4.4Z',
                '#f07a2c',
                C.ink,
                0.7,
            )
            shape(
                'M31.8 7Q33.8 8 33.8 9.8Q33.6 12 31.8 12.6Q32.4 9.8 31.8 7Z',
                '#ffe08a',
                '#ffe08a',
                0.2,
            )
            disc(8, 16.1, 0.6, C.brassDark, C.brassDark)
            disc(24, 16.1, 0.6, C.brassDark, C.brassDark)
        },
        { tall: 9 },
    ),
]

export const pizzaWeapon = armory(C.ink, arsenal)

export function artichoke({ shape, line }: Brush, x: number, y: number, r: number) {
    const leaf = (dx: number, dy: number, size: number, tone: string) =>
        shape(
            `M${x + (dx - size) * r} ${y + dy * r}Q${x + (dx - size * 0.9) * r} ${y + (dy - size * 1.1) * r} ${x + dx * r} ${y + (dy - size * 1.7) * r}Q${x + (dx + size * 0.9) * r} ${y + (dy - size * 1.1) * r} ${x + (dx + size) * r} ${y + dy * r}Q${x + dx * r} ${y + (dy + size * 0.7) * r} ${x + (dx - size) * r} ${y + dy * r}Z`,
            tone,
            C.ink,
            0.55,
        )
    shape(circle(x, y + r * 0.1, r * 0.86), '#4d6b38', C.ink, 0.8)
    for (const [dy, across, size, tone] of [
        [-0.34, 0.3, 0.32, '#9a7aa0'],
        [-0.02, 0.5, 0.34, '#7fa05a'],
        [0.34, 0.6, 0.34, '#94b768'],
        [0.68, 0.36, 0.32, '#7c9f52'],
    ] as const) {
        for (const side of [-1, 1]) leaf(side * across, dy, size, tone)
        leaf(0, dy + 0.08, size, shade(tone, 0.14))
    }
    line(`M${x - r * 0.1} ${y - r * 0.2}q${r * 0.1} ${-r * 0.2} ${r * 0.2} 0`, '#e6f0c0', 0.6)
}

function chiliPod({ shape, line }: Brush, x: number, y: number, size: number) {
    const at = (dx: number, dy: number) => `${x + dx * size} ${y + dy * size}`
    shape(
        `M${at(0, -4.4)}Q${at(7, -5.4)} ${at(12.6, 0.4)}Q${at(8, 0.6)} ${at(6, 3)}Q${at(3, 5.2)} ${at(0, 4.4)}Z`,
        POD,
        C.ink,
        0.9,
    )
    line(`M${at(1.4, -3)}Q${at(6.4, -3.4)} ${at(9.4, -1)}`, '#ffb49a', 1)
    line(`M${at(1, 3)}Q${at(4, 3)} ${at(6, 1.4)}`, '#8f1d12', 0.9)
}
