import { armory, design } from '../illustration'
import { H } from './palette'

export const arsenal = [
    design(
        7,
        11,
        null,
        ({ shape, line, disc }) => {
            line('M5 11Q-1 13 2 17Q5 20 9 17', H.ink, 2.4)
            line('M5 11Q-1 13 2 17Q5 20 9 17', H.amber, 1)
            shape('M4 7.4H15V13H4Q2.4 13 2.4 11.4V9Q2.4 7.4 4 7.4Z', H.rubber)
            line('M4.4 8.8H13.6', '#7d969e', 1)
            disc(10, 10.6, 1.2, H.red)
            shape('M14.6 3.4L19 1.6V18.4L14.6 16.6Z', H.red)
            line('M16 4.6V8', '#ff9c92', 1.1)
            shape('M19 1H21.6V19H19Z', H.steel)
            line('M24 5L27 3.4M24.6 10H28.6M24 15L27 16.6', '#e6ffff', 1.4)
            line('M23.6 7.6L26 8.2L25 9M23.6 12.6L26 12L25 13.2', '#8fe8ff', 0.8)
        },
        { reach: 17 },
    ),
    design(9, 23, 21, ({ shape, line, disc }) => {
        shape('M7.6 12.6H12.4L11.4 19H7Z', H.rubber)
        shape('M3 6.4H19L21.6 8.4V13H3Q1.4 13 1.4 11.4V8Q1.4 6.4 3 6.4Z', H.steel)
        line('M3.6 8H18.4', H.steelHi, 1.2)
        shape('M5.4 0.8H14.6V6.4H5.4Z', '#3d8fd1')
        line('M7.2 1.2V6M9 1.2V6M10.8 1.2V6M12.6 1.2V6', '#a9dcff', 0.7)
        shape('M4 0H5.8V7H4ZM14.2 0H16V7H14.2Z', H.cream, H.ink, 0.8)
        line('M14.6 2Q22 0.4 25 7.4', '#7cc8ff', 0.9)
        shape('M21 8.4H27V11.8H21Z', H.steelDark)
        line('M27 10.4Q31.6 11.2 31 6', H.ink, 2.6)
        line('M27 10.4Q33.4 11.4 32.4 5.6', H.steelHi, 1.2)
        disc(5.6, 10.4, 1.3, H.red)
    }),
    design(9, 21, 20, ({ shape, line, disc }) => {
        shape('M7.4 13H12.4L11.4 19H7Z', H.rubber)
        shape('M2 3H21Q22.6 3 22.6 4.6V13.4Q22.6 15 21 15H2Z', '#74c7bd')
        line('M3.4 4.6H20.6', '#c5f3ea', 1.2)
        for (const [x, y] of [
            [6, 8],
            [10.4, 11.4],
            [15, 8],
        ] as const) {
            for (let i = 0; i < 5; i++) {
                const a = (i * Math.PI * 2) / 5
                line(`M${x} ${y}l${Math.cos(a) * 1.5} ${Math.sin(a) * 1.5}`, '#ffffff', 1.5)
            }
            disc(x, y, 0.5, H.amber, H.amber)
        }
        shape('M22 5.4Q25 1.4 30 1L28.6 6L31.6 10L28.4 13.6L30 19Q25 17.6 22 13Z', '#ffffff')
        line('M23.4 7Q26 4 28.4 3M23.6 10H29M23.4 12Q25.6 15 28.4 16.6', '#b7cdd0', 0.9)
        line('M8 1.4H15', H.ink, 2.6)
        line('M8 1.4H15', H.red, 1.2)
    }),
    design(
        9,
        19,
        20,
        ({ shape, line, disc }) => {
            shape('M7 13H12L11 19H7Z', H.rubber)
            shape('M2 9.4H22V13.4H2Z', H.steelDark)
            line('M3.4 10.6H20.6', H.steel, 1)
            shape('M4 -1.4H19L17 9.4H6Z', '#7bdc55')
            line('M6.2 1L7.6 7.6', '#d9ffb8', 1.6)
            disc(12, 5, 1.6, '#e2474a', '#a5333c')
            disc(14.4, 2.6, 0.7, '#d9ffb8', '#d9ffb8')
            shape('M2.8 -3.4Q11.6 -5.4 20.2 -3.4V-1H2.8Z', H.cream, H.ink, 0.9)
            shape('M22 6.4H28V14H22Z', H.oxygen)
            shape('M27 5.4H29V15H27Z', H.steel, H.ink, 0.8)
        },
        { tall: 5 },
    ),
    design(
        11,
        24,
        23,
        ({ shape, line, disc }) => {
            shape('M9.4 14H14L13 20H9Z', H.rubber)
            shape('M5 3.4H25Q32.6 3.6 32.6 10Q32.6 16.4 25 16.6H5Q2.4 10 5 3.4Z', H.oxygen)
            line('M6 5.4H25Q29.4 5.8 30.4 8.6', H.oxygenHi, 1.7)
            shape('M10 3.4H20V16.6H10Z', H.cream, H.ink, 0.8)
            line('M15 6.6Q18 6.6 18 10T15 13.4T12 10T15 6.6', H.ink, 1.2)
            shape('M24 3.4H26.6V16.6H24Z', H.steel, H.ink, 0.8)
            shape('M1 7H5V13H1Z', H.amber)
            line('M1 4.4V15.6', H.ink, 2.6)
            line('M1.2 5V15', H.red, 1.2)
            shape('M12 -1.8Q17 -4 21 -1.8V1.6H12Z', H.steelHi)
            line('M14 0.4L18.4 -1.4', H.red, 1)
            line('M16.4 1.8V3.4', H.ink, 1.8)
            disc(32.6, 10, 2.4, H.steel)
        },
        { tall: 4 },
    ),
    design(12, 30, 25, ({ shape, line }) => {
        shape('M10 13H15L14 19H10Z', H.rubber)
        shape('M0.8 4.6H3.4V15.4H0.8Z', H.steel)
        shape('M3 8.4H10V11.6H3Z', H.steelHi)
        shape('M9 3.8H11.6V16.2H9Z', H.steel)
        shape('M11 5H29V15H11Z', '#dff6f4')
        shape('M17 6.4H28V13.6H17Z', '#ff7a8c', '#c74a62', 0.7)
        line('M18 7.8H27', '#ffd0d4', 1.2)
        shape('M14.6 5.6H17V14.4H14.6Z', H.rubber, H.ink, 0.7)
        for (let x = 19; x < 28; x += 2.2) line(`M${x} 11.4V14.6`, H.ink, 0.7)
        shape('M29 7.6L33 9V11L29 12.4Z', H.steel)
        line('M33 10H42', H.ink, 2.2)
        line('M33 10H42', H.steelHi, 1)
    }),
    design(7, 21, null, ({ shape, line, disc }) => {
        shape('M5.4 13H10L9.4 19H5.4Z', H.rubber)
        shape(
            'M5 2.4H21Q23 2.4 23 4.4V15.6Q23 17.6 21 17.6H5Q3 17.6 3 15.6V4.4Q3 2.4 5 2.4Z',
            '#f29a3e',
        )
        line('M5 4.2H20.6', '#ffd49a', 1.3)
        shape('M7.4 5.6H17.6V15H7.4Z', H.cream, H.ink, 0.7)
        line('M9 8H16M9 10.2H14.6M9 12.4H15.6', '#8b9a96', 0.8)
        for (const [x, y, c] of [
            [20.2, 7, '#7ff0c8'],
            [20.2, 11, H.red],
            [20.2, 14.4, '#7ff0c8'],
        ] as const)
            disc(x, y, 1.3, c)
        shape('M23 3.4H26.4V16.6H23Z', H.steelHi)
        line('M24 5V15M25.4 5V15', '#9fb2b8', 0.6)
        shape('M26 7H28.6V13H26Z', H.rubber)
    }),
    design(9, 20, 19, ({ shape, line, disc }) => {
        shape('M7.4 14H12L11 19.4H7.4Z', H.rubber)
        shape('M3 4H19V15H3Q1.6 15 1.6 13.6V5.4Q1.6 4 3 4Z', H.steel)
        line('M3.6 5.6H17.6', H.steelHi, 1.2)
        shape('M4.4 7H13V13H4.4Z', '#123c4c', H.ink, 0.8)
        line(
            'M6 10H11.4M6.8 8.2Q8 10 6.8 11.8M8.7 8.2Q9.9 10 8.7 11.8M10.6 8.2Q11.8 10 10.6 11.8',
            H.xray,
            0.8,
        )
        disc(16, 8, 1.1, H.amber)
        disc(16, 11.6, 1.1, H.trace)
        shape('M19 6L27.4 2.6V17.4L19 14Z', H.steelDark)
        line('M20.4 7.4L26 5', H.steel, 1)
        shape('M27 2.6Q30.4 10 27 17.4Q24.6 10 27 2.6Z', H.xray)
        line('M27.2 6Q28.4 10 27.2 14', '#ffffff', 1)
    }),
    design(
        11,
        25,
        26,
        ({ shape, line, disc }) => {
            shape('M9 15H14L13 21H9Z', H.rubber)
            shape('M3 6H30V16.6H3Q1.6 16.6 1.6 15V7.4Q1.6 6 3 6Z', H.redDark)
            line('M4 7.6H28.6', '#dd6a66', 1.2)
            for (let i = 0; i < 6; i++)
                disc(6 + (i % 3) * 3, 10.4 + Math.floor(i / 3) * 3.2, 1, H.cream)
            shape('M15 9H27V14.6H15Z', '#0c2c30')
            line(
                'M17 10H19.4V13.6H17ZM17 11.8H19.4M22.6 10H25V13.6H22.6ZM22.6 11.8H25',
                H.trace,
                0.9,
            )
            shape('M6 -4.6H22V6H6Z', '#fffdf2')
            line('M8 -2.6H15M8 -0.6H18M8 1.4H16', '#9aa7a2', 0.8)
            line('M15 3.6H20', H.red, 1.5)
            shape('M30 3.4H36V17.4H30Z', H.steel)
            line('M31.4 5V16', H.steelHi, 1.2)
            shape('M35 5H37V16H35Z', '#fffdf2', H.ink, 0.8)
        },
        { tall: 6 },
    ),
]

export const hospitalWeapon = armory(H.ink, arsenal)
