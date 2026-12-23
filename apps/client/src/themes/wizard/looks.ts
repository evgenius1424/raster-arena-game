import { hGradient, shade, vGradient } from '../canvas'
import { tube, type LookDraw, type LookPen } from '../looks'
import { W } from './palette'

export interface Dress {
    arm: 'bell' | 'puff' | 'plate' | 'bracer'
    leg: 'robe' | 'skirt' | 'greave' | 'boot'
    sleeve: string
    trim: string
    hand: string
    cloth: string
}

interface WizardLook extends LookDraw {
    dress(skin: string): Dress
}

const wizard: WizardLook = {
    girth: 0.9,
    dress: (skin) => ({
        arm: 'bell',
        leg: 'robe',
        sleeve: skin,
        trim: W.gold,
        hand: W.skin,
        cloth: shade(skin, -0.14),
    }),
    head: {
        size: [34, 48],
        pivot: { x: 17, y: 31 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape('M-4.4 -7Q-7.4 -3 -6 3L-2.4 4L-1 -3Z', '#c9cfe0')
            face(pen)
            shape(
                'M-2.8 -3.4Q0 -2 2 -2.8L5.4 -2.6Q7.4 3 5.8 8Q5 12.4 2.6 15.6Q2.2 12.6 .4 12.6Q-.2 10 -1.8 9.4Q-4 3 -2.8 -3.4Z',
                vGradient(ctx, -3, 15, [
                    [0, '#ffffff'],
                    [0.5, W.beard],
                    [1, '#a9b0c8'],
                ]),
            )
            line('M-.8 -.4Q-1 5 1 9.6M1.8 -.6Q2 5 2.6 12M4 -.8Q5 4 4 9.4', '#a9b0c8', 0.7)
            shape('M1.4 -3.2Q4 -4.4 7.2 -2Q4.6 -1.4 1.8 -1.8Z', '#ffffff', 0.5)
            line('M1.4 -6.8L5.2 -6.2', '#ffffff', 1.5)
            shape(
                'M-6 -8.4Q-4.4 -15 -4 -18.6Q-6 -23.6 -12.4 -24.4Q-5.6 -30.4 .4 -24.4Q4.8 -17 6.8 -8.2Z',
                cloth(ctx, skin, -28, -8),
            )
            line(
                'M-4 -18.6Q-1.6 -20.6 -1 -23.6M-3.4 -15Q-.4 -16 2.4 -18.4',
                shade(skin, -0.42),
                0.8,
            )
            shape('M-5.8 -11.6Q0 -9.8 6 -11.4L6.8 -8Q0 -6.6 -6.4 -8.2Z', W.gold)
            star(pen, 1.6, -15, 2.3)
            star(pen, -2.6, -13.4, 1.1)
            disc(-12.2, -23.6, 1.6, W.goldHi, 0.6)
            shape(
                'M-12.6 -6.2Q-8 -10 0 -9.4Q8.6 -9.4 12.8 -7.4Q8 -5.4 0 -5.8Q-7 -6 -12.6 -6.2Z',
                cloth(ctx, skin, -10, -4),
            )
            line('M-10.4 -7.2Q-4 -8.8 3 -8.4', shade(skin, 0.5), 0.8)
        },
    },
    torso: {
        size: [24, 30],
        pivot: { x: 12, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5.2 -13.6Q0 -16 5 -13.6Q6.6 -8 5.8 -3L7.2 5Q0 7.4 -7.2 5L-5.8 -3Q-6.6 -8 -5.2 -13.6Z',
                tube(ctx, skin, 7),
            )
            shape('M.8 -13.6L4.4 -13.4L5.4 -3L6.2 5.2L1.8 6Z', shade(skin, -0.42), 0.5)
            line('M.8 -13.4L1.8 5.6', W.gold, 1.3)
            line('M-6.8 4Q-3 5.6 1.6 5.4', W.gold, 1.3)
            shape('M-6 -4.6Q0 -3 6 -4.6L6 -1.8Q0 -.4 -6 -1.8Z', W.leather, 0.6)
            disc(3.4, -3, 1.7, W.gold, 0.6)
            shape('M-5.6 -2H-1.8V2.4Q-3.6 3.6 -5.6 2.4Z', W.leatherHi, 0.6)
            line('M-5.4 -.4H-2', W.ink, 0.6)
        },
    },
    gear: {
        size: [28, 36],
        pivot: { x: 19, y: 4 },
        at: { x: -2.4, y: -12.4 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-3 -1Q1 -2.4 4 0L5 19L.4 23L-3 20.4L-7.4 24L-13.6 19.6Q-6 9 -3 -1Z',
                hGradient(ctx, -13, 5, [
                    [0, shade(skin, -0.1)],
                    [0.5, shade(skin, -0.5)],
                    [1, shade(skin, -0.24)],
                ]),
            )
            line('M-1.4 2Q-3 12 -7.4 21.4M1.6 2L.6 20.4', shade(skin, -0.6), 0.8)
            line('M-12.6 19L-7.4 22.4L-3 18.8L.4 21.4L4.4 18', W.gold, 1.1)
        },
    },
}

const witch: WizardLook = {
    girth: 0.82,
    dress: (skin) => ({
        arm: 'puff',
        leg: 'skirt',
        sleeve: skin,
        trim: W.gold,
        hand: W.skin,
        cloth: skin,
    }),
    head: {
        size: [44, 38],
        pivot: { x: 22, y: 29 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape('M-1 1.4Q-8 1 -7 -8L1 -9L0 -2Z', W.copper)
            face(pen)
            line('M2.8 -7L5 -7', W.copperDark, 0.8)
            line('M3.4 -1.8L4.8 -2', '#a3283a', 1.1)
            disc(1.8, -3, 1, '#f08d7a', 0)
            shape('M4.4 -8Q3 -6 .4 -5.8Q-1 -3.6 -1 1.6Q-4.6 -1 -4 -8Z', W.copper, 0.6)
            line('M-2.4 -7Q-3 -3 -2 0', W.copperHi, 0.8)
            shape(
                'M-6.8 -8.4Q-5 -15 -7 -18.4Q-11 -20.6 -17 -16.4Q-14.6 -25.4 -5.4 -25Q3.6 -22.6 7 -8.4Z',
                cloth(ctx, skin, -25, -8),
            )
            line('M-7 -18.4Q-4 -18.6 -2.6 -21M-5.8 -14.4Q-3 -15 -.8 -17.4', shade(skin, -0.42), 0.8)
            shape('M-6.4 -12Q0 -10 6.2 -11.6L7 -8.2Q0 -6.8 -6.8 -8.4Z', '#2a2338')
            shape('M.4 -11.4L4.4 -11.6L4.8 -8.2L.8 -7.8Z', W.gold, 0.5)
            shape(
                'M-18 -4.4Q-12.4 -10.4 0 -9.6Q12.4 -10.2 18 -6.4Q9 -5 1 -6Q-10 -6.4 -18 -4.4Z',
                cloth(ctx, skin, -11, -4),
            )
            line('M-14.6 -6.4Q-6 -9 5 -8.6', shade(skin, 0.5), 0.8)
            line('M-16.6 -5Q-9 -6.8 1 -6.6Q9 -5.8 16.4 -6.6', W.gold, 0.7)
        },
    },
    hair: {
        size: [18, 20],
        pivot: { x: 10, y: 4 },
        at: { x: -4, y: -4 },
        draw({ ctx, shape, line }) {
            shape('M-2.6 -2Q1 -3 3.4 0Q5.4 6 3 13.6L-5 13.4Q-8 5 -2.6 -2Z', tube(ctx, W.copper, 6))
            line('M-2 0Q-5 6 -3 12.6M.8 0Q1.4 6 .2 12.8', W.copperHi, 0.9)
        },
    },
    hairTip: {
        size: [20, 18],
        pivot: { x: 11, y: 3 },
        at: { x: -0.8, y: 12 },
        draw({ ctx, shape, line }) {
            shape(
                'M-4.6 -1.4L4 -1.4Q6.4 3 3 7.4L1.4 6L-.4 12.6L-3 8L-8 11Q-8 4 -4.6 -1.4Z',
                tube(ctx, W.copper, 6),
            )
            line('M-3 0Q-5 5 -6.4 8.6M.6 0Q.8 5 -.4 9.6', W.copperHi, 0.9)
        },
    },
    torso: {
        size: [24, 28],
        pivot: { x: 12, y: 18 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-4.4 -13Q0 -15.4 4 -13L4.8 -8L-4.6 -8Z', '#f2e8da')
            shape('M-4.6 -10L4.8 -10L3.6 -5L8.8 6Q0 9.4 -8.8 6L-3.6 -5Z', tube(ctx, skin, 8))
            shape('M-4.6 -10.6L4.8 -10.6L3.8 -4L-3.8 -4Z', '#2a2338', 0.6)
            line('M-1 -9.8L3 -7.8M3 -9.8L-1 -7.8M-.6 -7.2L2.8 -5.4M2.8 -7.2L-.6 -5.4', W.gold, 0.7)
            shape('M-4 -4.6H4.2L4.4 -2.6H-4.2Z', W.gold, 0.5)
            line('M-8.2 5Q0 8 8.2 5', W.gold, 1.2)
            line('M-2.6 -2L-5 5M.4 -2V6M3 -2L5.2 5', shade(skin, -0.34), 0.8)
            disc(2, -12, 1.3, W.emerald, 0.5)
        },
    },
    gear: {
        size: [46, 34],
        pivot: { x: 28, y: 16 },
        at: { x: -3, y: -8 },
        draw({ shape, line, skin }) {
            line('M15 -13L-10 8', W.ink, 3.2)
            line('M15 -13L-10 8', W.wood, 1.8)
            line('M14.6 -13.2L-9 6.8', W.woodHi, 0.6)
            shape(
                'M-7.4 4L-4.4 7.6Q-10 14 -21 15.4L-18 12.4L-23 11.4L-18.6 9.4L-20.6 6Q-12 6 -7.4 4Z',
                '#d2a45c',
            )
            line('M-9 7.6L-18 13M-10 7L-20 10.8M-9.6 6L-17.6 7.6', '#8d6430', 0.8)
            line('M-9.8 5L-6.6 9', skin, 2)
        },
    },
}

const guardian: WizardLook = {
    girth: 1.08,
    dress: (skin) => ({
        arm: 'plate',
        leg: 'greave',
        sleeve: skin,
        trim: W.gold,
        hand: W.leather,
        cloth: skin,
    }),
    head: {
        size: [44, 40],
        pivot: { x: 25, y: 31 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape('M-2 1Q-7.4 0 -6.6 -8H0L-.6 -3Z', W.flax)
            face(pen, W.skinElf)
            line('M2.4 -6.8L4.8 -6.4', W.flaxDark, 0.8)
            shape(
                'M-3 -15.4Q-8 -24.6 -19.6 -22.4Q-15 -20.4 -16.4 -17.6Q-13.6 -17.4 -14.4 -13.4Q-11 -13.4 -11 -9.4Q-7.4 -10 -5.4 -7.6Z',
                hGradient(ctx, -20, -3, [
                    [0, shade(skin, 0.3)],
                    [0.5, skin],
                    [1, shade(skin, -0.35)],
                ]),
            )
            line(
                'M-5 -14Q-10 -20 -16.6 -20.6M-5 -12Q-9 -15.8 -13.6 -16M-5 -10Q-7.6 -11.8 -10.4 -11.6',
                shade(skin, -0.42),
                0.8,
            )
            shape('M3 -9.6Q0 -8.6 -.4 -5L-2.4 1.4L-5.6 .6Q-6.8 -5 -5 -9.4Z', W.flax, 0.6)
            line('M.4 -8Q-3 -5 -3.4 -.6', W.flaxDark, 0.7)
            shape(
                'M-6.6 -7.4Q-6.6 -14 -.8 -16.4L2.6 -20.6Q3 -16.4 5.4 -13.8Q7 -11.6 6.8 -8.4Q3 -10.6 0 -8.8Q-3 -7 -6.6 -7.4Z',
                hGradient(ctx, -7, 7, [
                    [0, W.silverDark],
                    [0.55, W.silver],
                    [1, W.silverHi],
                ]),
            )
            line('M2.2 -18Q-1.6 -14 -1.4 -9.2', W.gold, 1)
            line('M-6 -8.6Q-2.4 -8.4 .4 -10.2Q3.4 -11.4 6.4 -10', W.gold, 1.1)
            line('M-4.8 -10Q-4.4 -13 -1.4 -15', W.silverHi, 0.9)
            disc(3.6, -12.2, 1.5, W.emerald, 0.6)
            ear(pen, -1.6, -5.4)
        },
    },
    hair: {
        size: [15, 20],
        pivot: { x: 8, y: 3 },
        at: { x: -4, y: -2 },
        draw({ ctx, shape, line }) {
            shape(
                'M-2.6 -1.6Q0 -2.6 2.6 -1Q4 6 2.4 12.6H-3.8Q-5.4 6 -2.6 -1.6Z',
                tube(ctx, W.flax, 4),
            )
            line('M-1.6 0Q-3 7 -2.6 12.6M.8 0Q1.2 6 .6 11.6', W.flaxDark, 0.7)
        },
    },
    hairTip: {
        size: [13, 14],
        pivot: { x: 7, y: 2 },
        at: { x: -0.6, y: 11.6 },
        draw({ ctx, shape, line }) {
            shape('M-3.4 -1H2.8Q3.4 4 .4 9.6L-1 7L-3.6 10Q-5 4 -3.4 -1Z', tube(ctx, W.flax, 4))
            line('M-1.6 0Q-2.6 4 -2.4 7M.8 0Q1 4 0 7', W.flaxDark, 0.7)
        },
    },
    torso: {
        size: [32, 32],
        pivot: { x: 16, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-6.6 -2.6H6.6L8 6.6L4 4.8L.6 8L-3.6 5L-8 6.8Z', tube(ctx, skin, 8))
            line('M-7.4 5.4L-3.6 3.6L.6 6.6L4 3.4L7.4 5.2', W.gold, 1)
            shape(
                'M-6.6 -13.4Q0 -16.6 6 -13.4Q8.8 -7 6.8 -2.4Q0 .4 -6.8 -2.4Q-8.8 -7 -6.6 -13.4Z',
                tube(ctx, skin, 8),
            )
            shape(
                'M-4.4 -14Q0 -16 5.6 -13.6Q7.6 -10 6.4 -7L2 -3.4L-3 -7.6Q-5 -10.6 -4.4 -14Z',
                hGradient(ctx, -5, 7, [
                    [0, W.silverDark],
                    [0.6, W.silver],
                    [1, W.silverHi],
                ]),
            )
            line('M-3 -8.8L2 -4.8L6.2 -8.4', W.gold, 0.9)
            shape('M2 -12Q5 -8.6 2 -4.6Q-1 -8.6 2 -12Z', skin, 0.7)
            line('M2 -10.6V-6', W.goldHi, 0.8)
            shape('M-6.8 -3Q0 -.6 6.8 -3L6.8 -.6Q0 1.8 -6.8 -.6Z', W.gold, 0.6)
            shape(
                'M-9.6 -10Q-9 -15.4 -4 -16.4Q0 -16.6 1.4 -13.6Q-4 -13.6 -6 -8Z',
                tube(ctx, W.silver, 9),
            )
            line('M-8.6 -10.6Q-7.6 -14.6 -3.4 -15.2', W.silverHi, 0.9)
            disc(-0.6, -13.6, 1.3, W.gold, 0.5)
        },
    },
    gear: {
        size: [34, 44],
        pivot: { x: 24, y: 5 },
        at: { x: -2.6, y: -12.6 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-3 -2Q2 -3 5 0L7 22L3 28L-1.6 24.6L-6 30L-10.6 25L-17 26.4Q-7.4 13 -3 -2Z',
                hGradient(ctx, -16, 7, [
                    [0, skin],
                    [0.45, shade(skin, -0.45)],
                    [0.7, shade(skin, -0.16)],
                    [1, shade(skin, -0.5)],
                ]),
            )
            line('M-1.6 2Q-4.4 14 -10 23.4M1.6 2Q.6 14 -1.4 23M4 3L3.4 25', shade(skin, -0.58), 0.8)
            line('M-15.4 25L-10.6 23.4L-6 28L-1.6 22.8L3 26L6.4 21.4', W.gold, 1.1)
        },
    },
}

const ranger: WizardLook = {
    girth: 0.84,
    dress: (skin) => ({
        arm: 'bracer',
        leg: 'boot',
        sleeve: '#e4ead8',
        trim: skin,
        hand: W.skinElf,
        cloth: '#5c6350',
    }),
    head: {
        size: [34, 30],
        pivot: { x: 18, y: 24 },
        draw(pen) {
            const { shape, line, disc } = pen
            shape('M-1 .6Q-7.6 1 -7 -8L1 -9L0 -2Z', W.moonhair)
            face(pen, W.skinElf)
            line('M2.4 -7L5 -6.6', '#8b95ad', 0.8)
            line('M3 -1.6L4.8 -1.9', '#a8584a', 0.8)
            shape(
                'M5.4 -8.8Q4.4 -14.6 -1.4 -14.4Q-8 -13.4 -7.6 -6Q-7 -2 -3.4 .6Q-2.6 -5 -1 -7.6Q2 -7.2 5.4 -8.8Z',
                W.moonhair,
            )
            line('M3.6 -10.4Q-1.4 -13.4 -5 -8.6M-1.6 -9Q-4 -6 -4.4 -2', '#ffffff', 0.9)
            line('M.4 -9.4Q-3 -8.6 -5 -3.6', '#97a3bf', 0.7)
            line('M-7 -9.4Q-1 -12.4 5.6 -9.4', W.gold, 1.3)
            disc(4.4, -9.8, 1.2, W.emerald, 0.5)
            ear(pen, -1.4, -5)
        },
    },
    hair: {
        size: [15, 19],
        pivot: { x: 8, y: 3 },
        at: { x: -4.4, y: -4 },
        draw({ ctx, shape, line, skin }) {
            shape(
                'M-2.8 -1.6Q0 -2.6 2.6 -1Q4 6 2.4 13H-4.4Q-5.6 6 -2.8 -1.6Z',
                tube(ctx, W.moonhair, 4),
            )
            line('M-1.6 0Q-3.4 6 -2.8 12M.8 0Q1.2 6 .4 12', '#97a3bf', 0.7)
            line('M-4.6 8.4H2.8', skin, 1.8)
        },
    },
    hairTip: {
        size: [14, 16],
        pivot: { x: 8, y: 2 },
        at: { x: -0.8, y: 12 },
        draw({ ctx, shape, line }) {
            shape('M-3.6 -1H3.2Q3.6 5 -1.4 11.6Q-5.4 6 -3.6 -1Z', tube(ctx, W.moonhair, 4))
            line('M-1.4 0Q-2.4 5 -1.6 8.6', '#97a3bf', 0.7)
        },
    },
    torso: {
        size: [24, 30],
        pivot: { x: 12, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5 -13.4Q0 -15.8 4.8 -13.4Q6 -8 4.6 -4L7.4 4L4 3L2 7L-1.4 3.6L-5 6.4L-7 3.4L-4.6 -4Q-6 -8 -5 -13.4Z',
                tube(ctx, skin, 7),
            )
            line('M-1 3L-.6 -4M3.6 2.4L2 -4M-4.4 5L-3 -4', shade(skin, -0.36), 0.8)
            line('M4 -13L-5 -5', W.ink, 3)
            line('M4 -13L-5 -5', W.leatherHi, 1.8)
            shape('M-5 -5.2Q0 -4 5 -5.2L5.2 -2.6Q0 -1.4 -5.2 -2.6Z', W.leather, 0.6)
            shape('M1.4 -5.4Q4.6 -4.8 4 -1.6Q1 -2 1.4 -5.4Z', W.gold, 0.5)
            shape('M-5.6 -11Q-4 -16 1 -16Q5.4 -15.4 5.6 -12.4Q0 -10 -5.6 -11Z', shade(skin, -0.28))
            disc(3.4, -13, 1.5, W.emerald, 0.6)
        },
    },
    gear: {
        size: [40, 48],
        pivot: { x: 26, y: 17 },
        at: { x: -2.4, y: -12 },
        draw({ ctx, skin, shape, line }) {
            for (const [x, y] of [
                [-10, -12],
                [-6.4, -14],
                [-3, -12.6],
            ] as const) {
                line(`M${x} ${y}L${x + 6} 4`, W.woodHi, 1)
                shape(
                    `M${x - 1.8} ${y - 1.6}L${x + 0.4} ${y - 1}L${x + 2.4} ${y + 4}L${x + 0.4} ${y + 4.6}Z`,
                    '#f3ecd8',
                    0.6,
                )
            }
            shape('M-7.6 -5L.4 -7L6.6 11L.6 13.4Z', tube(ctx, W.leather, 7))
            line('M-7 -3.2L.8 -5.2', W.gold, 1.4)
            shape(
                'M-2.4 0Q2 -1.4 4 1Q6 13 1.6 21.4L-2.4 17.4L-5.4 24.4L-8.4 18.4L-15 20.4Q-6.6 10.6 -2.4 0Z',
                hGradient(ctx, -14, 5, [
                    [0, shade(skin, 0.08)],
                    [0.5, shade(skin, -0.46)],
                    [1, shade(skin, -0.26)],
                ]),
            )
            line('M-.6 2Q-3 11 -8 17M1.8 3Q1 11 -2 16', shade(skin, -0.58), 0.8)
        },
    },
}

export const WIZARD_LOOK_NAMES = ['Wizard', 'Witch', 'Elf Guardian', 'Elf Ranger']
export const WIZARD_LOOKS = [wizard, witch, guardian, ranger]

function face({ ctx, shape, disc }: LookPen, tone = W.skin) {
    shape(
        'M-3.4 .8Q-4.8 -9 .4 -9.6Q5 -9.4 4.8 -5.6L6.4 -3.6L4.8 -2.8Q4.6 .4 1.6 1Z',
        hGradient(ctx, -4, 6, [
            [0, shade(tone, -0.24)],
            [0.6, tone],
            [1, shade(tone, 0.2)],
        ]),
    )
    disc(3.4, -5.2, 0.85, W.ink, 0)
}

function ear({ shape, line }: LookPen, x: number, y: number) {
    shape(
        `M${x + 1.6} ${y + 2.4}Q${x - 1.4} ${y + 2.4} ${x - 2} ${y}L${x - 9} ${y - 4.8}Q${x - 2} ${y - 5} ${x + 1.8} ${y - 1.4}Z`,
        W.skinElf,
        0.7,
    )
    line(`M${x + 0.4} ${y + 0.4}Q${x - 2} ${y - 2} ${x - 6} ${y - 3.8}`, '#c98a72', 0.7)
}

function star({ shape }: LookPen, x: number, y: number, r: number) {
    const k = r * 0.28
    shape(
        `M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`,
        W.goldHi,
        0.4,
    )
}

function cloth(ctx: CanvasRenderingContext2D, skin: string, y0: number, y1: number) {
    return vGradient(ctx, y0, y1, [
        [0, shade(skin, 0.24)],
        [0.6, skin],
        [1, shade(skin, -0.35)],
    ])
}
