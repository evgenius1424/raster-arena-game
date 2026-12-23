import { armory, design, type Pen } from '../illustration'
import { circle } from './draw'
import { M } from './palette'

export const METAL_WEAPON_NAMES = [
    'Mic Stand',
    'Double Kick',
    'Pig Squeal',
    'Energy Drink',
    'Half Stack',
    'Pinch Harmonic',
    'Keytar',
    'Feedback',
    'Breakdown',
]

const arsenal = [
    design(
        9,
        16,
        null,
        ({ shape, line, disc }) => {
            shape('M.8 3.6Q4 2.6 4 10Q4 17.4 .8 16.4Z', M.tolex)
            shape('M3 8.8H25V11.2H3Z', M.steel)
            line('M4 9.5H24', M.steelHi, 0.7)
            shape('M14 8H18V12H14Z', M.tolex)
            line('M7 8.400L10 11.600M10.400 8.4L13.4 11.6M20 8.4L22.4 11.6', M.crimson, 1.3)
            shape('M24.4 8.2L32 7V13L24.4 11.8Z', M.tolex)
            line('M25.6 9.200L31 8.4', M.tolexHi, 0.9)
            disc(35, 10, 4, M.steel)
            line(
                'M32.4 7.6L37.4 12.6M32 10.200L35 13.200M35 6.8L38.2 10M33 12.4L37.600 7.6M31.8 10L35 6.600',
                M.steelDark,
                0.6,
            )
            line('M33.4 7.6Q34.6 6.8 36 7.2', '#ffffff', 0.9)
        },
        { reach: 15, tall: 1 },
    ),
    design(
        9,
        24,
        22,
        ({ shape, line, disc }) => {
            shape('M7 13.6H11.4L10.6 20H6.6Z', M.tolex)
            shape('M3 .4H18Q20.4 7.600 18 15.6H3Q.6 7.6 3 .4Z', M.crimson)
            line('M5 2.200H16.6', M.crimsonHi, 1.2)
            line('M5 13.6H16.6', M.crimsonDark, 1.2)
            shape('M2.6 -.4H5.4V16.4H2.6Z', M.steelHi, M.ink, 0.8)
            shape('M15.8 -.4H18.8V16.400H15.8Z', M.steelHi, M.ink, 0.8)
            for (const y of [3.6, 8, 12.4]) line(`M8 ${y}H13.200`, M.steelHi, 1.5)
            for (const [y, x] of [
                [4, 31],
                [11.6, 28],
            ] as const) {
                line(`M18.8 ${y}H${x - 3}`, M.ink, 3)
                line(`M18.8 ${y}H${x - 3}`, M.steelHi, 1.3)
                shape(
                    `M${x - 4} ${y - 2.8}H${x}Q${x + 3.2} ${y} ${x} ${y + 2.8}H${x - 4}Z`,
                    M.boneHi,
                )
                line(`M${x - 2.6} ${y - 1.4}H${x - 0.6}`, M.gold, 1.1)
            }
            disc(10.6, 8, 0.1, M.steelHi, M.steelHi)
        },
        { tall: 1 },
    ),
    design(
        8,
        25,
        20,
        ({ shape, line, disc }) => {
            shape('M5 13H9.4L8.6 19.6H4.8Z', M.tolex)
            shape('M7.4 2.4L6 -3Q11 -3.4 12.8 .8Z', M.pigDark)
            shape('M3 9Q2.600 .2 12 -.2Q19 .4 21 5L22 14Q17 18.200 10 17.4Q3.6 16 3 9Z', M.pig)
            shape('M11 1.800L11.4 -4Q17 -2.8 17 2.4Z', M.pig)
            line('M12.800 .6L13 -1.800Q15 -.8 15.200 1.400', M.pigHi, 1)
            line('M5.4 8Q6 3.2 10 2', M.pigHi, 1.4)
            line('M14.2 5.200L18.4 4.6', M.pigDark, 1.3)
            disc(16.6, 7, 1.1, M.ink)
            line('M16.800 6.6h.1', '#ffffff', 0.8)
            shape('M20.4 4.4Q26 3 27 5V14.4Q25.6 16.200 21 14.8Q19.4 9.6 20.4 4.4Z', M.pigHi)
            disc(23.8, 8, 1.1, M.pigDark, M.pigDark)
            disc(23.8, 11.8, 1.1, M.pigDark, M.pigDark)
            line('M13 13.800Q16.4 15.6 19.4 13.8', M.pigDark, 1.2)
            line('M29.6 5.6Q31.6 10 29.6 14.4M32 3.8Q34.8 10 32 16.2', M.pigHi, 1.2)
            line('M3.4 10.4Q.6 10.2 .9 7.600Q2 5.8 2.900 7.4Q2.6 8.8 1.900 8', M.pigDark, 1.2)
        },
        { tall: 5 },
    ),
    design(
        9,
        14,
        17,
        ({ shape, line, disc }) => {
            shape('M7.4 3H18.6L20 5V16L18.6 18H7.4L6 16V5Z', '#23202b')
            shape('M7 1.600H19L18.6 3.4H7.4Z', M.steelHi)
            shape('M7.400 17.600H18.600L18 19.4H8Z', M.steel)
            line('M10 1.4Q13 -.4 16 1.4', M.steelDark, 1)
            line('M7.800 5.4V15.6', '#6a6278', 1.3)
            shape('M14.6 5.2L9.600 11H12.6L11 16L17 9.4H13.6Z', M.acid, M.ink, 0.6)
            line('M18.400 5.600V15', '#0f0c14', 1)
            disc(20.4, 1, 1.1, '#f4ffd8', M.acid)
            disc(22.2, 4, 0.8, '#f4ffd8', M.acid)
        },
        { tall: 3 },
    ),
    design(
        11,
        24,
        23,
        ({ shape, line, disc }) => {
            shape('M9 15H13.4L12.400 21H8.4Z', M.tolex)
            shape('M2 -3.600H29V2.2H2Z', '#efe7d6')
            shape('M4 -2.200H27V.800H4Z', M.gold, M.ink, 0.5)
            for (let x = 6.4; x < 22; x += 3.6) {
                disc(x, -0.7, 1.2, M.tolex)
                line(`M${x} -.7L${x + 0.8} -1.500`, '#ffffff', 0.6)
            }
            disc(25, -0.7, 0.9, '#ff5a4a')
            shape('M1 2.200H30V16H1Z', M.tolex)
            shape('M3 4H20V14.200H3Z', M.grille, M.ink, 0.6)
            for (let x = 4.4; x < 20; x += 1.9) line(`M${x} 4.4V13.8`, '#6e6878', 0.5)
            for (let y = 5.6; y < 14; y += 1.9) line(`M3.400 ${y}H19.600`, '#6e6878', 0.5)
            for (const [x, y] of [
                [1.8, 3],
                [29.2, 3],
                [1.8, 15.2],
                [29.2, 15.2],
            ] as const)
                disc(x, y, 1.3, M.steelHi)
            shape('M21.600 3.6H29.4V14.600H21.600Z', '#191520', M.ink, 0.6)
            shape('M28.600 3L35 1.200V17L28.600 15.200Z', '#3b3644')
            shape('M34 1.200Q37 9 34 17Q31.800 9 34 1.200Z', '#191520')
            disc(34.2, 9.1, 1.7, M.bone)
        },
        { tall: 5 },
    ),
    design(
        12,
        33,
        27,
        ({ shape, line, disc }) => {
            shape('M22 8.4H38V11.6H22Z', '#6d4228')
            line('M22.600 9.200H37.6', '#a8744a', 0.7)
            for (let x = 24; x < 38; x += 2.3) line(`M${x} 8.600V11.400`, M.steelHi, 0.6)
            shape(
                'M14 6.6L1 -6Q2 3.2 6 9.6Q2.4 14.8 1.2 23L15.6 14L23.400 13.200V6.800Z',
                '#f2eee6',
            )
            line('M3.4 -2Q5 4.4 8.8 9.6Q5.4 14.4 4 19.4', M.ink, 0.9)
            line('M4 -2.400L14.400 7.600H22', '#ffffff', 1)
            line('M5.4 1.4L13.600 8.600M5.600 17.600L13.800 12.400', M.ink, 0.8)
            shape('M13 7.200H15.600V12.800H13Z', M.ink)
            shape('M18.200 7.400H20.200V12.600H18.200Z', M.ink)
            disc(8.4, 14.2, 0.9, M.gold)
            disc(10.8, 13, 0.9, M.gold)
            shape('M37.400 7.800L45.600 4.600L42.400 10L44 14.400L37.400 12.200Z', '#f2eee6')
            for (const x of [39.4, 41.6]) line(`M${x} 6.600V5M${x} 13V14.600`, M.steelDark, 1.2)
            line('M12.200 9.400H42M12.200 10.700H41.600', M.crimson, 0.55)
        },
        { tall: 7 },
    ),
    design(
        9,
        26,
        26,
        ({ shape, line, disc }) => {
            shape('M1 3.400L5 2.400H22.400L24 4.400V15.400L20.400 16.800H4L.8 14Z', '#7a2fa8')
            line('M2.800 4.600L5.400 3.800H21.600', '#d8a4ff', 1.1)
            shape('M4.400 7.200H22.600V15H4.400Z', '#fbf7ee', M.ink, 0.7)
            for (let x = 7; x < 22; x += 2.6) line(`M${x} 7.400V14.800`, '#6a6278', 0.5)
            for (const x of [7, 9.6, 14.8, 17.4, 20]) line(`M${x} 7.600V11.400`, M.ink, 1.5)
            for (const [x, c] of [
                [7, '#ff6a7a'],
                [10, M.goldHi],
                [13, '#7af0d8'],
            ] as const)
                disc(x, 5.4, 0.8, c)
            shape('M23.600 7.600H33V12.400H23.600Z', '#5a1f80')
            line('M25 8.800H32', '#b678e8', 0.9)
            shape('M32.400 6.200H35L36.400 10L35 13.800H32.400Z', M.steelHi)
        },
        { tall: 0 },
    ),
    design(
        9,
        23,
        20,
        ({ shape, line, disc }) => {
            shape('M7 14.400H11.4L10.600 20H6.600Z', M.tolex)
            line('M6 1.800Q11 -2.200 16 1.800', M.ink, 2.6)
            line('M6 1.800Q11 -2.200 16 1.800', M.tolexHi, 1.2)
            shape('M1 2H20V15.400H1Z', '#d9662a')
            line('M2.400 3.200H18.800', '#ffb27a', 0.9)
            shape('M2.600 6H15V14H2.600Z', M.tolex, M.ink, 0.6)
            line(circle(8.8, 10, 3.2), '#7a7286', 0.9)
            disc(8.8, 10, 1.1, '#7a7286')
            for (const x of [4.4, 7.6, 10.8]) disc(x, 4.5, 0.7, M.bone)
            disc(17.4, 5, 0.9, '#ff4a4a')
            shape('M19.600 8.200H23V11.800H19.600Z', M.steel)
            shape('M23 7.400H28V12.600H23Z', M.ink)
            shape('M28 8.800H31L32.600 10L31 11.200H28Z', M.goldHi, M.ink, 0.7)
            line('M31.800 6.600L30.200 8.200M33.200 13.400L31 11.800', M.volt, 1.1)
        },
        { tall: 2 },
    ),
    design(
        12,
        27,
        27,
        ({ shape, line, disc }) => {
            shape('M10 17H14.400L13.400 23H9.400Z', M.tolex)
            shape('M2 -3H26Q29.800 9 26 21.400H2Q-1.400 9 2 -3Z', '#2a2230')
            line('M4.600 -1H23.800', '#7a6a8a', 1.3)
            for (const x of [3, 23.4])
                shape(`M${x - 1} -4.4H${x + 3}V22.600H${x - 1}Z`, M.steelHi, M.ink, 0.8)
            for (const y of [-0.4, 18.4]) shape(`M7 ${y - 1}H21V${y + 1}H7Z`, M.steel, M.ink, 0.5)
            winged({ shape, line, disc }, 14, 8.8, 1.05)
            shape('M26 -4.400Q36 -4 36.400 9Q36 22 26 22.600Q32.400 9 26 -4.400Z', M.crimson)
            line('M29 -2.4Q34.4 1 34.600 9', M.crimsonHi, 1.3)
            line('M38 3Q39.400 9 38 15', M.crimsonHi, 1.2)
        },
        { tall: 6 },
    ),
]

export const metalWeapon = armory(M.ink, arsenal)

export function winged(
    { shape, line, disc }: Pick<Pen, 'shape' | 'line' | 'disc'>,
    x: number,
    y: number,
    s: number,
) {
    const at = (path: string) =>
        path.replace(
            /(-?[\d.]+) (-?[\d.]+)/g,
            (_, a, b) => `${x + Number(a) * s} ${y + Number(b) * s}`,
        )
    for (const f of [-1, 1])
        shape(
            at(
                `M${2 * f} 1Q${4 * f} -5 ${9 * f} -6Q${9 * f} -4 ${8 * f} -3Q${9 * f} -2 ${7.4 * f} -0.6Q${8 * f} 0.6 ${6 * f} 1.4Q${6 * f} 3 ${2.4 * f} 3Z`,
            ),
            M.bone,
            M.ink,
            0.6,
        )
    shape(
        at(
            'M-3.6 -1Q-3.6 -5 0 -5.2Q3.6 -5 3.6 -1Q3.4 1 2.4 1.6L2.2 4Q0 5.2 -2.2 4L-2.4 1.6Q-3.4 1 -3.6 -1Z',
        ),
        M.boneHi,
        M.ink,
        0.8,
    )
    disc(x - 1.5 * s, y - 0.6 * s, 0.75 * s, M.ink)
    disc(x + 1.5 * s, y - 0.6 * s, 0.75 * s, M.ink)
    line(at('M-0.8 2.6L-0.8 4M0.8 2.6L0.8 4'), M.ink, 0.6)
}
