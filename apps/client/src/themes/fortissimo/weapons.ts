import { armory, design, type Pen } from '../illustration'
import { F } from './palette'

export const arsenal = [
    design(
        7,
        11,
        null,
        ({ shape, line, disc }) => {
            shape('M5 9.2L34 9.6V10.4L5 11Z', F.ivory, F.ink, 0.9)
            shape('M0.8 10Q1 7.4 4 7.6Q7.4 8 9.4 9.2V10.8Q7.4 12 4 12.4Q1 12.6 0.8 10Z', F.varnish)
            line('M2.6 9Q4.6 8.4 7 9.4', F.varnishHi, 1)
            disc(9.6, 10, 1, F.brass)
        },
        { reach: 17 },
    ),
    design(9, 20, 22, ({ shape, line, disc }) => {
        line('M1 14.6L0.6 17', F.silver, 1)
        shape(
            'M1.4 10Q0.8 3.4 6 3.2Q9 3.2 10 5.4Q12 3.6 14.6 4.4Q18.4 5.6 18.4 10Q18.4 14.4 14.6 15.6Q12 16.4 10 14.6Q9 16.8 6 16.8Q0.8 16.6 1.4 10Z',
            '#87382a',
        )
        line('M3 9Q3 5 6 4.8M11.4 6Q13.6 5 15.6 6.6', '#c4664a', 1.2)
        line('M7.4 6.6Q9 7.2 8 8.2M7.4 13.4Q9 12.8 8 11.8', F.ink, 0.9)
        shape('M12 8.6H27V11.4H12Z', F.ebony)
        line('M4 9.4H26M4 10.6H26', F.silver, 0.5)
        shape('M26 8Q30 6 30 9Q30 13 27 12.4L26 12Z', '#4e1f1a')
        line('M27 7.4V5.4M27 12.6V14.6', F.ebony, 1.4)
        line('M5 1.8L27 2.8', F.ink, 2.4)
        line('M5 1.8L27 2.8', '#d9b27a', 1.2)
        disc(5, 2.2, 1.1, F.ebony)
    }),
    design(9, 21, 21, ({ shape, line }) => {
        shape('M1 8.4H3V11.6H1Z', F.silver, F.ink, 0.7)
        tube(line, 'M8 11Q5 11.6 5.6 14.6Q6 17 9 17H18Q21.4 17 20.8 13.6L20 11', 3.4)
        shape('M2.6 9L20 8.6Q26 8 30 2.6V17.4Q26 12 20 11.4L2.6 11Z', F.brass)
        shape('M30 2.6Q31.8 10 30 17.4Q28.4 10 30 2.6Z', F.brassDark, F.ink, 0.7)
        line('M4 9.6H20Q25 9 28 5.8', F.brassHi, 1)
        for (const x of [10.4, 13.2, 16]) {
            shape(`M${x - 1.1} 6.4H${x + 1.1}V15.6H${x - 1.1}Z`, F.silver, F.ink, 0.7)
            line(`M${x} 6.4V3.6M${x - 1} 3.6H${x + 1}`, F.ink, 1.3)
        }
    }),
    design(10, 19, 21, ({ shape, line, disc }) => {
        shape('M9 14H13L12 19H8Z', F.walnutDark)
        shape('M3 1.8L25 5.8V14.2L3 18.2Z', F.walnut)
        line('M5 3.6L24 7', F.walnutHi, 1.1)
        shape('M7 5L22 7.4V12.6L7 15Z', F.ivory, F.ink, 0.7)
        line('M9.4 6V8M12 6.4V8M14.6 6.8V8M17.2 7.2V8.2M19.8 7.6V8.6', F.ink, 0.7)
        shape('M1 1H4V19H1Z', F.brass)
        line('M7.6 10L29 10', F.ink, 2)
        line('M7.6 10L29 10', F.silver, 1)
        shape('M15.6 7.8H19.6L18.8 12.2H16.4Z', F.brass, F.ink, 0.8)
        disc(8, 10, 1.3, F.velvetHi)
    }),
    design(
        11,
        24,
        24,
        ({ shape, line, disc }) => {
            tube(line, 'M8 6Q1.6 6.4 1.8 11Q2 16.6 9 16.8H19Q25 16.6 25 11.6', 5)
            tube(line, 'M12 11Q7 11 7.4 13.6M12 14H20', 2.6)
            shape('M6 4Q16 3.4 21 4Q28.6 3.4 34 -2.6V22.6Q28.6 16 22 13.6Q14 11.6 6 11Z', F.brass)
            shape('M34 -2.6Q37 10 34 22.6Q31.4 10 34 -2.6Z', F.brassDark, F.ink, 0.8)
            line('M7.6 5.8Q18 5 22 5.8Q28 5 32 0.8', F.brassHi, 1.4)
            line('M9 9.8Q18 9.8 23 11.8Q28 14 31 18', F.brassDark, 1)
            for (const x of [11.4, 15.2, 19]) {
                line(`M${x} 4V1.4`, F.ink, 2)
                disc(x, 1.2, 1.3, F.ivory)
            }
            line('M3.6 6.6L1.4 4.4', F.ink, 2.6)
            line('M3.6 6.6L1.4 4.4', F.silver, 1.3)
        },
        { tall: 4 },
    ),
    design(13, 28, 26, ({ shape, line, disc }) => {
        shape(
            'M1.2 11Q1 5.4 5.6 5.6Q8.4 5.8 9.4 7.6Q11.4 6 14 6.8Q18 8 18 11.6Q18 15 14 16.2Q11.4 17 9.4 15.2Q8.4 17 5.6 17Q1 17 1.2 11Z',
            '#dd8a34',
        )
        line('M2.8 10Q3 7.2 5.6 7.2M11 8.2Q13 7.6 15.2 9.2', '#ffcf7c', 1.2)
        line('M7 9Q8.4 9.6 7.6 10.4M7 14Q8.4 13.4 7.6 12.6', F.ink, 0.8)
        shape('M1.4 11.6Q3.6 14 2.6 16.4Q0.8 15 1.4 11.6Z', F.ebony, F.ink, 0.6)
        shape('M11 10.8H29V13H11Z', F.ebony)
        shape('M28 10.4Q32.6 8.6 32.8 11.6Q32.8 14.6 29.8 14L28 13.4Z', '#9a5520')
        line('M29.4 14V16M31 9.8V8.4', F.ebony, 1.3)
        line('M4 11.4H28', F.silver, 0.5)
        line('M6 8L41 9.4', F.ink, 2.6)
        line('M6 8L41 9.4', '#e3bd84', 1.3)
        line('M8 9.6L40 10.4', F.ivory, 0.6)
        shape('M5 7H9V10H5Z', F.ebony)
        disc(7, 8.4, 0.7, F.glow, F.glow)
    }),
    design(6, 21, null, ({ shape, line, disc }) => {
        shape(
            'M7 3L9 1.4L11 3L13 1.4L15 3L17 1.4L19 3V17L17 18.6L15 17L13 18.6L11 17L9 18.6L7 17Z',
            F.ivory,
        )
        line('M9 1.8V18.2M11 3.2V16.8M13 1.8V18.2M15 3.2V16.8M17 1.8V18.2', F.velvetHi, 0.9)
        shape('M0.8 3.4Q0.8 2 2.4 2H8V18H2.4Q0.8 18 0.8 16.6Z', F.velvet)
        for (const y of [5, 8, 11, 14]) disc(4.4, y, 0.9, F.brassHi, F.brassDark)
        shape('M18.4 2H25Q27 2 27 4V16Q27 18 25 18H18.4Z', F.velvet)
        for (const y of [3.4, 6, 8.6, 11.2, 13.8])
            shape(`M21.6 ${y}H26.4V${y + 2.2}H21.6Z`, F.ivory, F.ink, 0.5)
        for (const y of [5, 7.6, 12.8]) shape(`M21.6 ${y}H24V${y + 1.1}H21.6Z`, F.ink, F.ink, 0.4)
        line('M2 3.6H7M19.4 3.4V16.6', F.brass, 1)
    }),
    design(8, 21, 18, ({ shape, line, disc }) => {
        shape('M5 14H10L9 19H5.6Z', F.walnutDark)
        shape('M2.6 6H21V15H2.6Z', F.walnut)
        line('M4 7.6H19.6', F.walnutHi, 1)
        shape('M6 9H15V13H6Z', F.brass, F.ink, 0.7)
        disc(8.4, 11, 1.1, F.glow)
        disc(12.4, 11, 1.1, F.velvetHi)
        tube(line, 'M4.4 6Q4 1.2 8.4 1.2Q12.4 1.4 12 4.4', 2.4)
        tube(line, 'M20 10H28', 2.8)
        disc(28, 10, 1.5, F.glow, '#e9fffa')
    }),
    design(11, 25, 26, ({ shape, line, disc }) => {
        shape('M4 13H23L20 16H7Z', F.walnut)
        shape('M6 3.4Q20 4.6 33 5.2V14.8Q20 15.4 6 16.4Q2.4 10 6 3.4Z', F.iron)
        line('M7 5.4Q20 6.4 31 6.8', '#a493a4', 1.3)
        shape('M33 4H36V16H33Z', F.brass)
        for (const x of [9.4, 17.6, 25.6])
            shape(`M${x} 3.6H${x + 2.4}V16H${x}Z`, F.brass, F.ink, 0.8)
        disc(2.8, 10, 2, F.brass)
        line('M7 4Q5 0.4 8.4 0.6', F.ivory, 1.2)
        disc(8.8, 0.9, 1, '#ffb04a', '#ff7a2a')
        disc(14.6, 15, 4.6, F.walnutHi)
        disc(14.6, 15, 1.4, F.brass)
        line('M14.6 11V19M10.6 15H18.6M11.8 12.2L17.4 17.8M17.4 12.2L11.8 17.8', F.walnutDark, 0.8)
    }),
]

export const fortissimoWeapon = armory(F.ink, arsenal)

function tube(line: Pen['line'], path: string, width: number) {
    line(path, F.ink, width)
    line(path, F.brass, width - 1.5)
    line(path, F.brassHi, (width - 1.5) * 0.28)
}
