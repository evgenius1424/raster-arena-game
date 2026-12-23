import { shade } from '../canvas'
import { armory, design, type Pen } from '../illustration'
import { circle } from './draw'
import { C } from './palette'

export const arsenal = [
    design(
        7,
        11,
        null,
        ({ shape, line, disc }) => {
            shape('M1 8.8H23V11.2H1Z', C.gold)
            line('M2 9.5H22', C.goldHi, 0.7)
            line('M4 9V11M7 9V11M10 9V11', C.goldDark, 1)
            disc(1.8, 10, 1.7, C.pearl)
            shape(
                'M22 7.4H25Q26 4 30 3.6L29 1.6L35.4 4L30 7L30.2 5.6Q27.6 6 27.4 8.6H30V6.8L35.8 10L30 13.2V11.4H27.4Q27.6 14 30.2 14.4L30 13L35.4 16L29 18.4L30 16.4Q26 16 25 12.6H22Z',
                C.gold,
            )
            line('M27 9.3H33.4M26.4 5.8Q28 4.6 31.6 4.2', C.goldHi, 0.9)
            line('M26.4 14.4Q28 15.6 31.4 15.9', C.goldDark, 0.8)
            disc(24, 10, 1.9, '#4f9c9c')
        },
        { reach: 18, tall: 1 },
    ),
    design(9, 20, 22, ({ shape, line, disc }) => {
        const shell = '#a94f38'
        line('M17 5Q9 -.2 1.4 2.2M17 6Q9 2.4 3 5.8', C.ink, 1.2)
        line('M17 5Q9 -.2 1.4 2.2M17 6Q9 2.4 3 5.8', '#d99a78', 0.5)
        shape(
            'M6.4 13L1.2 12.6L2.8 15.2L1 17L4.8 17L5.4 19.4L10.6 14.4Z',
            shade(shell, -0.3),
            C.ink,
            0.8,
        )
        line('M6.6 13.8L2.6 13.6M7.4 14.4L3 16.4M8.4 14.8L5.8 18.2', shade(shell, 0.3), 0.4)
        shape('M3.6 14Q1.6 6 9 4.4H16Q21 5 21 9.6L19 13H11Q7.6 14 6.6 16Z', shell, C.ink, 0.8)
        for (const x of [6.2, 8.8, 11.4, 14]) {
            line(`M${x + 1} 4.8Q${x - 0.8} 8.6 ${x + 0.8} 13.4`, shade(shell, -0.5), 0.8)
            line(`M${x + 1.8} 5Q${x} 8.6 ${x + 1.4} 12.8`, shade(shell, 0.28), 0.4)
        }
        line('M8.6 5.6H16', '#e3ab86', 0.7)
        line('M9 13.2L7.8 16M11.6 13.2L11 16.4M14.2 13L14 16.6M16.6 13L17 16.2', C.ink, 0.9)
        gaze(disc, 18, 5.6, 1.1)
        shape(
            'M19 9.4Q18.6 4 24 3.6Q28.6 3.6 30 8.4L26.6 7.8L25.4 9.4L23 10Z',
            '#2c6f70',
            C.ink,
            0.8,
        )
        shape('M19 10.6Q19 15.8 24 15.6Q28.2 15 29.4 11.6L27 12L25 10.8Z', '#1d4f54', C.ink, 0.8)
        line('M20.8 7Q22.4 5 25.4 5.2M21 12.8Q22.6 14.4 25 14', '#8fc9bb', 0.6)
        line('M23 6.6h.1M25.4 6.4h.1M22.2 8.2h.1', '#d9cda0', 0.8)
        shape('M16.8 7.4H20.6V12H16.8Z', C.gold, C.ink, 0.7)
        line('M17.8 8V11.4M19.4 8V11.4', C.goldDark, 0.5)
    }),
    design(
        9,
        21,
        21,
        ({ shape, line, disc }) => {
            const hide = '#a08048'
            shape('M7 13H12L11.4 18.8H7.2Z', C.woodDark, C.ink, 0.8)
            shape(
                'M5 8.8Q1.4 4 .8 6.4L2.2 9.8L.8 13Q1.8 15 5 11.4Z',
                shade(hide, -0.28),
                C.ink,
                0.8,
            )
            line('M4.6 9.4L1.6 7M4.6 10H2.6M4.6 10.8L1.8 12.8', shade(hide, 0.2), 0.4)
            for (let i = 0; i < 20; i++) {
                const a = (i / 20) * Math.PI * 2 + 0.16
                if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue
                const [c, s] = [Math.cos(a), Math.sin(a)]
                shape(
                    `M${14 + c * 7 - s} ${9.4 + s * 7 + c}L${14 + c * 10.2} ${9.4 + s * 10.2}L${14 + c * 7 + s} ${9.4 + s * 7 - c}Z`,
                    '#d9cda0',
                    C.ink,
                    0.5,
                )
            }
            shape(circle(14, 9.4, 7.8), hide, C.ink, 0.8)
            shape(
                'M7.2 11.4Q14 14 20.8 11.4Q19.6 17 14 17.1Q8.6 17 7.2 11.4Z',
                '#cfc8a8',
                '#cfc8a8',
                0.2,
            )
            line('M8.4 6Q10.6 2.8 14.6 2.8', '#dcc48a', 0.8)
            for (const [x, y, r] of [
                [9.4, 7.6, 0.7],
                [11.6, 5, 0.6],
                [12.4, 8.4, 0.8],
                [15, 5, 0.5],
                [10.4, 10.4, 0.4],
                [15, 10, 0.5],
            ] as const)
                disc(x, y, r, '#4d3a22', '#4d3a22')
            for (const [x, y] of [
                [9.6, 14],
                [12, 15],
                [14.6, 14.4],
                [17, 14.4],
            ] as const)
                line(`M${x} ${y}l-.5 1.2`, '#7d755c', 0.5)
            shape('M12.4 10.6Q10 11.4 9.6 14Q12.4 14.6 14 12.4Z', shade(hide, -0.2), C.ink, 0.6)
            shape('M19.4 6.6H23.4V13.4H19.4Z', C.gold, C.ink, 0.7)
            line('M20.6 7.2V12.8M22.2 7.2V12.8', C.goldDark, 0.6)
            shape('M23.4 7.8L28.4 7.4L30.4 5.2V14.8L28.4 12.6L23.4 12.2Z', '#5f6f62', C.ink, 0.8)
            line('M24.2 8.8H28.6L29.6 7.4', '#a9b89c', 0.6)
            shape('M29.4 6.6H30.4V13.4H29.4Z', '#1a1518', C.ink, 0.4)
            gaze(disc, 17, 7, 1.5)
            line('M14.6 5L18.6 5.6', C.ink, 0.9)
        },
        { tall: 1 },
    ),
    design(
        10,
        19,
        21,
        ({ shape, line, disc }) => {
            shape('M6.4 10H15L12 14.4L11 18.4H7.4Z', C.woodDark, C.ink, 0.8)
            line('M8.6 11.4L8.8 17', C.woodHi, 0.6)
            shape('M10.6 8Q11.8 18.8 20 18.8Q28.2 18.6 29.6 8Z', '#7f8f82', C.ink, 0.8)
            line(
                'M14.4 9L17.4 18M17.4 9L18.8 18.4M20.2 9V18.4M23 9L21.8 18.4M26 9L23.2 18',
                '#44565a',
                0.6,
            )
            line('M12.4 10Q13.6 15 17 17.4', '#c3ccb4', 0.8)
            urchin({ line, disc }, 20.2, 7.2, 7.6)
            shape(
                'M10.4 8.6Q14.6 12.2 20 11.4Q26 12.2 29.9 8.4L29.4 10.6Q25 13.4 20 12.8Q14 13.4 10.9 10.6Z',
                C.gold,
                C.ink,
                0.7,
            )
            line('M12 10.2Q15 12.2 20 11.8Q25.6 12.2 28.6 10', C.goldHi, 0.5)
        },
        { tall: 1 },
    ),
    design(
        11,
        24,
        24,
        ({ shape, line, disc }) => {
            shape('M9 13H13.6L12.6 19.6H8.6Z', C.woodDark, C.ink, 0.8)
            shape('M21.6 13H25.4V18H21.6Z', C.woodDark, C.ink, 0.8)
            shape('M24.6 5Q30 3.6 32.4 8.4L36 10L32.4 11.4Q30 15 24.6 14.6Z', '#46667f', C.ink, 0.8)
            shape('M24.8 11.4Q29 12 32.4 11.2Q30 15 24.8 14.4Z', '#b9c6c2', C.ink, 0.4)
            line('M26.4 6.4Q28.6 5.8 30 7.2', '#8fabb8', 0.6)
            line('M27.4 8.6Q26.6 10 27.4 11.6', '#263f52', 0.6)
            line('M31.4 9.4L36 10', '#e3e3d0', 1)
            gaze(disc, 29.4, 8.2, 0.85)
            shape('M2 3.4H25Q27 9 25 15.4H2Q.6 9 2 3.4Z', '#8a7444', C.ink, 0.8)
            line('M3 4.8H24.4', C.goldHi, 0.8)
            line('M3 14H24.4', '#4a3a26', 0.9)
            line('M9.8 6.6H18M9.8 12.4H18M9.8 6.6Q8.6 9.4 9.8 12.4', '#cdb274', 0.4)
            shape('M5.2 3H8.6V15.8H5.2ZM19 3H22.4V15.8H19Z', '#4f6a62', C.ink, 0.7)
            line('M6 4V14.8M19.8 4V14.8', '#a3b89c', 0.5)
            disc(6.9, 6, 0.3, C.goldHi, C.goldDark)
            disc(6.9, 12.8, 0.3, C.goldHi, C.goldDark)
            disc(20.7, 6, 0.3, C.goldHi, C.goldDark)
            disc(20.7, 12.8, 0.3, C.goldHi, C.goldDark)
            line('M13.8 13V6M11.4 6.6Q11.2 9.8 13.8 9.8Q16.4 9.8 16.2 6.6', C.goldHi, 0.8)
            shape('M6 3.2Q4.4 .4 9.6 -.6L14 3.2Z', '#46667f', C.ink, 0.7)
            line('M7.6 2.6L9.4 .4M9.8 2.8L10.8 1.2', '#8fabb8', 0.4)
        },
        { tall: 1 },
    ),
    design(
        13,
        28,
        26,
        ({ shape, line, disc }) => {
            const hide = '#4f6274'
            shape('M10.4 11.6H15L13.4 19H9.8Z', C.woodDark, C.ink, 0.8)
            shape(
                'M1 5.4Q4 5.6 7 7.2L18 6H25V13H18L9 13.4Q6 15.4 1.6 17.6Q3 11.6 1 5.4Z',
                hide,
                C.ink,
                0.8,
            )
            shape('M9 11.4Q17 12.6 25 11.2V13H18L9 13.4Z', '#b3bfba', C.ink, 0.4)
            line('M2.6 7Q6 7.4 8.4 8.6Q14 7.4 24 7.2', '#93a7b4', 0.6)
            line('M3.4 14.4Q6 13 7.4 11.6', '#2a3a48', 0.6)
            for (const [x, y] of [
                [10, 9.6],
                [12, 8.6],
                [13.4, 10.4],
                [15.6, 8.8],
                [17.4, 10],
                [6, 9.6],
            ] as const)
                disc(x, y, 0.25, '#2a3a48', '#2a3a48')
            gaze(disc, 20.4, 9, 0.9)
            line('M20 11.2Q22.4 11.4 24 10.6', '#1a2632', 0.6)
            shape('M10 6.4L12 3.2H20.6L22 6.2Z', '#4f6a62', C.ink, 0.7)
            line('M12.4 4.4H20', '#a3b89c', 0.5)
            shape('M23.4 5.6H27V14H23.4Z', C.gold, C.ink, 0.7)
            line('M24.4 6.4V13.2M26 6.4V13.2', C.goldDark, 0.5)
            shape('M27 7.4L41.6 9.6V10.4L27 12.6Z', '#e6e0c8', C.ink, 0.8)
            for (let x = 28.4; x < 40; x += 1.9) {
                const half = 2.3 * (1 - (x - 27) / 16)
                line(`M${x} ${10 - half}Q${x + 1.6} 10 ${x + 0.9} ${10 + half}`, '#8f8464', 0.6)
            }
            line('M28 8.4L39 9.7', '#fffbe6', 0.5)
        },
        { tall: 1 },
    ),
    design(
        6,
        21,
        null,
        ({ shape, line }) => {
            const shell = '#b99a7c'
            shape(
                'M.8 10.2L5 7.4Q8 1.6 15 .8Q21.6 .6 25 4.4Q22 9.6 25 15.4Q19 18.8 12 16.6Q7.6 15 5 12.4Z',
                shell,
                C.ink,
                0.8,
            )
            for (const [x, half] of [
                [5, 2.4],
                [8.2, 5.4],
                [12, 7.4],
                [16.4, 8.2],
            ] as const) {
                line(`M${x} ${10 - half}Q${x + 3.4} 10 ${x} ${10 + half}`, '#6b5240', 0.9)
                line(`M${x + 1} ${10 - half}Q${x + 4.4} 10 ${x + 1} ${10 + half}`, '#e0c9a4', 0.5)
            }
            for (const [x, y, r] of [
                [8.6, 3.6, 1.3],
                [12.2, 1.2, 1.6],
                [16.6, 0, 1.8],
                [21, 0.6, 1.6],
            ] as const)
                shape(
                    `M${x - r} ${y + 1.2}L${x - 0.4} ${y - r * 1.4}L${x + r} ${y + 0.8}Z`,
                    '#d9c9a6',
                    C.ink,
                    0.6,
                )
            line(
                'M7.6 14.2h.1M11.4 15h.1M15.6 15.4h.1M10 11.8h.1M14.4 12.4h.1M19 12.8h.1',
                '#7d624a',
                0.9,
            )
            shape(
                'M22.4 2.6L27.4 3.6Q25.4 10 27.4 16.2L22.4 17Q19.4 10 22.4 2.6Z',
                C.gold,
                C.ink,
                0.8,
            )
            shape('M24 4.6L26.6 5Q24.8 10 26.6 14.8L24 15.2Q22 10 24 4.6Z', '#6fc4c0', C.ink, 0.5)
            line('M24.4 6.6Q23.4 10 24.4 13.2', '#d9f3e6', 0.7)
            line('M22 4.4Q20.4 10 22 15.4', C.goldHi, 0.5)
        },
        { reach: 1, tall: 2 },
    ),
    design(
        8,
        21,
        18,
        ({ shape, line, disc }) => {
            const eel = '#6f7a38'
            shape('M1 9.6H22V12.6H1Z', '#8a7444', C.ink, 0.8)
            line('M2 10.4H21', C.goldHi, 0.5)
            line('M4 9.6V12.6M7 9.6V12.6M16 9.6V12.6', '#4a3a26', 0.7)
            shape('M.4 8.6H2.6V13.6H.4Z', '#4f6a62', C.ink, 0.6)
            const body = 'M5 17Q3.4 12 6 7.6Q8.8 4.4 10.2 9Q11.4 16.4 15 12Q17 8.4 21.4 9.2'
            line(body, C.ink, 5.6)
            line(body, eel, 4.2)
            line('M4.9 13Q5 10 6.8 8M12 13.8Q14 13.4 15.8 10.6Q17.6 8.4 20 8.4', '#b3bd72', 0.7)
            line(
                'M4.8 14.8h.1M4.6 11.4h.1M7.4 8.4h.1M10 11.4h.1M11.8 14.6h.1M14.8 13h.1M17.6 10.8h.1',
                '#2f3818',
                1,
            )
            shape(
                'M4 6.6Q6 2 9.4 3.8L11.6 8Q8.6 4.6 4 6.6ZM14.6 9.4L16 5.4Q18.6 3 23 5.6L22 7.2Q18 5.6 14.6 9.4Z',
                '#4a7f76',
                C.ink,
                0.6,
            )
            shape(
                'M18.8 7.2Q22 4.4 26 6L29 8.2L25 9.8L28.6 12Q24.6 15.2 20.2 13.6Q17.6 10.6 18.8 7.2Z',
                eel,
                C.ink,
                0.8,
            )
            shape('M29 8.2L24.6 9.8L28.6 12L27 10.2Z', '#3a1620', C.ink, 0.4)
            line('M27.6 8.8L27.2 9.8M26.4 9.2L26.2 10M27.4 11.2L27.2 10.4', '#f0ead0', 0.5)
            line('M20.4 7.4Q23 6 25.6 7', '#b3bd72', 0.6)
            line('M20.4 10Q19.8 11.4 20.8 12.6M21.6 10.4Q21.2 11.4 21.8 12.4', '#2f3818', 0.5)
            gaze(disc, 23.6, 8.2, 0.95)
        },
        { tall: 1 },
    ),
    design(
        11,
        25,
        26,
        ({ shape, line }) => {
            const hide = '#74405f'
            shape('M9 13H13.4L12.4 19.4H8.6Z', C.woodDark, C.ink, 0.8)
            shape('M4 3.6H28L31 2.2H35.6V17.8H31L28 16.4H4Q.6 10 4 3.6Z', '#46585c', C.ink, 0.8)
            line('M4.6 5.2H28', '#a3b8b0', 0.7)
            line('M4.6 14.8H28', '#1f2e34', 0.9)
            for (const x of [6, 28]) {
                shape(`M${x - 1.6} 3H${x + 1.6}V17H${x - 1.6}Z`, '#8a7444', C.ink, 0.6)
                line(`M${x - 0.8} 4V16`, C.goldHi, 0.5)
            }
            shape('M31.6 1.6H35.6V18.4H31.6Z', C.gold, C.ink, 0.7)
            line('M32.6 3V17M34.4 3V17', C.goldDark, 0.6)
            for (const path of [
                'M13 3Q6.6 7 9.6 12Q13 16.4 8.4 18.4Q6 19 5.6 17',
                'M17 5Q14.6 10.6 18.6 14Q22 17.6 18 19.4',
                'M21 4.6Q19.4 10 23.6 12.4Q27 15 24.6 18.4',
                'M24.4 3Q31 5.4 28.6 10Q28 13.6 31.4 13.8',
            ]) {
                line(path, C.ink, 3.9)
                line(path, hide, 2.7)
                line(path, '#c98f94', 0.5)
            }
            line(
                'M8.8 10h.1M9.8 13h.1M10 16h.1M16.4 9.4h.1M18 13.4h.1M20 16.6h.1M21 9h.1M23.6 12.6h.1M25.6 15.6h.1M28 7h.1',
                '#e3c3b0',
                0.8,
            )
            shape(
                'M10.6 5Q7.6 0 10.4 -3.4Q13.6 -7 18 -6.6Q24 -6.4 26 -2.4Q27.6 1.4 25.4 5Q22 7.6 18 7Q13 7.8 10.6 5Z',
                hide,
                C.ink,
                0.8,
            )
            line('M12 -2Q14 -5 17.6 -5.2', '#c98f94', 0.9)
            line('M15 -3.4h.1M18 -4h.1M13.4 -.4h.1M21.4 -3.6h.1M12.6 2.4h.1M24 -1h.1', '#4a2440', 1)
            line('M13 5Q17.4 6.4 22.6 5.2', '#4a2440', 0.7)
            shape('M16.6 1.6Q19.8 -1.6 23.8 .8Q21 4.4 16.6 1.6Z', '#e0b04a', C.ink, 0.7)
            line('M18.4 1.5H22.2', C.ink, 1)
            line('M15.4 .4Q19.6 -3.2 24.6 -.6', '#4a2440', 0.9)
        },
        { tall: 7 },
    ),
]

export const coralWeapon = armory(C.ink, arsenal)

export function gaze(disc: Pen['disc'], x: number, y: number, r: number) {
    disc(x, y, r, '#e0b04a')
    disc(x + r * 0.2, y, r * 0.1, C.ink, C.ink)
}

export function urchin(
    { line, disc }: Pick<Pen, 'line' | 'disc'>,
    x: number,
    y: number,
    r: number,
) {
    let spines = ''
    const count = 18
    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2
        const reach = r * (i % 2 ? 1 : 0.84)
        spines += `M${x} ${y}L${x + Math.cos(a) * reach} ${y + Math.sin(a) * reach}`
    }
    line(spines, C.ink, r * 0.26)
    line(spines, C.violetHi, r * 0.12)
    disc(x, y, r * 0.56, C.violet)
    disc(x - r * 0.18, y - r * 0.2, r * 0.13, C.violetHi, C.violetHi)
}
