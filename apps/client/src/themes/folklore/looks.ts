import { hGradient, shade } from '../canvas'
import { tube, type LookDraw, type PartDraw } from '../looks'
import { P } from './palette'

export interface Dress {
    arm: 'mail' | 'puff' | 'fur' | 'shirt'
    leg: 'boot' | 'skirt' | 'fur' | 'lapti'
    sleeve: string
    trim: string
    hand: string
    cloth: string
}

interface FolkloreLook extends LookDraw {
    dress(skin: string): Dress
}

const bogatyr: FolkloreLook = {
    girth: 0.98,
    dress: (skin) => ({
        arm: 'mail',
        leg: 'boot',
        sleeve: P.steelDark,
        trim: skin,
        hand: P.skin,
        cloth: shade(skin, -0.45),
    }),
    head: {
        size: [30, 38],
        pivot: { x: 14, y: 30 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-4 -9 L-8.4 -8 L-8 1 L-3 3 L-0.4 0Z',
                hGradient(ctx, -8, 0, [
                    [0, P.steelDark],
                    [1, P.steel],
                ]),
            )
            line(
                'M-6.6 -5 h.9 M-4.6 -5 h.9 M-5.8 -3 h.9 M-3.8 -3 h.9 M-6.6 -1 h.9 M-4.6 -1 h.9',
                P.steelHi,
                0.9,
            )
            shape('M-3.4 -9 L5 -9 L5.2 -5.4 L7 -3.6 L5.2 -2.6 L4 1 L-2 1Z', P.skin)
            line('M2.4 -7.4 L5 -7', P.hairDark, 1.3)
            line('M3.6 -6 V-4.9', P.ink, 1.3)
            shape('M-2.6 -5 Q0 -3 1.6 -3.2 L6.6 -2.4 Q7.6 2 3.6 6.2 Q-2 5.4 -3 0Z', '#b9763a')
            line('M0 -0.6 Q1 3 2.8 4.6 M3 -1.2 Q4 1.4 3.6 4', '#e0a45c', 0.9)
            line('M3 -2 L6 -1.6', '#7c4820', 0.9)
            shape(
                'M-6.4 -8 Q-6.4 -14 -1.4 -18 L0.6 -23 L2.6 -18 Q7 -14 7 -8Z',
                hGradient(ctx, -6, 7, [
                    [0, P.steelDark],
                    [0.6, P.steel],
                    [1, P.steelHi],
                ]),
            )
            line('M-3 -9.6 Q-3 -14 0 -18 M3.6 -9.6 Q4 -14 1.4 -18', P.steelDark, 0.7)
            shape('M-7 -10.4 Q0.4 -11.8 7.8 -10 L7.6 -7.4 Q0.4 -9 -7 -7.6Z', P.gold)
            line('M-6 -9.2 Q0.4 -10.4 6.8 -8.8', P.goldHi, 0.8)
            shape('M1 -21 Q-4 -29 -12 -24 Q-7 -24 -11 -19 Q-4 -19 1 -21Z', skin, 0.7)
            line('M-10 -24 Q-5 -26 0 -22 M-8 -21 Q-6 -23 -4 -22', P.goldHi, 0.63)
            disc(0.6, -22, 1.35, P.gold, 0.48)
            line('M1 -18Q-1 -14 0 -10 L2 -9 M-5 -11Q-2 -12 -2 -15', P.goldHi, 0.74)
            shape('M-1 -3Q2 -5 5 -3Q8 -2 8 0L4 -1Q0 1 -2 -1Z', '#703526', 0.5)
            line('M-1 -2Q1 -1 4 -3L7 -1', '#f6bc61', 0.58)
        },
    },
    hair: {
        size: [20, 26],
        pivot: { x: 12, y: 4 },
        at: { x: -4, y: 0.8 },
        draw({ ctx, skin, shape, line }) {
            shape('M-2 -1.8 Q2 -3 4 0 Q3.4 9 2 19 L-7.4 17.6 Q-6 7 -2 -1.8Z', tube(ctx, skin, 6))
            line('M-1.4 1 Q-3.4 9 -4.6 16.4 M1.4 1 Q0.4 9 -0.8 17', shade(skin, -0.36))
        },
    },
    hairTip: {
        size: [22, 20],
        pivot: { x: 13, y: 3 },
        at: { x: -2.6, y: 16.4 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-4.8 -1 L4.6 0.6 Q4.6 7 2 13.4 Q-3 10.6 -10 12.4 Q-6.6 6 -4.8 -1Z',
                tube(ctx, skin, 6),
            )
            line('M2 12 Q-3 9.2 -8.8 10.8', P.gold, 1.4)
        },
    },
    torso: {
        size: [28, 30],
        pivot: { x: 14, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-6.8 -2 L6.8 -2 L8.8 7.4 Q0 9.8 -8.8 7.4Z', tube(ctx, skin, 8))
            line('M-8.2 6 Q0 8.2 8.2 6', P.gold, 1.4)
            shape(
                'M-6.4 -13.4 Q0 -16.6 5.6 -13.4 Q9 -7 7.8 0.6 L-7.4 0.6 Q-8.6 -7 -6.4 -13.4Z',
                hGradient(ctx, -8, 8, [
                    [0, P.steelDark],
                    [0.6, P.steel],
                    [1, P.steelHi],
                ]),
            )
            line('M-5.6 -9 h1 M-6 -6 h1 M-3.6 -7.4 h1 M-3.4 -10.4 h1 M-3.8 -4.6 h1', P.steelHi, 0.9)
            shape('M-1.6 -12 L6.6 -11 Q8.6 -7 7.4 -3.4 L-1.4 -3.6 Q-3 -8 -1.6 -12Z', P.gold)
            disc(2.8, -7.4, 2.4, skin, 0.7)
            line('M-0.6 -10.6 L5.6 -10', P.goldHi, 0.9)
            shape('M-7.8 -2.6 L8 -2.6 L8 0.6 L-7.8 0.6Z', P.crimson, 0.7)
            disc(3.4, -1, 1.5, P.goldHi, 0.6)
        },
    },
    gear: {
        size: [24, 30],
        pivot: { x: 12, y: 14 },
        at: { x: -6.4, y: -7 },
        draw({ skin, shape, line, disc }) {
            shape(
                'M0 -11.6 Q8.6 -10.6 8.6 -4 Q8.6 6 0 13.4 Q-8.6 6 -8.6 -4 Q-8.6 -10.6 0 -11.6Z',
                P.gold,
            )
            shape(
                'M0 -9.4 Q6.6 -8.6 6.6 -3.6 Q6.6 4.6 0 10.6 Q-6.6 4.6 -6.6 -3.6 Q-6.6 -8.6 0 -9.4Z',
                skin,
                0.7,
            )
            disc(0, -2.4, 2.6, P.goldHi, 0.7)
            line('M0 -8 V-5.6 M0 1 V7 M-5.4 -2.4 H-3 M3 -2.4 H5.4', P.goldHi, 1)
        },
    },
}

const vasilisa: FolkloreLook = {
    girth: 0.84,
    dress: (skin) => ({
        arm: 'puff',
        leg: 'skirt',
        sleeve: P.cream,
        trim: skin === '#fbf4e4' ? P.gold : skin,
        hand: P.skin,
        cloth: skin,
    }),
    head: {
        size: [30, 32],
        pivot: { x: 14, y: 25 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-3.4 1 Q-8 -1 -7.4 -8 L-1 -12 L1 -2Z', P.hair)
            shape(
                'M-4 -5 Q-12.4 -10 -9.4 -16.6 Q-5.6 -22.8 0.4 -23.4 Q5.6 -21 6.4 -14 L5.4 -10.6 Q-1 -12.6 -4 -5Z',
                hGradient(ctx, -11, 7, [
                    [0, shade(skin, -0.42)],
                    [0.6, skin],
                    [1, shade(skin, 0.14)],
                ]),
            )
            line('M-4.8 -6.6 Q-11 -10.6 -8.2 -16 Q-5 -21.4 0.4 -22 Q4.6 -19.8 5.2 -14', P.gold, 1.4)
            line(
                'M-7 -9Q-6 -15 0 -19 Q3 -18 5 -13 M-8 -14 Q-3 -14 -2 -10 M-5 -19Q-1 -18 1 -13',
                P.goldHi,
                0.66,
            )
            for (let i = 0; i < 9; i++) {
                const t = i * 0.32
                disc(-1.6 - 6.1 * Math.cos(t), -12 - 8 * Math.sin(t), 0.67, P.cream, 0.2)
            }
            shape('M-2 -19L.4 -16L-2 -13L-4.4 -16Z', P.gold, 0.4)
            disc(-2, -16, 1.2, P.teal, 0.4)
            line('M-6 -9L-6 0M-4 -8L-4 2', P.goldHi, 0.72)
            for (const x of [-6, -4])
                for (let i = 0; i < 4; i++) disc(x, -6 + i * 2.4, 0.9, P.cream, 0.32)
            shape(
                'M-2.6 -8 Q-1 -11.4 5 -10.8 L5.4 -6.6 L6.8 -4.4 L5.4 -3.6 L4.6 0 Q1 1.8 -1.8 0Z',
                P.skin,
            )
            shape('M-3.2 -3.6 Q-2.6 -10 1 -11.6 Q4.6 -11.8 5.6 -9.8 Q1 -9.4 -0.8 -3Z', P.hair, 0.6)
            line('M-4 -7.4 Q-1.4 -12.6 5.8 -11', P.cream, 1.9)
            line('M2.8 -7.6 L4.6 -7.6', P.hairDark, 0.7)
            line('M3.6 -6.4 V-5.2', P.ink, 1.3)
            line('M3.6 -1.8 L5 -2', P.vermilion, 1.1)
            disc(2, -3.4, 1.2, P.blush, 0)
            disc(-2.6, -1.6, 1, P.goldHi, 0.5)
        },
    },
    hair: {
        size: [14, 20],
        pivot: { x: 7, y: 4 },
        at: { x: -4.6, y: -3 },
        draw({ shape }) {
            for (const [y, side] of [
                [0, -1],
                [4, 1],
                [8, -1],
                [12, 1],
            ] as const)
                shape(
                    `M${-2.8 + side * 0.4} ${y - 1} Q0 ${y - 3} ${2.8 + side * 0.4} ${y - 1} Q3.4 ${y + 2.6} 0 ${y + 3.4} Q-3.4 ${y + 2.6} ${-2.8 + side * 0.4} ${y - 1}Z`,
                    side > 0 ? P.hair : '#f3c86c',
                    0.6,
                )
        },
    },
    hairTip: {
        size: [18, 18],
        pivot: { x: 9, y: 2 },
        at: { x: 0, y: 14 },
        draw({ skin, shape, disc }) {
            shape('M-2.2 1 L2.2 1 Q3.4 7 0 12.6 Q-3.4 7 -2.2 1Z', P.hair, 0.6)
            shape('M0 1 L-6.4 -1 L-5.6 5Z M0 1 L6.4 -1 L5.6 5Z', skin, 0.6)
            disc(0, 1.4, 1.5, P.gold, 0.5)
        },
    },
    torso: {
        size: [28, 32],
        pivot: { x: 14, y: 18 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-4.8 -13.2 Q0 -15.6 4.6 -13.2 L4.8 -6 L-4.8 -6Z', P.cream)
            shape(
                'M-4.4 -10 L4.6 -10 L4.8 -5 Q7.6 3 9.6 10.6 Q0 13.4 -9.6 10.6 Q-7.6 3 -4.8 -5Z',
                tube(ctx, skin, 9),
            )
            line('M-3.6 -13 L-3.2 -10 M3.6 -13 L3.4 -10', skin, 1.7)
            line('M2 -9.6 L2.4 -5 Q3.6 3 4.4 11', P.gold, 2.3)
            for (const [x, y] of [
                [2.3, -7.4],
                [2.7, -3.2],
                [3.4, 1.4],
                [4, 6],
            ] as const)
                disc(x, y, 0.8, P.vermilion, 0)
            for (let i = -6; i <= 6; i += 3)
                line(`M${i - 1.5} ${7 - i * i * 0.032}l1.5 -1.7 1.5 1.7`, P.goldHi, 0.62)
            line('M-9 8.6 Q0 11.2 9 8.6', P.gold, 1.5)
            line('M-2.6 -4 Q-4 3 -5.2 8.6 M-0.4 -4 Q-0.8 3 -1 9', shade(skin, -0.34), 0.8)
            line('M-4.6 -5.4 H4.8', P.goldHi, 1.5)
            for (const x of [-2.4, 0, 2.4])
                disc(x, -12.4 + Math.abs(x) * -0.2, 0.9, P.vermilion, 0.4)
        },
    },
}

const bear: FolkloreLook = {
    girth: 1.12,
    dress: (skin) => ({
        arm: 'fur',
        leg: 'fur',
        sleeve: skin,
        trim: P.goldHi,
        hand: P.fur,
        cloth: skin,
    }),
    head: {
        size: [34, 30],
        pivot: { x: 14, y: 23 },
        draw({ ctx, skin, shape, line, disc }) {
            disc(-6.2, -14.6, 3.7, P.furDark)
            disc(-5.8, -14.2, 1.8, P.furHi, 0)
            shape(
                'M-8.8 1.6 Q-11 -7 -6.8 -12.6 Q-1.6 -17.6 5 -13.6 L8 -8.8 L14.4 -6.6 Q16 -3.6 13.8 -0.6 L6.4 1.4 Q0 4 -8.8 1.6Z',
                hGradient(ctx, -10, 12, [
                    [0, P.furDark],
                    [0.55, P.fur],
                    [1, P.furHi],
                ]),
            )
            for (let i = 0; i < 5; i++) {
                const x = -8 + i * 2
                shape(`M${x} -10 q-3 4 -2 8 l-1 3 q5 -2 6 -7`, i % 2 ? P.fur : P.furDark, 0.38)
                line(`M${x} -8q-2 2 -1 5`, P.furHi, 0.6)
            }
            disc(1.2, -14.6, 3.6, P.fur)
            disc(1.6, -14.2, 1.8, '#e0ac78', 0)
            shape('M6 -7.4 L13.4 -6.6 Q15.4 -3.4 13.4 -1 L6.4 0.6 Q3.4 -3 6 -7.4Z', '#dcab78', 0.6)
            shape('M11.8 -7.4 Q15.8 -7.8 15.4 -4.8 Q13.4 -3.4 11.8 -5Z', P.ink, 0)
            line('M7.4 -1.8 Q10.6 -0.8 13.2 -2.4', P.ink, 1)
            shape('M10 -1.6 l.8 2 l1 -2Z', P.cream, 0)
            line('M3.8 -10.4 L7 -9.4', P.furDark, 1.3)
            disc(5.6, -7.8, 1.15, P.ink, 0)
            disc(6, -8.2, 0.4, '#ffffff', 0)
            shape('M-9.6 -0.8 Q-1 3.4 6.4 0.4 L7 3.6 Q-1 7 -9.8 3.2Z', skin)
            shape('M5 1.8 L10.4 6.4 L5.4 7.4 L3 3.6Z', skin, 0.6)
            line('M-8.6 1.6 Q-1 5.2 5.8 2.6', P.goldHi, 0.8)
        },
    },
    torso: {
        size: [32, 32],
        pivot: { x: 16, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-7 -2 L7.6 -2 L8.4 7 Q0 10 -8 7Z', tube(ctx, P.fur, 8))
            shape(
                'M-7 -13.4 Q0 -17 6.4 -13.4 Q10.6 -7 9 3.4 Q0 6 -8.6 3.4 Q-9.8 -6 -7 -13.4Z',
                tube(ctx, skin, 9),
            )
            shape('M1.6 -14.6 L6.4 -13.2 L5.6 -7.6Z', P.furHi, 0.6)
            line('M1.4 -14.4 L5.4 -7 L6.8 -13', P.gold, 1.5)
            line('M-8 1.4 Q0 4 8.4 1.4', P.gold, 2)
            for (let x = -6; x < 8; x += 3)
                disc(x, 2.4 + (Math.abs(x) < 4 ? 0.6 : 0), 0.7, P.vermilion, 0)
            shape('M-9 -4 Q0 -1.6 9.6 -4 L9.6 -1.4 Q0 1 -9 -1.4Z', P.cream, 0.7)
            line(
                'M-7 -2.6 l1.4 .9 M-3.6 -1.9 l1.4 .7 M0 -1.6 l1.4 .2 M3.6 -1.7 l1.4 -.2 M6.6 -2.2 l1.4 -.4',
                P.vermilion,
                1,
            )
            line('M5.4 -1.4 L6.6 4.6 M6.6 -1.8 L8.6 3.6', P.cream, 1.3)
        },
    },
    gear: {
        size: [28, 28],
        pivot: { x: 18, y: 13 },
        at: { x: -7, y: -6.4 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M3 -9.4 Q-4 -12 -11 -9.4 Q-15 0 -11 9.4 Q-4 12 3 9.4 Q6 0 3 -9.4Z',
                hGradient(ctx, -13, 5, [
                    [0, P.woodDark],
                    [0.5, P.wood],
                    [1, P.woodHi],
                ]),
            )
            line('M-7.4 -10 Q-10 0 -7.4 10 M-2 -10.4 Q-3 0 -2 10.4', P.woodDark, 0.8)
            line('M-12.4 -5.4 Q-4 -7.8 4.4 -5.4 M-12.4 5.4 Q-4 7.8 4.4 5.4', skin, 2.4)
            shape(
                'M-10 -10 Q-4 -12.6 2 -10 L1.4 -7.4 Q0 -5 -1 -7.8 Q-3 -3 -4.6 -7.8 Q-6.6 -5.6 -7.4 -7.8 Q-9 -6 -10 -10Z',
                '#ffc23c',
                0.6,
            )
        },
    },
}

const ivan: FolkloreLook = {
    girth: 0.88,
    dress: (skin) => ({
        arm: 'shirt',
        leg: 'lapti',
        sleeve: skin,
        trim: P.goldHi,
        hand: P.skin,
        cloth: '#e6d6b4',
    }),
    head: {
        size: [40, 38],
        pivot: { x: 20, y: 28 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-3.4 -9 L5 -9 L5.2 -5.4 L7.4 -4 L5.2 -2.8 L4.6 0.6 L1 2 L-2.6 0.8Z', P.skin)
            shape(
                'M-5.8 -1.6 Q-7.6 -9 -3.6 -11.6 L5.2 -11 L5.4 -7.6 L1.4 -8 L0 -3 L-1.6 -1Z',
                P.hair,
            )
            line('M-4 -9 Q-5 -5 -4 -2.4 M-1.4 -9 Q-2.4 -5 -2 -2.4', P.hairDark)
            line('M3 -7 L5 -6.8', P.hairDark, 1)
            line('M3.8 -5.8 V-4.7', P.ink, 1.3)
            line('M3 -1.2 Q4 -0.6 4.8 -1.4', '#a34a38', 0.9)
            disc(2.2, -2.8, 1.1, P.blush, 0)
            line('M-4.6 -17 Q-10 -20 -15.4 -14.4', '#a8551c', 1.6)
            shape(
                'M-3.8 -16 Q-8 -23.4 -16.4 -22 Q-19.4 -16.4 -14 -12 Q-8 -11.8 -3.8 -16Z',
                '#f0862a',
                0.7,
            )
            line(
                'M-7 -17 Q-11 -19 -15 -16.6 M-10 -18 L-12.4 -21 M-10.6 -17.6 L-12.6 -13.6',
                '#ffdc7a',
                0.8,
            )
            disc(-14.2, -17, 2.4, '#ffe48a', 0.6)
            disc(-14.2, -17, 1.2, P.teal, 0)
            shape(
                'M-6.4 -10.6 Q-5.4 -19.6 -3 -20.6 Q0.6 -21.8 3.6 -20 Q6 -18 6.6 -10.6Z',
                hGradient(ctx, -6, 6, [
                    [0, shade(skin, -0.42)],
                    [0.55, skin],
                    [1, shade(skin, 0.14)],
                ]),
            )
            shape('M-7.6 -12.4 Q0 -14 8 -12.2 L8 -9 Q0 -11 -7.6 -9.4Z', '#6b4128')
            for (let x = -6; x < 7; x += 1.35)
                line(`M${x} ${-10.7 + Math.abs(x) * 0.13}l-.75 -1.6`, P.woodHi, 0.62)
            line('M-4 -14 Q-4 -19 0 -20 M0 -14Q1 -16 0 -20', P.goldHi, 0.64)
            disc(-4, -13, 1.65, P.gold, 0.42)
            disc(-4, -13, 0.8, P.vermilion, 0)
        },
    },
    torso: {
        size: [24, 30],
        pivot: { x: 12, y: 20 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-5.4 -13.4 Q0 -15.8 5 -13.4 Q6.6 -8 6 -3 L7.8 5.6 Q0 8 -7.8 5.6 L-6 -3 Q-6.6 -8 -5.4 -13.4Z',
                tube(ctx, skin, 7),
            )
            line('M2.6 -14.4 L3 -7', P.goldHi, 2)
            line('M-7.2 4.2 Q0 6.4 7.2 4.2', P.goldHi, 1.6)
            line('M-3.6 -11 Q-4 -7 -3.6 -4.6', shade(skin, 0.36))
            shape('M-6.2 -4.2 L6.2 -4.2 L6.4 -1.6 L-6.4 -1.6Z', P.goldHi, 0.7)
            line('M-5 -2.9 H5.4', P.vermilion, 0.9)
            line('M3.4 -2 L2.4 4.4 M4.6 -2 L5.6 3.6', P.goldHi, 1.4)
        },
    },
    gear: {
        size: [40, 30],
        pivot: { x: 27, y: 19 },
        at: { x: -2, y: -8 },
        draw({ ctx, skin, shape, line, disc }) {
            line('M9 7 L-17 -10', P.ink, 3.4)
            line('M9 7 L-17 -10', P.woodHi, 1.7)
            shape(
                'M-16 -9 Q-25 -4 -22 4 Q-16 9 -10 4 Q-7.6 -4 -16 -9Z',
                tube(ctx, P.cream, 22),
                0.9,
            )
            for (const [x, y] of [
                [-19, -1],
                [-14, 0.6],
                [-16.6, 4],
                [-12.4, 4],
                [-20.4, 3],
            ] as const)
                disc(x, y, 1.05, skin === '#fbf4e4' ? P.vermilion : skin, 0)
            shape('M-16 -9 L-21 -14 L-15 -12.4 L-10.6 -15 L-13 -9Z', P.cream, 0.7)
        },
    },
}

export const FOLKLORE_LOOKS = [
    resize(bogatyr, 0.82, 0.86, 0.74),
    resize(vasilisa, 0.84, 0.84),
    resize(bear, 0.87, 0.94, 0.8),
    resize(ivan, 0.84, 0.88, 0.76),
]

function resize(look: FolkloreLook, head: number, torso: number, gear = 1): FolkloreLook {
    return {
        ...look,
        head: scale(look.head, head, head),
        hair: look.hair && scale(look.hair, head, head),
        hairTip: look.hairTip && scale(look.hairTip, head, head),
        torso: scale(look.torso, torso, 1),
        gear: look.gear && scale(look.gear, gear, gear),
    }
}

function scale({ size, pivot, at, draw }: PartDraw, x: number, y: number): PartDraw {
    return {
        size: [size[0] * x, size[1] * y],
        pivot: { x: pivot.x * x, y: pivot.y * y },
        at: at && { x: at.x * x, y: at.y * y },
        draw(pen) {
            pen.ctx.scale(x, y)
            draw(pen)
        },
    }
}
