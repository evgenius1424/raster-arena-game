import { armory, design } from '../illustration'
import { X } from './palette'

export const arsenal = [
    design(5, 11, null, ({ line }) => {
        const cane = 'M2 10.6H12Q15.6 10.6 15.6 7.4Q15.4 4.4 12.4 5'
        line(cane, X.ink, 4.4)
        line(cane, X.snow, 2.8)
        line('M3 9.4L4.6 12M7 9.4L8.6 12M11 9.4L12.8 12M14 8.4L16.6 8.6M13 4L14 6.2', X.red, 1.5)
    }),
    design(10, 20, 22, ({ shape, line, disc }) => {
        shape('M1 9L9 8L11 13L8 17H5L6 13L1 14Z M20 11H24V16H20Z', X.wood)
        shape('M7 6.4H22V12.4H7Z', X.red)
        shape('M22 7.6H30V12H22Z', X.iron)
        shape('M11 2.4H18V6.4H11Z', X.ink)
        line('M11 5.4H18', X.gold, 1.2)
        line('M7.6 7.2H21.4', '#ffb3b0', 0.8)
        line('M22.6 8.4H29.4', X.rim, 0.8)
        disc(12, 9.6, 1, X.goldHi, X.gold)
        disc(16.6, 9.6, 1, X.goldHi, X.gold)
        line('M19.6 7.4V11.6', X.gold, 1.2)
    }),
    design(9, 21, 21, ({ shape, line }) => {
        shape('M2 16L6 10H12L9 16.6L6 18Z', X.wood)
        shape('M8 6H26V14H8Z', '#d9508a')
        shape('M26 6L30 4V16L26 14Z', '#ffa6cb')
        shape('M8 6L4 4.6V13L8 14Z', '#ffa6cb')
        line('M9 7H25.4', '#ffd6e8', 1)
        line('M12 6.4V13.6M22.4 6.4V13.6', X.gold, 1.8)
        line('M15 10H19.4M17.2 7.9V12.1M15.7 8.5L18.7 11.5M18.7 8.5L15.7 11.5', X.snow, 0.9)
    }),
    design(10, 19, 21, ({ shape, line }) => {
        shape('M2 9H10V14L8 18H4L5.6 14H2Z', X.wood)
        shape('M8 4.6H27V15H8Z', X.green)
        shape('M26 3.6H29.4V16H26Z', X.greenDark)
        line('M9 5.6H25', '#8fe0b4', 1)
        line('M17 5V14.6M8.6 10H25.6', X.gold, 1.9)
        shape(
            'M17 4.6Q11.6 4.4 12.6 1.2Q16.4 .8 17 4.6Q17.6 .8 21.4 1.2Q22.4 4.4 17 4.6Z',
            X.goldHi,
        )
    }),
    design(11, 24, 24, ({ shape, line, disc }) => {
        shape('M8 11H13L12 18H8Z M22 12H26V16H22Z', X.wood)
        shape('M2 5H31V13.6H2Z', '#2f59b5')
        shape('M31 4L35.6 5.4V14.4L31 14.8Z', X.gold)
        shape('M2 4L0.8 6V13L2 14.8L5 14V4.6Z', X.gold)
        line('M6 6H30', '#a9c8ff', 1)
        line('M9 6L13 13M16 6L20 13M23 6L27 13', X.snow, 1.8)
        disc(13.4, 3.4, 1.3, X.goldHi)
    }),
    design(13, 28, 26, ({ shape, line }) => {
        shape('M1 9L9 8L14 9.4V13L11 17H8L9 13L1 15.4Z', X.wood)
        shape('M11 7H26V13H11Z', X.iron)
        shape('M24 6.6L41 10L24 13.6L26 10Z', X.ice, '#1c4c86')
        shape('M26 6.8L29 2.8L31 8Z M31 7.8L34 5L35 8.8Z', X.iceHi, '#1c4c86', 0.8)
        line('M27 9.4L38 10', '#ffffff', 1)
        line('M12 8H24.6', X.rim, 0.8)
        shape('M14 3.4H22V6H14Z', X.ink)
        line('M15 7V6M21 7V6M20 4.6H21.6', X.ice, 1)
    }),
    design(6, 21, null, ({ shape, line, disc }) => {
        shape('M3 10H9L8 17H3.6Z', X.wood)
        shape('M2 6.4H16V13.4H2Z', '#4b79b8')
        shape('M16 5L26.4 3.4V16.6L16 15Z', '#79a9de')
        line('M3 7.4H15.4M17 6L25.6 4.6', X.rim, 0.9)
        disc(7.6, 5, 3.4, X.snow)
        disc(12.4, 5.4, 2.6, X.snow)
        line('M6 6.2Q7.6 7.4 9.4 6.4', X.snowShade, 1)
        line('M26.4 5V15', X.snow, 1.6)
    }),
    design(8, 21, 18, ({ line, shape, disc }) => {
        shape('M3 8H13V13H3Z', X.redDark)
        line('M12 10.4H28', X.ink, 3.6)
        line('M12 10.4H28', X.wood, 1.8)
        line('M13 7.4L16 13.4M17 7.4L20 13.4M21 7.4L24 13.4', X.ink, 3.4)
        line('M13 7.4L16 13.4M17 7.4L20 13.4M21 7.4L24 13.4', X.gold, 2)
        line('M13.2 7.6L14.4 10M17.2 7.6L18.4 10M21.2 7.6L22.4 10', X.goldHi, 1.2)
        disc(27, 10, 2.2, X.goldHi, X.gold)
        line('M4 9H12', '#e2828d', 0.8)
    }),
    design(11, 25, 26, ({ shape, line, disc }) => {
        shape('M8 12H13L12 18.4H8Z M24 13H28V17H24Z', X.wood)
        shape('M3 5.6H24V14.4H3Z', '#7a3d93')
        shape('M24 5L33 3.4L36 6V14L33 16.6L24 15Z', X.gold)
        line('M4 6.6H23M25 6L32.6 4.6', X.rim, 0.9)
        shape(
            'M14 2.4L15.9 6.7L20.6 7.1L17 10.2L18.1 14.8L14 12.3L9.9 14.8L11 10.2L7.4 7.1L12.1 6.7Z',
            X.goldHi,
            X.ink,
            0.9,
        )
        line('M34.6 7V13', '#fffbe0', 2)
        disc(4.8, 10, 1.3, X.gold)
    }),
]

export const christmasWeapon = armory(X.ink, arsenal)
