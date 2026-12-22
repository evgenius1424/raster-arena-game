import { hGradient, radial, shade } from '../canvas'
import type { LookDraw, LookPen, PartDraw } from '../looks'
import { X } from './palette'

export interface LimbColors {
    sleeve: string
    cuff: string
    hand: string
    leg: string
    boot: string
    bootTrim: string
}

interface ChristmasLook extends LookDraw {
    colors(skin: string): LimbColors
}

const COAL = '#232a42'
const BELT = '#20263d'

const santa: ChristmasLook = {
    girth: 1.12,
    colors: (skin) => ({
        sleeve: skin,
        cuff: X.snow,
        hand: COAL,
        leg: shade(skin, -0.38),
        boot: COAL,
        bootTrim: X.snow,
    }),
    head: {
        size: [22, 28],
        pivot: { x: 10, y: 19 },
        draw({ skin, shape, line, disc }) {
            shape('M-4.6 -9 L4.8 -9 L5 -3 L-4.4 -2Z', X.skin)
            shape(
                'M-5.4 -5 Q-3 -5.4 -1.4 -3.6 Q2 -4.6 6.4 -3.6 Q8.6 1.4 5.4 5 Q2.6 7.8 -1 5.8 Q-6.4 3 -5.4 -5Z',
                X.snow,
            )
            line('M-3.4 -1 Q-3 2.6 -0.4 4.4 M1.6 0.6 Q1.8 3.4 3.4 4.8', X.snowShade)
            shape('M0.6 -3.4 Q3.4 -5.2 7.6 -2.8 Q5 -0.6 0.6 -1.8Z', X.snow, 0.6)
            disc(6, -4.8, 1.5, '#e5857a', 0.6)
            line('M2.6 -6.9 L2.6 -5.9', X.ink, 1.3)
            shape('M-5.4 -9 Q-6.6 -17 -0.4 -17.4 Q5.4 -16.8 5.6 -9Z', skin)
            shape(
                'M-6.8 -10.8 Q0 -12.4 6.8 -10.6 Q8.2 -8.8 6.8 -7.2 Q0 -8.8 -6.8 -7.2 Q-8.2 -9 -6.8 -10.8Z',
                X.snow,
            )
            line('M-3 -13 Q-2.4 -15.6 0 -16', shade(skin, 0.55))
        },
    },
    hair: hatTail(-2.6, -15.6, 9),
    hairTip: pompom(8.4, X.snow),
    torso: {
        size: [26, 27],
        pivot: { x: 12.6, y: 19.6 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-6 -14 Q0 -17.4 5.6 -13.6 Q11 -8 9.6 0.4 L9 4 L-8 4 L-8.4 -4 Q-8.6 -11 -6 -14Z',
                cloth(ctx, skin, -8, 9.6),
            )
            shape('M-9 1.8 L10 1.8 L10 5.8 L-9 5.8Z', X.snow)
            shape('M3.6 -13.8 L6.6 -12 L7.6 2 L4 2Z', X.snow, 0.6)
            shape('M-8.6 -3.4 L10 -3.4 L10 -0.2 L-8.6 -0.2Z', BELT, 0.6)
            shape('M4 -4.2 L8.4 -4.2 L8.4 0.6 L4 0.6Z', X.gold, 0.6)
            line('M-6 -5 Q-6.4 -11 -4 -13', shade(skin, 0.5))
        },
    },
    gear: {
        size: [21, 27],
        pivot: { x: 15, y: 4 },
        at: { x: -4, y: -12 },
        draw({ ctx, shape, line }) {
            shape(
                'M-1 -2 L3 -2 Q5 3 4.6 9 Q4 19 -4 19.6 Q-12.6 19 -12.6 11 Q-11.6 4 -1 -2Z',
                hGradient(ctx, -12, 5, [
                    [0, X.woodHi],
                    [0.55, X.wood],
                    [1, '#4f2f2b'],
                ]),
            )
            line('M-3 2 Q-9 6 -10 12 M-0.6 3 Q-3 9 -2.4 16', '#5d3626')
            line('M-3 1 L3.4 1', X.gold, 1.4)
        },
    },
}

const elf: ChristmasLook = {
    girth: 0.88,
    colors: (skin) => ({
        sleeve: skin,
        cuff: X.gold,
        hand: X.skin,
        leg: shade(skin, -0.45),
        boot: shade(skin, -0.2),
        bootTrim: X.gold,
    }),
    head: {
        size: [23, 24],
        pivot: { x: 13, y: 20 },
        draw({ skin, shape, line }) {
            shape('M-5 -8.6 L4.6 -9 L5 -5 L6.8 -3.6 L4.8 -2.6 L4 0.6 L-1.4 1.4 L-4.6 -2Z', X.skin)
            shape('M-2 -5 L-11 -8.6 Q-8.6 -2.4 -2.4 -2Z', X.skin)
            line('M-3 -4.4 L-8 -6.4', '#c98768')
            line('M2.8 -6.6 L2.8 -5.4', X.ink, 1.3)
            line('M2 -1.6 Q3.4 -0.8 4.4 -1.8', '#a24a45', 0.9)
            shape('M-5.4 -8 Q-6 -15 -1.6 -18.6 Q4.6 -15.4 5.8 -8.6Z', skin)
            shape(
                'M-6.4 -9.6 L-4 -7.6 L-2 -9.4 L0.4 -7.4 L2.6 -9.4 L4.8 -7.4 L6.8 -9.6 L6.2 -11.6 L-6 -11.6Z',
                X.gold,
                0.7,
            )
            line('M-2.8 -13 Q-2.4 -15.6 -1 -17', shade(skin, 0.55))
        },
    },
    hair: hatTail(-2, -16.6, 8),
    hairTip: pompom(7.6, X.gold),
    torso: {
        size: [22, 26],
        pivot: { x: 11, y: 18.6 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-4.6 -13 Q0 -15.8 4.4 -13 L3.6 -4 L7.4 3 L4.4 1.8 L3 5.4 L0 2.6 L-3 5.4 L-4.6 1.8 L-7.6 3 L-3.8 -4Z',
                cloth(ctx, skin, -6, 6),
            )
            shape(
                'M-6 -13.6 L-4 -9.8 L-1.8 -12 L0.4 -9.2 L2.6 -12 L4.6 -9.8 L6 -13.4 Q0 -16.6 -6 -13.6Z',
                X.gold,
                0.7,
            )
            shape('M-4.2 -4.8 L4 -4.8 L4 -2.4 L-4.2 -2.4Z', BELT, 0.5)
            disc(1.6, -3.6, 1.4, X.goldHi, 0.5)
            line('M-3.2 -6 L-3.6 -9', shade(skin, 0.5))
        },
    },
}

const snowman: ChristmasLook = {
    girth: 1.2,
    colors: (skin) => ({
        sleeve: '#f1f7fd',
        cuff: skin,
        hand: skin,
        leg: '#dbe8f5',
        boot: COAL,
        bootTrim: skin,
    }),
    head: {
        size: [30, 34],
        pivot: { x: 12, y: 28 },
        draw({ ctx, skin, shape, line, disc }) {
            disc(0, -5.6, 7.4, snowball(ctx, 0, -5.6, 7.4), 1)
            shape('M5 -5.4 L15.6 -3.2 L5 -2.4Z', '#ff8a2e', 0.8)
            line('M7.4 -4.6 L8 -3.2 M10 -4 L10.4 -3', '#c85a18', 0.7)
            disc(3.6, -8, 1.2, X.ink, 0)
            disc(1.4, -1.2, 0.65, X.ink, 0)
            disc(3.4, -0.6, 0.65, X.ink, 0)
            disc(5.4, -0.9, 0.65, X.ink, 0)
            shape('M-6 -11.4 L-6.4 -24 Q0 -26 6.4 -24 L6 -11.4Z', COAL)
            shape('M-6.2 -15.6 L6.2 -15.6 L6 -12 L-6 -12Z', skin, 0.6)
            shape('M-10.6 -12.6 Q0 -10.6 10.6 -12.6 L10 -10.2 Q0 -8.4 -10 -10.2Z', COAL)
            line('M-4.4 -17 L-4.6 -22.6 M-9 -11.6 Q-5 -10.8 0 -10.8', '#7d8fb4')
        },
    },
    torso: {
        size: [32, 32],
        pivot: { x: 15, y: 23 },
        draw({ ctx, skin, shape, line, disc }) {
            disc(0, -2.6, 9.4, snowball(ctx, 0, -2.6, 9.4), 1)
            disc(0.4, -11, 7.4, snowball(ctx, 0.4, -11, 7.4), 1)
            shape('M-6 -5.6 Q0 -2.6 7 -5.6 L6.4 -8 L-5.4 -8Z', '#e8f2fb', 0)
            for (const y of [-7.6, -3, 1.6]) disc(6, y, 1.2, COAL, 0.4)
            shape(
                'M-8 -16.6 Q0 -13.4 8.4 -16.4 L8.8 -12.6 Q0 -9.4 -8.4 -12.8Z',
                hGradient(ctx, -8, 8, [
                    [0, shade(skin, -0.35)],
                    [0.6, skin],
                    [1, shade(skin, 0.12)],
                ]),
            )
            line('M-5 -14.6 L-4.6 -12 M-1 -13.8 L-0.8 -11 M3.4 -14 L3.6 -11.4', shade(skin, 0.55))
        },
    },
    gear: {
        size: [16, 26],
        pivot: { x: 10, y: 4 },
        at: { x: -5, y: -12 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-2.6 -2 L3 -2 L2 9 L-0.4 18 L-7.6 16 L-5 8Z',
                hGradient(ctx, -7, 3, [
                    [0, shade(skin, 0.1)],
                    [1, shade(skin, -0.35)],
                ]),
            )
            line('M-4.4 9 L1.4 10 M-5.8 12.6 L0.4 14', shade(skin, 0.6), 1.3)
            line('M-6.8 16.4 L-7.4 19.4 M-4.4 17 L-4.8 20 M-2 17.6 L-2.2 20.6', skin, 1.2)
        },
    },
}

const reindeer: ChristmasLook = {
    girth: 0.98,
    colors: (skin) => ({
        sleeve: X.fur,
        cuff: skin,
        hand: '#4b2f27',
        leg: X.fur,
        boot: '#3c2723',
        bootTrim: '#e7cfae',
    }),
    head: {
        size: [38, 34],
        pivot: { x: 18, y: 30 },
        draw({ ctx, shape, line, disc }) {
            const antlers =
                'M-1 -10 Q-4 -16 -9.4 -17 M-4 -14.4 Q-4.4 -19 -8 -22.6 M-6.6 -16.4 L-13 -14.6 M3 -10.4 Q3.6 -17 8.4 -20.4 M4.2 -15 L10.6 -14.6 M4.6 -16.6 Q3 -20 3.6 -24'
            line(antlers, X.ink, 3.8)
            line(antlers, '#e2bd86', 2)
            shape('M-4 -8 L-11.6 -10 Q-10.6 -4.6 -4 -4.6Z', X.furHi)
            shape(
                'M-5.6 -9 Q0 -13.4 5 -9.6 L6.6 -6.4 L12.4 -4.4 Q14.4 -0.6 10.6 1 L3 1.2 L-1.4 2.4 L-5 0Z',
                hGradient(ctx, -5, 12, [
                    [0, '#6d4229'],
                    [0.5, X.fur],
                    [1, X.furHi],
                ]),
            )
            shape('M6.6 -1.8 Q12 -3 13 -1.6 Q12.8 1 10 1 L4.6 1.1Z', '#e7cfae', 0)
            line('M7 -0.6 Q9.6 0.4 11.6 -0.8', X.ink, 0.8)
            line('M3.6 -7.6 L3.6 -6.2', X.ink, 1.5)
            ctx.fillStyle = radial(ctx, 13, -4, 5, [
                [0, 'rgba(255,60,60,0.75)'],
                [1, 'rgba(255,60,60,0)'],
            ])
            ctx.fillRect(8, -9, 10, 10)
            disc(13, -4, 2.3, '#ff3b3f', 0.7)
            line('M12.2 -4.8 L12.8 -5.2', '#ffffff', 0.9)
        },
    },
    torso: {
        size: [24, 27],
        pivot: { x: 13, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-4.8 -12 Q0 -15.6 4.6 -12.6 L5.6 -3 L5 3.6 L-5 3.6 L-5.8 -3Z', X.fur)
            shape('M-5.6 0.6 L-10.6 -3.4 Q-10.8 2.4 -5.4 3.6Z', '#f2e2c8', 0.8)
            shape('M-5 -12.6 Q0 -15.8 4.8 -13 L6 -2.6 L-6 -2.6Z', cloth(ctx, skin, -6, 6))
            line('M-5.4 -5.6 L5.6 -5.6 M-5.2 -8.4 L5.2 -8.4', shade(skin, 0.6), 1)
            shape('M-5.8 -15 Q0 -12 6 -15 L6 -11.4 Q0 -8.8 -5.8 -11.6Z', COAL, 0.8)
            disc(3, -10, 2.2, X.gold, 0.7)
            line('M3 -9.6 L3 -8.4', X.ink, 0.9)
        },
    },
    gear: {
        size: [20, 26],
        pivot: { x: 14, y: 4 },
        at: { x: -3, y: -13 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-2 -1.6 L4 -1.4 L3 14 L-0.6 17.4 L-3.6 14.8 L-7 17.6 L-11 13 Q-6 6 -2 -1.6Z',
                hGradient(ctx, -11, 4, [
                    [0, skin],
                    [0.5, shade(skin, -0.45)],
                    [1, shade(skin, -0.2)],
                ]),
            )
            line('M-9.6 12 L-6.8 14.6 L-3.6 11.8 L-0.6 14.4 L2.2 11.4', X.goldHi, 1.2)
        },
    },
}

export const CHRISTMAS_LOOKS = [santa, elf, snowman, reindeer]
export const SNOWMAN = CHRISTMAS_LOOKS.indexOf(snowman)

function hatTail(x: number, y: number, length: number): PartDraw {
    return {
        size: [16, length + 8],
        pivot: { x: 8, y: 4 },
        at: { x, y },
        draw({ skin, shape, line }) {
            shape(
                `M-3 -1.6 Q0 -3.4 3 -1 Q2.6 ${length * 0.6} -0.4 ${length + 1.6} L-3 ${length} Q-1.6 ${length * 0.5} -3 -1.6Z`,
                shade(skin, -0.16),
            )
            line(`M-1.4 0 Q-0.4 ${length * 0.5} -1.8 ${length - 1}`, shade(skin, 0.4))
        },
    }
}

function pompom(y: number, color: string): PartDraw {
    return {
        size: [9, 9],
        pivot: { x: 4.5, y: 4 },
        at: { x: -1.6, y },
        draw({ disc, line }) {
            disc(0, 0.6, 2.9, color)
            line('M-1.4 1.6 Q0 2.8 1.6 1.4', shade(color, -0.28))
        },
    }
}

function cloth(ctx: LookPen['ctx'], skin: string, x0: number, x1: number) {
    return hGradient(ctx, x0, x1, [
        [0, shade(skin, -0.5)],
        [0.5, skin],
        [1, shade(skin, 0.1)],
    ])
}

function snowball(ctx: LookPen['ctx'], x: number, y: number, r: number) {
    return radial(ctx, x + r * 0.35, y - r * 0.4, r * 1.7, [
        [0, '#ffffff'],
        [0.5, '#eef6fd'],
        [1, '#9dbfe0'],
    ])
}
