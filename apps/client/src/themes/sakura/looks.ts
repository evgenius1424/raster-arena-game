import { hGradient, shade } from '../canvas'
import type { LookDraw, LookPen, PartDraw } from '../looks'
import { S } from './palette'

export interface Dress {
    arm: 'plated' | 'wide' | 'bound'
    leg: 'plated' | 'hakama' | 'bound'
    sleeve: string
    trim: string
    hand: string
    cloth: string
}

interface SakuraLook extends LookDraw {
    dress(skin: string): Dress
}

const samurai: SakuraLook = {
    girth: 1.12,
    dress: (skin) => ({
        arm: 'plated',
        leg: 'plated',
        sleeve: '#3b3e60',
        trim: skin,
        hand: S.skin,
        cloth: shade(skin, -0.42),
    }),
    head: {
        size: [34, 34],
        pivot: { x: 14, y: 28 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-4 -9 L4.8 -9 L5 -5 L6.2 -3.6 L5 -2.4 L4.4 1 L-2 1.4 L-4 -2Z', S.skin)
            line('M2.6 -7.4 L4.8 -7', S.ink, 0.8)
            line('M3.4 -6 L3.4 -5', S.ink, 1.3)
            shape('M-0.4 -4 L6.8 -3.8 L7 -2.4 L5.2 1.6 L0 2 L-2.4 -2Z', S.lacquerDark)
            line('M1.8 -0.6 L5.6 -0.8', S.gold, 0.8)
            shape(
                'M-3.4 -10.4 L-7 -9.4 L-11.4 -2.6 L-10.4 2.4 L-2.4 1.4 L-1.4 -7Z',
                hGradient(ctx, -11, -1, [
                    [0, shade(skin, -0.4)],
                    [0.7, skin],
                    [1, shade(skin, 0.12)],
                ]),
            )
            line('M-8.4 -6.8 L-1.6 -5.2 M-10 -4.2 L-1.8 -2.8 M-10.9 -1 L-2.2 -0.6', S.ink, 0.7)
            line('M-10.2 1.6 L-2.6 0.7', S.gold, 0.9)
            shape(
                'M-6.8 -8.6 Q-7 -17.4 0.2 -18 Q7 -17.4 7.2 -8.8Z',
                hGradient(ctx, -7, 7, [
                    [0, '#23253f'],
                    [0.55, '#454a72'],
                    [1, '#6a7099'],
                ]),
            )
            line(
                'M-3.6 -9.6 Q-4 -15 -0.4 -17.4 M0.2 -9.8 V-17.6 M3.8 -9.6 Q4 -15 0.8 -17.4',
                S.gold,
                0.6,
            )
            shape('M-7.4 -10.4 Q1 -12 10.4 -9 L9.6 -7 Q1 -9.4 -7.4 -8Z', skin)
            shape(
                'M6 -10.6 Q1.6 -16.6 4.8 -23.4 Q6 -17.8 8.6 -14 Q12.8 -16.4 16.6 -21.4 Q16 -14.2 9.4 -9.6Z',
                S.gold,
            )
            line('M5 -20.4 Q5.4 -16.4 8 -12.8 Q12 -15 15 -18.6', S.goldHi, 0.8)
            disc(7.4, -11.4, 1.7, S.goldHi, 0.6)
            disc(0.2, -18.2, 1.2, S.gold, 0.5)
        },
    },
    torso: {
        size: [28, 30],
        pivot: { x: 14, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-7.6 -1 L-10.6 7.4 L-4.6 8.4 L-4 -1Z', shade(skin, -0.35))
            shape('M-4.4 -1 L-5 8.4 L1.4 8.8 L1.4 -1Z', shade(skin, -0.12))
            shape('M1.2 -1 L1.6 8.8 L9 7.4 L7.4 -1Z', skin)
            line('M-9 2.6 L8 2.6 M-9.8 5 L8.6 5', S.ink, 0.6)
            line('M-10 6.8 L-4.9 7.7 M-4.6 7.8 L1.2 8.1 M1.8 8.1 L8.6 6.8', S.gold, 0.9)
            shape(
                'M-6.4 -13.4 Q0 -16.6 5.4 -13.4 Q9.4 -7 8 0 L-7.6 0 Q-8.6 -7 -6.4 -13.4Z',
                hGradient(ctx, -8, 9, [
                    [0, '#1f2139'],
                    [0.55, '#3c4066'],
                    [1, '#5a608a'],
                ]),
            )
            line('M-7.4 -9.6 L7.6 -9.6 M-7.8 -6 L8.2 -6', skin, 1.7)
            line('M-7.4 -11.4 L7 -11.4', S.gold, 0.7)
            shape('M-8.4 -3 L8.6 -3 L8.6 0.4 L-8.4 0.4Z', S.paper, 0.7)
            shape('M4.6 -3.6 L7.8 -4.4 L8.4 1.6 L5.2 1Z', S.paperShade, 0.6)
            disc(3.6, -12.4, 1, S.gold, 0.4)
        },
    },
    gear: swords(-1),
}

const ninja: SakuraLook = {
    girth: 0.9,
    dress: (skin) => ({
        arm: 'bound',
        leg: 'bound',
        sleeve: shade(skin, -0.62),
        trim: skin,
        hand: S.cloth,
        cloth: shade(skin, -0.68),
    }),
    head: {
        size: [24, 24],
        pivot: { x: 13, y: 18 },
        draw({ skin, shape, line }) {
            const hood = shade(skin, -0.6)
            shape('M-6 -9 L-11 -11.8 L-9.6 -8 L-11.8 -5.6 L-5.6 -7Z', skin)
            shape('M-5 1.6 Q-7.6 -13.6 0.2 -14.8 Q6.4 -14.6 6.4 -8 L7 -4 L5.4 1.4Z', hood)
            shape('M-0.6 -8.6 L6.4 -8.4 L6.9 -5 L0.2 -4.8Z', S.skin, 0.6)
            line('M2.6 -7.6 L5 -7', S.hair, 1)
            line('M3.6 -6.4 L3.6 -5.6', S.ink, 1.3)
            shape('M-6.6 -10.8 L5.6 -11.6 L6.6 -8.6 L-6.4 -7.6Z', skin)
            line('M-4 -12.4 Q-2.4 -13.8 0.4 -13.8', shade(skin, -0.2), 0.8)
            shape('M-6.4 -1 Q0 1.4 6.6 -1.6 L7.4 2.4 Q0 6 -7 3Z', skin)
            line('M-5 1 Q0 3.2 5.8 0.8', shade(skin, -0.35))
        },
    },
    hair: scarf(13),
    hairTip: scarfEnd(12, 15),
    torso: {
        size: [20, 26],
        pivot: { x: 10, y: 18 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-4.8 -13.4 Q0 -15.6 4.6 -13.2 L4.4 -4 L5.8 4.6 L0.6 3.4 L-5.8 4.8 L-4.6 -4Z',
                cloth(ctx, shade(skin, -0.56), -6, 6),
            )
            line('M-3.6 -13 L3.6 -5.6 M3.4 -13 L0.6 -9.4', shade(skin, 0.1), 1.1)
            shape('M-4.9 -5.6 L4.8 -5.6 L5 -2 L-5 -2Z', skin)
            shape('M-4.8 -4 L-8 1.4 L-5.4 2.4 L-3 -2.4Z', shade(skin, -0.2), 0.6)
            line('M-4.4 -3.8 H4.4', shade(skin, -0.35))
        },
    },
    gear: {
        size: [24, 32],
        pivot: { x: 12, y: 12 },
        at: { x: -4.6, y: -8 },
        draw({ line, shape }) {
            line('M8 -9 L-9 16', S.ink, 4.6)
            line('M2.6 -1 L-9 16', S.lacquerDark, 2.8)
            line('M1.6 -0.6 L-8 13.4', S.lacquer, 0.8)
            line('M8 -9 L3.6 -2.4', S.paper, 2.4)
            line('M7.6 -7 L6 -7.4 M6.2 -5 L4.8 -5.2', S.cloth, 1)
            shape('M0.6 -3 L5.4 0.2 L4.6 1.4 L-0.2 -1.8Z', S.gold, 0.6)
        },
    },
}

const ronin: SakuraLook = {
    girth: 1.02,
    dress: (skin) => ({
        arm: 'wide',
        leg: 'hakama',
        sleeve: skin,
        trim: S.paper,
        hand: S.skin,
        cloth: shade(skin, -0.6),
    }),
    head: {
        size: [38, 27],
        pivot: { x: 18, y: 21 },
        draw({ ctx, skin, shape, line }) {
            shape('M-5 0.6 Q-8 -4 -6 -10 L-1 -9 L-1.6 -1Z', S.hair)
            shape('M-3.4 -9 L4.8 -9 L5 -5 L6.4 -3.4 L5 -2.6 L4.6 0.4 L1 2 L-2.4 0.6Z', S.skin)
            line('M3 -5.8 L4.6 -5.6', S.ink, 1.1)
            line('M3 -0.8 L4.4 -1', '#9a5046', 0.8)
            line('M1.2 1.2 L3.8 0.6', '#b98a72', 1.2)
            line('M-1.6 -8 Q-1.4 -1 2.4 2.2', skin, 1.1)
            shape(
                'M-15.6 -7 Q-5.4 -11.4 0.4 -18.6 Q6.4 -11.4 16.8 -7 Q0.6 -3 -15.6 -7Z',
                hGradient(ctx, -15, 16, [
                    [0, S.strawDark],
                    [0.55, S.straw],
                    [1, S.strawHi],
                ]),
            )
            line(
                'M0.4 -17.6 Q-3 -11 -9.6 -6.4 M0.4 -17.6 Q-0.8 -10 -3.4 -5.4 M0.4 -17.6 Q1.8 -10 4 -5.4 M0.4 -17.6 Q4 -11 10.6 -6.4',
                S.strawDark,
                0.6,
            )
            line('M-7.2 -10.6 Q0.4 -8 8 -10.6', S.strawDark, 0.7)
            line('M-14.4 -6.9 Q0.6 -3.5 15.6 -6.9', skin, 1.7)
        },
    },
    torso: {
        size: [24, 28],
        pivot: { x: 12, y: 19 },
        draw({ ctx, skin, shape, line }) {
            shape('M-5.6 -2.4 L5.8 -2.4 L7.4 6.4 L-7.4 6.4Z', shade(skin, -0.6))
            line('M-2.4 0 L-3 6 M1 0 L1.2 6 M4 0 L4.8 6', shade(skin, -0.8))
            shape(
                'M-5.8 -13.4 Q0 -16 5.4 -13.4 Q7.2 -8 5.8 -2 L-6 -2 Q-7 -8 -5.8 -13.4Z',
                cloth(ctx, skin, -6, 7),
            )
            shape('M-1.6 -14.8 L4.8 -13.6 L3.6 -8.4Z', S.skin, 0.6)
            line('M-2 -14.6 L4.6 -6.4 M5 -13.4 L3 -8.4', S.paper, 1.5)
            line('M-4.6 -11 Q-5 -7 -4.4 -4', shade(skin, 0.4))
            shape('M-6.2 -4.4 L6 -4.4 L6.2 -0.8 L-6.4 -0.8Z', S.cloth, 0.7)
            line('M-5.6 -3 H5.6', S.gold, 0.8)
        },
    },
    gear: {
        size: [26, 34],
        pivot: { x: 18, y: 5 },
        at: { x: -2.4, y: -13 },
        draw({ ctx, skin, shape, line }) {
            line('M6 9 L-14 17.6', S.ink, 4)
            line('M5 9.4 L-13.6 17.4', '#51365a', 2.4)
            shape(
                'M-3 -2 L4 -1.6 L4.6 10 L3 20 L-2 18.4 L-6 20.6 L-13 17 Q-6.4 8 -3 -2Z',
                hGradient(ctx, -13, 5, [
                    [0, skin],
                    [0.4, shade(skin, -0.5)],
                    [0.7, shade(skin, -0.16)],
                    [1, shade(skin, -0.5)],
                ]),
            )
            line('M-12 16 L-6 19.2 L-2 17 L2.6 18.6', S.paper, 1.1)
        },
    },
}

const kitsune: SakuraLook = {
    girth: 0.96,
    dress: (skin) => ({
        arm: 'wide',
        leg: 'hakama',
        sleeve: S.paper,
        trim: skin,
        hand: S.skin,
        cloth: skin,
    }),
    head: {
        size: [32, 32],
        pivot: { x: 15, y: 25 },
        draw({ skin, shape, line, disc }) {
            shape('M-2 1.4 Q-9.6 0 -8 -8 Q-6.4 -14.6 1 -13.4 L3 -8 L0 0Z', S.hair)
            shape('M-6 -9.6 L-8.4 -21 L-0.4 -13Z', S.paper)
            shape('M-5.6 -12.4 L-6.8 -17.8 L-2.8 -13.6Z', skin, 0)
            shape('M0 -11.6 L2.4 -23 L6.6 -10.6Z', S.paper)
            shape('M2 -12.4 L3 -19 L5 -12Z', skin, 0)
            shape(
                'M-3.4 -10.6 Q1 -14 6 -10 L8.4 -6.6 L14 -3.6 Q14.4 -1.6 12.4 -0.8 L6.4 0.8 Q1.6 3 -1.6 0.4 Q-4.6 -4 -3.4 -10.6Z',
                S.paper,
            )
            line('M3.4 -6.4 Q5.4 -8.2 7.8 -5.8', S.ink, 1.4)
            line('M3 -8.6 Q5 -10.2 7 -8.6', skin, 1)
            line('M0.6 -4.6 L4 -3 M1 -2 L4.4 -1.4', skin, 1.1)
            line('M7.4 -0.8 L12 -2', S.ink, 0.7)
            disc(13.6, -3.2, 1, S.ink, 0)
            disc(2.4, -10.8, 1, skin, 0)
            line('M-3.6 -6 L-8 -6.6', S.lacquer, 1.2)
        },
    },
    hair: {
        size: [16, 18],
        pivot: { x: 8, y: 4 },
        at: { x: -5, y: -6 },
        draw({ skin, shape, line }) {
            shape('M-3 -2 Q0.6 -3 3 -1 Q4.4 5 2.6 11.6 L-3.4 11.6 Q-5 5 -3 -2Z', S.hair)
            line('M-1.6 1 Q-2.4 6 -1.6 10.6 M0.8 1 Q1.4 6 0.6 10.6', '#575279')
            shape('M-3.8 8 L3.6 8 L3.4 11 L-3.8 11Z', skin, 0.6)
        },
    },
    hairTip: {
        size: [14, 16],
        pivot: { x: 7, y: 2 },
        at: { x: 0, y: 10.4 },
        draw({ shape, line }) {
            shape('M-3.2 -0.8 L2.8 -0.8 Q4 5 -1 12.6 Q-5 6 -3.2 -0.8Z', S.hair)
            line('M-1.4 0.6 Q-2 5 -1.2 9', '#575279')
        },
    },
    torso: {
        size: [24, 26],
        pivot: { x: 12, y: 18 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-5.6 -4 L5.4 -4 L7.4 5.4 L-7.4 5.4Z', cloth(ctx, skin, -7, 7))
            line('M-2.4 -1 L-3 5 M1 -1 L1.2 5 M4 -1 L4.8 5', shade(skin, -0.45))
            shape(
                'M-5.2 -13.4 Q0 -15.8 4.8 -13.4 Q6.4 -8 5.4 -4 L-5.4 -4 Q-6.4 -8 -5.2 -13.4Z',
                cloth(ctx, S.paper, -7, 5),
            )
            line('M-2.4 -14 L4 -5.4 M4.4 -13.4 L2 -8.4', skin, 1.6)
            shape('M-5.8 -5.6 L5.6 -5.6 L5.8 -2.2 L-5.8 -2.2Z', shade(skin, -0.3), 0.7)
            line('M-5 -4 H5', S.gold, 0.8)
            disc(4, -4, 1.4, S.goldHi, 0.5)
        },
    },
    gear: {
        size: [30, 30],
        pivot: { x: 25, y: 8 },
        at: { x: -3, y: -1 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M3 -2.4 Q-6 -6.4 -13 -1 Q-22 6.6 -20.4 18.4 Q-13.6 17.6 -7.4 12 Q0 6.6 3.4 2.6Z',
                hGradient(ctx, -20, 3, [
                    [0, S.petalHi],
                    [0.5, S.paper],
                    [1, S.paperShade],
                ]),
            )
            shape(
                'M-20.4 18.4 Q-21.4 11 -18 6 L-15.4 9.4 L-13.6 7.4 L-11.4 11 L-9.6 9.6 L-8.6 13 Q-14 17.8 -20.4 18.4Z',
                skin,
                0.6,
            )
            line('M-1 -1 Q-7 -2.6 -12.4 2', S.paperShade, 1)
        },
    },
}

export const SAKURA_LOOKS = [samurai, ninja, ronin, kitsune]
export const NINJA = SAKURA_LOOKS.indexOf(ninja)

function swords(y: number): PartDraw {
    return {
        size: [34, 22],
        pivot: { x: 22, y: 8 },
        at: { x: -2, y },
        draw({ line, shape }) {
            for (const [dy, color, length] of [
                [2.6, S.lacquerDark, 14],
                [0, '#2d3560', 19],
            ] as const) {
                line(`M4 ${dy - 2} L${-length} ${dy + 7}`, S.ink, 4)
                line(`M3 ${dy - 1.6} L${1 - length} ${dy + 6.8}`, color, 2.4)
                line(`M${-length + 0.6} ${dy + 6.9} l2 -0.9`, S.gold, 2.4)
            }
            shape('M4 -5 L6 -4.4 L4.6 0.6 L2.8 0Z', S.gold, 0.6)
            line('M5 -2.6 L10 -5', S.ink, 3.8)
            line('M5.4 -2.8 L9.6 -4.8', S.paper, 2.2)
        },
    }
}

function scarf(length: number): PartDraw {
    return {
        size: [16, length + 8],
        pivot: { x: 8, y: 4 },
        at: { x: -5, y: 0.6 },
        draw({ ctx, skin, shape, line }) {
            shape(
                `M-3 -1.6 Q0 -3 3.2 -1 Q4.4 ${length * 0.5} 2.8 ${length + 0.8} L-3 ${length + 0.8} Q-4 ${length * 0.5} -3 -1.6Z`,
                cloth(ctx, skin, -4, 4),
            )
            line(`M-1 1 Q-1.8 ${length * 0.5} -0.8 ${length - 1}`, shade(skin, -0.35))
        },
    }
}

function scarfEnd(y: number, length: number): PartDraw {
    return {
        size: [14, length + 5],
        pivot: { x: 7, y: 2 },
        at: { x: 0, y },
        draw({ ctx, skin, shape, line }) {
            shape(
                `M-3 -0.8 L2.8 -0.8 Q4.6 ${length * 0.5} 3 ${length} L0.2 ${length - 3.4} L-3.6 ${length + 0.6} Q-4 ${length * 0.5} -3 -0.8Z`,
                cloth(ctx, skin, -4, 4),
            )
            line(`M-3 ${length - 3.6} L0 ${length - 6} L2.8 ${length - 4}`, S.paper, 1.1)
        },
    }
}

function cloth(ctx: LookPen['ctx'], color: string, x0: number, x1: number) {
    return hGradient(ctx, x0, x1, [
        [0, shade(color, -0.42)],
        [0.55, color],
        [1, shade(color, 0.12)],
    ])
}
