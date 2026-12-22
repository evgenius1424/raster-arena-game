import { armory, design, type Pen } from '../illustration'
import { S } from './palette'

const IRON = '#3a3f58'
const BRONZE = '#a8743a'

export const arsenal = [
    design(
        7,
        11,
        null,
        ({ shape, line }) => {
            line('M1.6 11.6L12 10.2', S.ink, 4.4)
            line('M1.8 11.5L11.6 10.3', '#34437e', 2.8)
            line('M3 10.5L4.2 12.1M5.6 10.2L6.8 11.8M8.2 9.8L9.4 11.5', S.paper, 1)
            shape('M13.4 8.4Q23 8.6 31 4.6Q26 11.4 13.6 11.6Z', S.steel)
            line('M14 10.5Q24 10.2 29.4 6.4', S.steelHi, 1)
            shape('M12 6.4L14 6.2L14.4 13.6L12.4 13.8Z', S.gold, S.ink, 0.8)
        },
        { reach: 13 },
    ),
    design(10, 20, 22, ({ shape, line, disc }) => {
        shape('M1 9L9 8L11 13L8 17H5L6 13L1 14Z', S.wood)
        shape('M10 2H18V6.4H10Z', S.woodHi)
        line('M12 3.2V6M14 3.2V6M16 3.2V6', S.steelHi, 0.9)
        for (const y of [5.8, 9.8]) {
            shape(`M18 ${y}H29V${y + 3.4}H18Z`, S.bamboo)
            line(`M19 ${y + 0.9}H28.4`, S.bambooHi, 0.8)
            line(`M22 ${y}V${y + 3.4}M26 ${y}V${y + 3.4}`, '#5c683c', 0.9)
            line(`M29 ${y + 1.7}H30.4`, S.steelHi, 1.2)
        }
        shape('M6.6 5.6H19V13.6H6.6Z', S.lacquer)
        line('M7.6 6.6H18', '#ee8a70', 0.8)
        line('M9 5.8V13.4M17 5.8V13.4', S.gold, 1.3)
        disc(13, 9.7, 1.9, S.gold)
    }),
    design(9, 21, 21, ({ shape, line, disc }) => {
        shape('M1 15.6Q1.6 10 8 8.6H27V13.4H13L9.4 15.6Q4 19 1 15.6Z', S.wood)
        line('M3 14Q5 10.6 9 10.2H26', S.woodHi, 0.9)
        shape('M8 6H30V10.4H8Z', IRON)
        shape('M27.6 5H30V11.4H27.6Z', BRONZE)
        line('M9 7H27', S.steel, 0.8)
        line('M13 6V13.2M20 6V13.2M25 6V13.2', S.gold, 1.4)
        line('M11.4 6.4Q9 2 13.6 2.2', S.ink, 2.6)
        line('M11.4 6.2Q9.4 2.6 13.4 2.6', S.gold, 1.2)
        disc(14, 3, 1.4, '#ff8f4a', S.lacquerDark)
    }),
    design(10, 19, 21, ({ shape, line, disc }) => {
        shape('M2 9H10V14L8 18H4L5.6 14H2Z', S.wood)
        disc(12.6, 4.4, 3.2, '#8b4a3c')
        line('M10.6 3.6Q12 2 13.6 2.2', '#d08a6c', 0.9)
        line('M14.6 2.4L16.4 0.8', '#ffc46b', 1.1)
        shape('M8 5.4H27V14.6H8Z', S.bamboo)
        line('M9 6.8H26', S.bambooHi, 1.1)
        shape('M26 4.4H29.4V15.6H26Z', '#6a7743')
        for (const x of [11, 13, 19, 21]) line(`M${x} 5.4V14.6`, S.straw, 1.5)
        line('M12 5.6V14.4M20 5.6V14.4', S.strawDark, 0.6)
    }),
    design(11, 24, 24, ({ shape, line, disc }) => {
        shape('M8 12H13L12 18.4H8Z M22 13H26V16.8H22Z', S.wood)
        shape('M0.6 5.4L6 7.6V11.4L0.6 13.6L2 9.5Z', S.paper)
        line('M1.6 9.5H6', S.lacquer, 1.2)
        shape('M5 5H30V14H5Z', IRON)
        shape('M29 4H32V15H29Z', BRONZE)
        shape('M5 4.4H8V14.6H5Z', BRONZE)
        line('M9 6.2H28', S.steel, 0.9)
        shape('M31.6 6.4L35.8 10L31.6 13.4Z', S.steelHi)
        line('M13 5V14M23 5V14', S.lacquer, 2.4)
        line('M12 5V14M24 5V14', S.gold, 0.7)
        disc(18, 9.6, 2.2, S.gold)
        line('M23 14Q22.6 17 24 19', S.lacquer, 1.4)
    }),
    design(
        13,
        28,
        26,
        ({ shape, line, disc }) => {
            line('M23 -7L13.4 10.4L23 23', '#efe6d8', 0.7)
            const stave =
                'M23 -7.4Q21.6 -4.6 25.6 -1Q30 4 27.6 11.4Q30 17 25.4 20Q22.4 21.6 23 23.6'
            line(stave, S.ink, 4)
            line(stave, S.lacquerDark, 2.4)
            line('M25.8 -0.6Q29.4 4 27.4 10', '#c65a4a', 0.8)
            line('M25.5 -1.2L24.4 0M29 4.6L27.2 5M28.4 15.6L26.8 15.2', S.gold, 1.4)
            line('M27.8 8.4L27.7 14', S.paper, 3)
            line('M12 10H37', S.ink, 2.6)
            line('M12.6 10H37', S.straw, 1.2)
            shape('M12 10L14 6.8H19L17 10L19 13.2H14Z', S.petalHi, S.ink, 0.7)
            line('M15 10L16.4 8M15 10L16.4 12', S.petalDeep, 0.8)
            shape('M35 7.2L41.4 10L35 12.8L36.6 10Z', S.steelHi)
            disc(34, 10, 1.4, S.petal, S.petalDeep)
        },
        { tall: 9 },
    ),
    design(6, 21, null, ({ shape, line, disc }) => {
        shape('M3 10H9L8 17H3.6Z', S.wood)
        shape('M2 7H19V13H2Z', IRON)
        shape('M18 5.4H27V7.8H18Z M18 12.2H27V14.6H18Z', S.steelDark)
        line('M3 8H18M19 6.3H26.4', S.steel, 0.8)
        star({ shape, disc }, 14, 8.6, 7.6)
        line('M4.6 7V13', S.gold, 1.4)
    }),
    design(8, 21, 18, ({ shape, line }) => {
        line('M2 10.4H18', S.ink, 4.2)
        line('M2.4 10.4H18', S.lacquer, 2.6)
        line('M5 9.2V11.6M12 9.2V11.6', S.gold, 1.4)
        shape('M17 5L24.6 4.4V16L17 15.4Z', '#b8fff4', '#11635f')
        line('M19.4 5V15.4M22 4.8V15.8M17 10.2H24.6', '#2a8a86', 0.7)
        shape('M15.8 4.2H18V16.2H15.8Z M23.8 3.6H25.8V16.8H23.8Z', S.gold)
        shape('M25.6 7Q29.4 7.4 29 10Q29.4 12.8 25.6 13.4Q27 10 25.6 7Z', S.foxfire, '#11635f', 0.8)
        line('M20.6 12.6Q18.8 9.6 21 7Q21.4 9 22.4 9.8Q23 12 20.6 12.6Z', S.foxfire, 1.2)
        line('M16.6 16.2V19', S.lacquer, 1.4)
    }),
    design(11, 25, 26, ({ shape, line, disc }) => {
        shape('M8 13H13L12 18.6H8Z M22 14H26V17.6H22Z', S.wood)
        shape('M3 6H23V14H3Z', '#5b3a86')
        line('M4 7H22', '#b18be0', 0.9)
        for (const x of [6, 10, 14, 18]) line(`M${x} 9Q${x + 2} 13.4 ${x + 4} 9`, S.gold, 0.9)
        shape('M2 5.4H5V14.6H2Z', S.gold)
        shape('M20.6 11.6L28 11.4L35 13L34 16L25 16.8L20.6 14.6Z', S.gold)
        shape('M19.6 11.4Q18.4 4 24 3L30 3.6Q31.4 5.4 36 5.4L36.4 8L29 9.4L24 11.6Z', S.gold)
        shape('M24.4 3.6Q19.6 -0.4 14.8 2Q19 3 21 6Z', S.goldHi)
        line('M28 9.8L28.6 11.2M31.6 9.2L32 10.8M31 12.4L31.4 11', S.paper, 1.2)
        disc(26.6, 6.4, 1.3, '#ffffff')
        line('M26.8 6.2V6.8', S.lacquerDark, 1.2)
        disc(34, 10.6, 1.7, '#e4c0ff', '#7a44c2')
        line('M21 5.6Q19 8.6 20.4 12', S.lacquer, 1.4)
    }),
]

export const sakuraWeapon = armory(S.ink, arsenal)

export function star(
    { shape, disc }: Pick<Pen, 'shape' | 'disc'>,
    x: number,
    y: number,
    r: number,
) {
    const k = r * 0.24
    const blade = (dx: number, dy: number) =>
        `L${x + dx * r} ${y + dy * r} L${x + (dx - dy) * k * 1.3} ${y + (dy + dx) * k * 1.3}`
    shape(
        `M${x + k * 1.3} ${y - k * 1.3} ${blade(1, 0)} ${blade(0, 1)} ${blade(-1, 0)} ${blade(0, -1)}Z`,
        S.steel,
    )
    shape(
        `M${x} ${y} L${x + r} ${y} L${x + k} ${y + k}Z M${x} ${y} L${x - r} ${y} L${x - k} ${y - k}Z M${x} ${y} L${x} ${y - r} L${x + k} ${y - k}Z M${x} ${y} L${x} ${y + r} L${x - k} ${y + k}Z`,
        S.steelHi,
        S.steelHi,
        0,
    )
    disc(x, y, r * 0.2, S.ink, S.steelDark)
}
