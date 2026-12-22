import type { ItemId } from '../types'
import { collection, type Pen } from '../illustration'
import { ink, steel, rim, wood, brass } from './draw'

export const noirItem = collection<ItemId>(ink, {
    health5: [
        11,
        10,
        (p) => {
            p.shape('M1 3Q1 1 3 1H8Q10 1 10 3V9H1Z', '#78eb76')
            p.line('M1 3H10', ink)
            cross(p, 5.5, 6, 1.4)
        },
    ],
    health25: [
        15,
        14,
        (p) => {
            p.disc(11, 7, 3, '#ffce54')
            p.disc(11, 7, 1, ink)
            p.shape('M1 3H11L10 12H3Z', '#ffce54')
            p.line('M2 3H10', wood, 2)
            p.line('M2 2H10', rim)
            cross(p, 6, 8, 2)
        },
    ],
    health50: [
        17,
        16,
        (p) => {
            p.line('M6 4V1H11V4', ink, 2)
            p.shape('M1 4H16V15H1Z', '#ff893d')
            p.line('M2 5H15', rim)
            p.line('M3 7V14M14 7V14', wood, 1.5)
            cross(p, 8.5, 10, 2.7)
        },
    ],
    health100: [
        19,
        21,
        (p) => {
            p.shape('M6 1H13V6H6Z', brass)
            p.shape('M2 8Q2 4 9 4T17 8V17Q17 20 9 20T2 17Z', '#48bdff')
            p.line('M4 16V8Q4 6 9 6', rim, 1.4)
            p.line('M2 17Q9 20 17 17', steel)
            cross(p, 10, 12, 3.3)
        },
    ],
    armor50: [16, 17, (p) => vest(p, false)],
    armor100: [19, 20, (p) => vest(p, true)],
    boost: [
        20,
        22,
        (p) => {
            p.disc(10, 3, 2, ink, brass)
            p.disc(10, 13, 8.5, brass)
            p.disc(10, 13, 6.7, '#ad69ed')
            p.line('M10 8V13L14 11', ink, 1.6)
            p.line('M5 10Q6 7 9 7M10 17V18M5 13H6', rim)
        },
    ],
})

function cross(p: Pen, x: number, y: number, r: number) {
    p.line(`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`, ink, r * 0.65)
}
function vest(p: Pen, heavy: boolean) {
    const trim = heavy ? '#ff5362' : '#ffd34d'
    p.shape('M3 2L6 1L8 6L10 1L13 2Q12 7 15 8V15L10 16L8 14L6 16L1 15V8Q4 7 3 2Z', wood)
    p.line('M5 2L8 8L11 2M8 8V14M2 10H6M10 10H14', trim, 1.7)
    if (heavy) {
        p.shape('M1 7L9 8V18L2 17Z M10 8L18 7L17 17L10 18Z', steel)
        p.line('M2 8L8 9M11 9L17 8', rim)
        p.line('M3 12L8 14M11 14L16 12', trim, 2.5)
    }
}
