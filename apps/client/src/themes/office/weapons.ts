import { armory, design } from '../illustration'
import { O } from './palette'

export const arsenal = [
    design(
        7,
        11,
        null,
        ({ shape, line, disc }) => {
            shape('M3 9Q6 1.6 15 1.4L24 4.4L27 8.6L23.4 6.8L22.6 9.2L20 6Q13 4.6 9 10.6Z', O.steel)
            shape(
                'M3 11Q6 18.4 15 18.6L24 15.6L27 11.4L23.4 13.2L22.6 10.8L20 14Q13 15.4 9 9.4Z',
                O.steel,
            )
            line('M7 6.4Q10 3 16 2.8L23 5', '#ffffff', 0.9)
            line('M8 14.6Q11 17 16 17L22 15.2', O.steelDark, 0.9)
            shape('M7.4 3.4Q11 0 17 .6L17.4 3Q12 2.8 8.6 6Z', '#a8443f')
            shape('M7.4 16.6Q11 20 17 19.4L17.4 17Q12 17.2 8.6 14Z', '#a8443f')
            disc(6, 10, 2.6, O.iron)
            disc(6, 10, 0.8, O.steel, O.steel)
        },
        { reach: 9 },
    ),
    design(9, 22, 21, ({ shape, line, disc }) => {
        shape('M1.4 14.4H29.6Q31 14.6 31 16.4V17.6H1.4Z', O.iron)
        line('M3 15.4H29', O.steelDark, 0.8)
        shape('M3.6 8.4H31V11.6H3.6Z', O.steel, O.ink, 0.8)
        line('M6 10.2H29.6', O.steelDark, 0.8)
        shape('M1.6 9.4Q.8 3.4 5.4 2.8H25Q31.6 3.4 32 9H8Q4 9.2 3.6 12.6Q1.8 12 1.6 9.4Z', O.teal)
        line('M4 5Q5 4.2 7 4.2H24Q28 4.4 30 7', O.tealHi, 1.3)
        shape('M12 5.4H22V7.4H12Z', '#2c6a70', O.ink, 0.5)
        disc(4.4, 13, 2, O.steel)
        line('M4 13.2H4.8', O.ink, 0.7)
        shape('M29 12H31.4V14H29Z', O.steel, O.ink, 0.6)
    }),
    design(10, 22, 22, ({ shape, line, disc }) => {
        shape('M4 15H28V18.4H4Z', '#ffffff', O.ink, 0.9)
        for (const [x, c] of [
            [7, O.note],
            [10.4, O.pink],
            [13.6, O.glow],
            [17, O.paper],
            [20.6, O.note],
            [24.4, O.pink],
        ] as const)
            disc(x, 16.8, 1, c, O.steelDark)
        shape('M5 7H27V15H5Z', O.iron)
        shape('M2 1.6Q14 -.4 25 1.6L27.6 5.4H7L4 8.6Z', '#5f7fa8')
        line('M5 3Q14 1.2 23.4 2.8', '#b6cdea', 1.2)
        line('M12 5.6V8M21 5.6V8', O.steel, 2.2)
        shape('M26 6.4H31V9.4H26ZM26 10.8H31V13.8H26Z', O.steel)
        line('M30 7.9H31M30 12.3H31', O.ink, 1.4)
        line('M8 9.4H23', O.steelDark, 1)
        disc(9, 12, 1.2, O.steel)
    }),
    design(9, 25, 20, ({ shape, line, disc }) => {
        shape('M6 13H10.4L9.8 18.6H5.4Z', O.woodDark)
        shape('M18 2.4Q28 1.4 32 5.2Q35.4 10 32 14.8Q28 18.6 18 17.6Z', O.jelly)
        shape('M22.6 6.4L29 5.8L29.8 13L23.4 13.6Z', '#3d6a56', '#2c5444', 0.7)
        line('M24 8.2L27.8 7.8', '#d6ffd0', 1.4)
        line('M24.4 10.4h.6M26.4 10.2h.6M28.2 10h.3M24.6 12.2h.6M26.6 12h.6', '#d6ffd0', 1)
        line('M21 4.2Q27.4 3.4 30.6 6.4', O.jellyHi, 1.4)
        shape(
            'M4 6.8Q6.6 6 8 3.6Q10 1 12.6 2.4Q14.6 .4 17 1.6V18.4Q14.6 19.6 12.6 17.6Q10 19 8 16.4Q6.6 14 4 13.2Z',
            O.copper,
        )
        line('M7.6 7.4L16 6.2M7.6 12.6L16 13.8M8 10H16', O.copperDark, 1)
        line('M9 4.8Q10.6 3 12.6 4.2Q14 2.8 16 3.4', O.copperHi, 1.3)
        shape('M16.4 .4H19.4V19.6H16.4Z', O.copperHi)
        disc(3, 10, 2.4, O.copperDark)
    }),
    design(
        12,
        26,
        25,
        ({ shape, line, disc }) => {
            shape('M10 15H14.6L14 21H9Z', O.iron)
            shape('M1 1H12V19H1Z', O.putty)
            line('M3 3V17', '#ffffff', 1.2)
            shape('M5 4.4H10V9H5Z', O.iron, O.ink, 0.6)
            disc(6.6, 13, 1.3, O.waterDark)
            disc(9.8, 13, 1.3, O.red)
            shape('M12 7H15V13H12Z', O.steelDark)
            shape(
                'M14.6 5Q15 .6 19 -.4H29Q32 0 33 2.6V17.4Q32 20 29 20.4H19Q15 19.4 14.6 15Z',
                O.water,
            )
            line('M20 -.2V20.2M25 -.4V20.4M29.6 0V20', O.waterDark, 0.8)
            line('M17.4 3.4Q18.4 1.8 20.4 1.8H28.6', O.waterHi, 1.8)
            line('M16.6 13Q22 11 26 13T32.6 12.4', O.waterHi, 0.9)
            shape('M33 6.6H37V13.4H33Z', '#f4f8fb')
            for (const [x, y] of [
                [19, 9],
                [22.6, 6.6],
                [28, 8.4],
            ] as const)
                disc(x, y, 1, O.waterHi, '#ffffff')
        },
        { tall: 3 },
    ),
    design(13, 30, 25, ({ shape, line, disc }) => {
        shape('M11 13H15.4L14.8 19H10.4Z', O.iron)
        shape('M2 5.4Q2 4 4 4H20L23 6.4V13.6L20 15H4Q2 15 2 13.4Z', '#33343f')
        line('M4 5.8H19.6', '#7e8292', 1)
        disc(6.6, 9.8, 2.2, O.steelDark)
        line('M6 8.8L7.6 9.8L6 10.8', O.ink, 0.9)
        shape('M10.6 8H13.8V11.6H10.6ZM15.4 8H18.6V11.6H15.4Z', O.steelDark, O.ink, 0.6)
        shape('M22.6 6.8H37V13.2H22.6Z', O.steel)
        line('M24 8.2H36', '#ffffff', 1.3)
        line('M24 12H36', O.steelDark, 1)
        shape('M26 6H28.4V14H26ZM31 6H33.4V14H31Z', O.wood, O.ink, 0.7)
        shape('M36.6 5.8H40.4V14.2H36.6Z', O.iron)
        disc(40, 10, 1.7, '#ff5262', '#ffd0d4')
    }),
    design(8, 25, 20, ({ shape, line, disc }) => {
        shape('M6 13H11L10.4 19H5.6Z', '#26272f')
        shape('M2 4.4Q2 2.6 4 2.6H18V15.4H4Q2 15.4 2 13.6Z', '#3a3b47')
        line('M4 4.4H17', '#8287a0', 1)
        disc(8, 9.4, 3.4, O.steelDark)
        disc(8, 9.4, 1.3, O.ink)
        for (const [x, c] of [
            [17, '#7fd0a0'],
            [19.4, O.glow],
            [21.8, O.pink],
            [24.2, O.note],
        ] as const)
            shape(`M${x} 2.4H${x + 2.8}V17.6H${x}Z`, c, O.ink, 0.8)
        shape('M27 2.4H28.6Q29 9 31.4 14.6L29.4 17.6H27Z', O.note, O.ink, 0.8)
        line('M28 6V14', '#b8962c', 0.7)
    }),
    design(
        8,
        26,
        21,
        ({ shape, line, disc }) => {
            line('M3 8Q-1.4 8 1.4 13Q4 18 9 16', O.ink, 3.2)
            line('M3 8Q-1.4 8 1.4 13Q4 18 9 16', O.putty, 1.5)
            shape(
                'M3 5Q3 3.6 4.6 3.6H25.4Q27 3.6 27 5V13.6Q27 15 25.4 15H4.6Q3 15 3 13.6Z',
                O.paper,
            )
            line('M5 5H25', '#ffffff', 1)
            shape('M5 7H8.4V12H5Z', '#ff7a3c', O.ink, 0.7)
            for (const x of [12.4, 17.8, 23.2]) {
                disc(x, 9.4, 2.3, O.putty)
                line(`M${x - 0.8} 8.6V10M${x + 0.8} 8.6V10`, O.ink, 0.8)
            }
            line('M14 4Q14 -.4 18.4 .6', O.iron, 1.6)
            shape('M11.6 2.6H16V5.4H11.6Z', O.iron, O.ink, 0.7)
            shape('M27 7.4H29.6V12.6H27Z', O.iron)
            line('M29.6 8.6L31.6 7.6M29.6 11.4L31.6 12.4', O.woodHi, 1.3)
            disc(31, 10, 1.1, '#ffffff', O.glow)
        },
        { tall: 2 },
    ),
    design(
        12,
        27,
        27,
        ({ shape, line, disc }) => {
            shape('M10 17H15L14.4 22H9.4Z', O.iron)
            shape('M2 -2.6L27 -5L28 -2.4L3 0Z', O.puttyDark)
            shape('M3 -.6H29V2.6H3Z', '#c8ffd8', '#58e08a', 0.9)
            shape('M1.6 2.4H31V18.4H1.6Z', O.putty)
            line('M3.4 4.2H29.4', '#ffffff', 1.1)
            shape('M4 6H13V11H4Z', '#33343f', O.ink, 0.7)
            line('M5.4 7.6H9.4M5.4 9.2H11', '#7fe0a0', 0.8)
            disc(16, 7, 1.1, O.jelly)
            disc(19.4, 7, 1.1, O.red)
            line('M4 13.4H24M4 15.8H24', O.puttyDark, 1)
            shape('M26 5H34V15H26Z', '#33343f')
            shape('M31 6.4L36.6 5.4L38 9L36.8 11L38 14L31 13.6L32.6 10Z', O.paper, O.ink, 0.8)
            line('M33.4 7.8L35.8 9.8L33.8 12', O.paperDark, 0.8)
            shape('M20 10H23.4V12H20Z', O.note, O.ink, 0.5)
        },
        { tall: 6 },
    ),
]

export const officeWeapon = armory(O.ink, arsenal)
