import { armory, design, type Pen } from '../illustration'
import { circle } from './draw'
import { M } from './palette'

export const METAL_WEAPON_NAMES = [
    'Thorns',
    'Double Kick',
    'Heartbreak',
    'Poison',
    'Half Stack',
    'Black Rose',
    'Love Letters',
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
            shape('M3.600 8.8H25V11.2H3.600Z', '#4a4458')
            line('M4.600 9.5H24', M.steelHi, 0.7)
            line('M4 9.600Q6.600 5.600 9.400 10T15 10T20.400 10T25 9', M.ink, 2.6)
            line('M4 9.600Q6.600 5.600 9.400 10T15 10T20.400 10T25 9', '#5f7a52', 1.3)
            line(
                'M6.600 7.200L5.800 4.800M12.200 12.200L13 14.600M17.600 7.600L18.400 5.200M22.600 11.600L22 14',
                M.ink,
                1.5,
            )
            roseMark(shape, line, 11.4, 7.4, 3.4)
            shape('M24.4 8.2L32 7V13L24.4 11.8Z', M.tolex)
            disc(35, 10, 4, M.steel)
            line(
                'M32.4 7.6L37.4 12.6M32 10.200L35 13.200M35 6.8L38.2 10M33 12.4L37.600 7.6M31.8 10L35 6.600',
                M.steelDark,
                0.6,
            )
            roseMark(shape, line, 27.6, 9.6, 4)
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
        9,
        25,
        20,
        ({ shape, line, disc }) => {
            shape('M7 14H11.4L10.6 20.600H6.800Z', M.tolex)
            shape('M20 6.200H30V13.800H20Z', M.steel)
            line('M21 7.400H29', M.steelHi, 1)
            shape('M29.400 4.400L35 2.600V17.400L29.400 15.600Z', '#3b3448')
            shape('M35 2.600Q36.800 10 35 17.400Q33.200 10 35 2.600Z', '#17111d')
            shape(
                'M12.500 20Q-.6 11.600 1.400 3.600Q3.600 -3 9.400 -1.400Q11.800 -.6 12.700 1.800Q14.600 -2.800 19 -2.400Q24.600 -1.200 24.200 5Q23.400 13 12.500 20Z',
                '#c8263e',
            )
            line('M3.800 6Q3.800 1.200 7.600 .8M21.800 5.600Q21 11 14.600 15.800', '#ff8e98', 1.5)
            line('M12.600 1.600L9.400 5.800L14.600 9L10.600 13L13 18.600', M.ink, 2.2)
            line('M12.600 1.600L9.400 5.800L14.600 9L10.600 13L13 18.600', '#5e0f22', 0.9)
            line('M4 13.600L7 11.200M5.600 15L8.400 12.600M4.600 11.800L8 14.800', M.boneHi, 0.9)
            disc(17.8, 2.6, 0.9, '#ffffff', '#ffd0d4')
        },
        { tall: 4 },
    ),
    design(
        9,
        14,
        17,
        ({ shape, line, disc }) => {
            shape(
                'M10.600 1H15.400V6Q20.600 8 20.600 13Q20.400 19 13 19.200Q5.600 19 5.400 13Q5.400 8 10.600 6Z',
                '#4c3a70',
            )
            shape(
                'M7 12.400Q10 10.800 13 12.400T19 12.200Q19.400 17.800 13 17.800Q6.800 17.800 7 12.400Z',
                '#8ed83c',
                '#8ed83c',
                0.3,
            )
            shape('M10 -2.200H16V1.600H10Z', '#a8744c')
            line('M8 10.400Q8.600 8.400 11 7.400', '#c9b4f0', 1.3)
            shape(
                'M10 12.600Q10 9.600 13 9.600Q16 9.600 16 12.600Q16 14 14.800 14.400V16H11.200V14.400Q10 14 10 12.600Z',
                M.boneHi,
                M.ink,
                0.7,
            )
            disc(11.9, 12.6, 0.6, M.ink)
            disc(14.1, 12.6, 0.6, M.ink)
            disc(18, -0.8, 1, '#e4ffb0', '#8ed83c')
            disc(20.2, 2, 0.7, '#e4ffb0', '#8ed83c')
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
                '#b3182f',
            )
            line('M3.4 -2Q5 4.4 8.8 9.6Q5.4 14.4 4 19.4', M.ink, 0.9)
            line('M4 -2.400L14.400 7.600H22', '#ffffff', 1)
            line('M5.4 1.4L13.600 8.600M5.600 17.600L13.800 12.400', M.ink, 0.8)
            shape('M13 7.200H15.600V12.800H13Z', M.ink)
            shape('M18.200 7.400H20.200V12.600H18.200Z', M.ink)
            roseMark(shape, line, 7.4, 9.8, 3.6)
            disc(8.4, 14.2, 0.9, M.gold)
            disc(10.8, 13, 0.9, M.gold)
            shape('M37.400 7.800L45.600 4.600L42.400 10L44 14.400L37.400 12.200Z', '#b3182f')
            for (const x of [39.4, 41.6]) line(`M${x} 6.600V5M${x} 13V14.600`, M.steelDark, 1.2)
            line('M12.200 9.400H42M12.200 10.700H41.600', M.steelHi, 0.55)
        },
        { tall: 7 },
    ),
    design(
        9,
        23,
        21,
        ({ shape, line, disc }) => {
            shape('M7.600 13H12L11.200 19.600H7.200Z', M.tolex)
            shape('M2 2H24V6H2Z', '#3b3448')
            shape('M1 4.600H25V16H1Z', '#cfc2b4')
            shape('M2 1.400H26V13H2Z', '#efe4d4')
            shape('M3 -.8H27V11H3Z', '#fbf4e8')
            line(
                'M3.600 -.2L15 6.400L26.400 -.2M3.600 10.400L11.400 4.600M26.400 10.400L18.600 4.600',
                '#b9a792',
                0.9,
            )
            shape(
                'M15 9.200Q10.600 6 11.400 3.600Q12.600 1.600 14.200 2.600L15 3.600L15.800 2.600Q17.600 1.600 18.600 3.600Q19.200 6 15 9.200Z',
                '#c8263e',
                M.ink,
                0.7,
            )
            shape('M20.600 -1.200H23.200V16.400H20.600Z', '#7c1a30', M.ink, 0.6)
            shape('M26 6.800H32V13.200H26Z', '#3b3448')
            line('M27 8H31.400', M.tolexHi, 0.9)
            disc(31.4, 10, 1.2, '#ffb8c8')
        },
        { tall: 2 },
    ),
    design(
        9,
        23,
        20,
        ({ shape, line, disc }) => {
            shape('M7 14.400H11.4L10.600 20H6.600Z', M.tolex)
            line('M6 1.800Q11 -2.200 16 1.800', M.ink, 2.6)
            line('M6 1.800Q11 -2.200 16 1.800', M.tolexHi, 1.2)
            shape('M1 2H20V15.400H1Z', '#2f2838')
            line('M2.400 3.200H18.800', '#7d7294', 0.9)
            shape('M2.600 6H15V14H2.600Z', '#7c1a30', M.ink, 0.6)
            line(circle(8.8, 10, 3.2), '#d2485a', 0.9)
            disc(8.8, 10, 1.1, '#d2485a')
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

function roseMark(shape: Pen['shape'], line: Pen['line'], x: number, y: number, r: number) {
    shape(circle(x, y, r), '#c8263e', M.ink, 0.8)
    line(
        `M${x - r * 0.6} ${y - r * 0.2}q${r * 0.5} ${-r * 0.7} ${r} ${-r * 0.1}q${r * 0.1} ${r * 0.8} ${-r * 0.6} ${r * 0.6}q${-r * 0.4} ${-r * 0.3} 0 ${-r * 0.5}M${x - r * 0.7} ${y + r * 0.4}q${r * 0.7} ${r * 0.7} ${r * 1.4} ${-r * 0.1}`,
        '#6a1024',
        0.7,
    )
}
