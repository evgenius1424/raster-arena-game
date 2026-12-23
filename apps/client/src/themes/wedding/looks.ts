import { hGradient, shade } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { W } from './palette'

export interface Outfit {
    sleeve: string
    cuff: string
    glove: string
    cloth: string
    hem: string
    shoe: string
    flare: number
    puff?: boolean
    stocking?: string
}

interface WeddingLook extends LookDraw {
    outfit(skin: string): Outfit
}

const VEIL = '#fdf6f3d8'

const bride: WeddingLook = {
    girth: 0.94,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: W.white,
        glove: W.white,
        cloth: W.white,
        hem: skin,
        shoe: W.lace,
        flare: 1.1,
        puff: true,
    }),
    head: {
        size: [36, 34],
        pivot: { x: 18, y: 24 },
        draw(pen) {
            const { shape, line, disc } = pen
            shape('M-5.6 -8 Q-12 -12 -11 -5.6 Q-9.6 -1.4 -5 -3Z', '#9c4f2d')
            line('M-9.4 -8 Q-7.4 -7.4 -6.6 -4.6', '#d08a58', 0.9)
            face(pen)
            shape('M-5 1.6 Q-8 -13 1 -13 Q8.4 -13 7 -7 Q2 -9.4 -1.6 -6.4 Q-3.4 -4 -3 1Z', '#9c4f2d')
            line('M-4.8 -5 Q-3.6 -10.6 2 -11.2', '#d08a58', 0.9)
            shape('M4.4 1.2 Q6.6 1 6.4 2.2 Q5 3 4.4 1.2Z', '#b3324a', 0.4)
            disc(2.4, -0.6, 1.2, W.blush, 0)
            for (const [x, y, color] of [
                [-5, -10.8, W.white],
                [-1.2, -13, W.rose],
                [3, -13.2, W.white],
                [6.6, -11, W.rose],
            ] as const) {
                disc(x, y, 2.2, color, 0.6)
                disc(x, y, 0.7, W.gold, 0)
            }
        },
    },
    hair: {
        size: [26, 30],
        pivot: { x: 20, y: 5 },
        at: { x: -5, y: -8 },
        draw({ shape, line }) {
            shape('M1 -3 Q-7 -4 -11 4 Q-15 12 -14.6 20 Q-8 23 -2.6 19.4 Q-1 9 2 3Z', VEIL, 0.7)
            line('M-2 0 Q-8 4 -10.4 19 M0 2 Q-5 9 -6 20', '#d9c6ce', 0.8)
        },
    },
    hairTip: {
        size: [22, 20],
        pivot: { x: 13, y: 2 },
        at: { x: -8, y: 19 },
        draw({ shape, line }) {
            shape(
                'M-6.6 0 Q0 2.6 6 -0.6 Q6 8 1 13 Q-1.6 10.6 -4 14 Q-6.4 11.6 -9.6 12.4 Q-6.4 6 -6.6 0Z',
                VEIL,
                0.7,
            )
            line('M-3 2 Q-3.4 8 -5.4 11.6 M1.6 2 Q1.6 7 -0.6 10.6', '#d9c6ce', 0.8)
        },
    },
    torso: {
        size: [34, 34],
        pivot: { x: 17, y: 19 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-4.6 -4 L5 -4 Q9.6 3.6 11 10 Q0 13.4 -12 10 Q-9.4 3.6 -4.6 -4Z',
                hGradient(ctx, -11, 10, [
                    [0, '#d3bfc8'],
                    [0.55, W.white],
                    [1, '#ffffff'],
                ]),
            )
            line(
                'M-3 -2 Q-6 4 -7.6 9.4 M-0.6 -1 Q-1.4 5 -2 10.6 M2.4 -2 Q4 4 4.8 10',
                W.laceDark,
                0.8,
            )
            line('M-11 8.6 Q0 12 10.4 8.6', skin, 2)
            shape('M-4.8 -13 Q0 -15 5 -13 L4.4 -10.4 H-4.4Z', W.skin, 0.8)
            shape(
                'M-5.4 -11 Q-2 -12.6 0.6 -10.4 Q3.4 -12.4 5.6 -10.4 Q7 -7 5.4 -2.8 L-5 -2.8 Q-7 -7 -5.4 -11Z',
                tube(ctx, skin, 7),
            )
            line('M-3 -9 L-2 -4 M1 -8.6 V-4 M4 -9 L3.4 -4', shade(skin, 0.42), 0.8)
            shape('M-5.6 -4.4 H6 V-1.8 H-5.4Z', W.white, 0.7)
            disc(3.4, -3.1, 1, W.gold, 0)
        },
    },
}

const groom: WeddingLook = {
    girth: 0.94,
    outfit: (skin) => suit(skin, '#3a3547', skin),
    head: {
        size: [32, 40],
        pivot: { x: 15, y: 30 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            face(pen)
            shape('M-5 1 Q-6.6 -7 -4.6 -9 H-0.6 L-2.8 0Z', '#45291f')
            line('M2.8 -6.4 L6 -6.6', '#45291f', 1)
            line('M3 1.8 Q5 2.8 6.4 1.2', '#a04a3c', 0.9)
            shape(
                'M-5.6 -9 L-7 -23 Q0 -25.4 8 -23 L7 -9Z',
                hGradient(ctx, -7, 8, [
                    [0, '#2a2534'],
                    [0.6, '#4b4459'],
                    [1, '#332e3f'],
                ]),
            )
            shape('M-5.9 -13.4 H7.3 L7 -9 H-5.6Z', skin, 0.8)
            line('M-4.4 -21.4 L-3.8 -14.8', '#847b96', 1)
            shape(
                'M-10.4 -8.6 Q0 -11.6 11.4 -8.6 Q11 -6.4 7 -7 Q0 -8.8 -7 -6.8 Q-10.4 -6.4 -10.4 -8.6Z',
                '#3b3547',
            )
        },
    },
    torso: {
        size: [34, 40],
        pivot: { x: 20, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-6.4 -2 L-1 -1 L-3 7 L-8.4 16 L-11.4 14.6 Q-10 7 -6.4 -2Z',
                tube(ctx, shade(skin, -0.18), 9),
            )
            line('M-5 1 Q-7 8 -9.6 13.6', shade(skin, -0.46), 0.8)
            shape(
                'M-5.8 -13.4 Q0 -16 5.4 -13.4 Q7.2 -7 6.4 2.4 Q0 4.4 -6.6 2.4 Q-7.4 -7 -5.8 -13.4Z',
                tube(ctx, skin, 8),
            )
            shape('M0.8 -14.6 L5.4 -13.2 L6.8 -5 L4 -3Z', W.white, 0.6)
            shape('M3 -13.8 L1 -15.6 V-12Z M3 -13.8 L6.2 -15.2 V-11.8Z', '#2f2a3a', 0.5)
            shape('M0.4 -14.4 L3.6 -3 L-0.8 -6.6 L-2.4 -10.4Z', shade(skin, -0.34), 0.6)
            disc(-1.4, -8.8, 2, W.white, 0.6)
            disc(-1.4, -8.8, 0.7, W.rose, 0)
            line('M-2 -6.8 L-2.8 -5', W.leaf, 1.1)
            for (const y of [-1.4, 0.8]) disc(4, y, 0.7, W.gold, 0)
            line('M-4.8 -11.4 Q-5.4 -6 -5 -1', shade(skin, 0.36), 0.9)
        },
    },
}

const mother: WeddingLook = {
    girth: 1.04,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: W.white,
        glove: W.skin,
        cloth: skin,
        hem: shade(skin, -0.34),
        shoe: shade(skin, -0.42),
        flare: 0.9,
        stocking: '#d8b295',
    }),
    head: {
        size: [44, 42],
        pivot: { x: 23, y: 31 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            disc(-6.6, -2.4, 3.6, '#c0b4c2')
            face(pen)
            shape('M-5 1 Q-7.6 -10 0 -10.6 Q7 -10.8 6.6 -7 Q1 -8 -2.4 -4.6 L-3 1Z', '#c0b4c2')
            line('M-4.4 -4 Q-3 -8 1 -8.8', '#efe6ee', 0.9)
            line('M4 1.6 Q5.4 0.6 6.6 1.6', '#a02c3c', 1.3)
            line('M2.6 -6 L6 -5', '#8d8090', 1.1)
            disc(-3.6, 1.6, 1.2, W.white, 0.5)
            shape('M-5 -12.6 Q-7 -25 -17 -27 Q-13 -20 -9.4 -12Z', W.white, 0.8)
            shape('M-3 -13 Q-1.4 -25 -8.6 -30 Q-9 -21 -7 -12.6Z', W.rose, 0.8)
            line('M-7 -14 Q-10 -21 -14.4 -25 M-5 -14 Q-5 -22 -7.6 -27', W.laceDark, 0.7)
            shape('M-6 -9.6 Q-6 -15.6 1.4 -15.4 Q8 -15 8 -9Z', skin)
            shape(
                'M-14.6 -11.6 Q-4 -13.6 6 -10.4 Q13.4 -9 15 -5.4 Q6 -7.4 -3 -8 Q-12 -7.6 -14.6 -11.6Z',
                skin,
            )
            line('M-11 -10.8 Q0 -11.4 11 -7.8', shade(skin, 0.4), 0.9)
            disc(-3.4, -12, 2.6, W.white, 0.6)
            disc(-3.4, -12, 0.9, W.gold, 0)
        },
    },
    torso: {
        size: [32, 34],
        pivot: { x: 16, y: 19 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-6 -4 H6 Q8.6 3 7.4 9 Q0 11 -7.4 9 Q-8.4 3 -6 -4Z',
                tube(ctx, shade(skin, -0.14), 8),
            )
            shape(
                'M-6.2 -13 Q0 -16.2 6 -13 Q9 -7 7 -2 L8 3 Q0 5.4 -8 3 L-6.6 -2 Q-9 -7 -6.2 -13Z',
                tube(ctx, skin, 8),
            )
            line('M3 -11 Q4.6 -4 3.6 3.4', shade(skin, -0.42), 0.9)
            for (const y of [-7, -3.6, -0.2]) disc(5.2, y, 0.8, W.goldHi, 0)
            line('M-7.4 1.6 Q0 4 7.6 1.6', W.white, 1.3)
            for (const [x, y] of [
                [-3.4, -12.4],
                [-1.2, -11.4],
                [1.2, -11.2],
                [3.4, -11.8],
                [5.2, -12.8],
            ] as const)
                disc(x, y, 1.3, W.white, 0.5)
        },
    },
    gear: {
        size: [24, 26],
        pivot: { x: 13, y: 5 },
        at: { x: -8, y: -4 },
        draw({ shape, line, disc }) {
            line('M3 -2 Q-6 -2 -5 8', W.ink, 2)
            line('M3 -2 Q-6 -2 -5 8', W.goldHi, 0.9)
            shape('M-10.4 7 H1.4 L2.6 16.4 H-11.4Z', W.gold)
            shape('M-10.4 7 H1.4 L-1 11.4 H-8Z', W.goldDark, 0.7)
            line('M-9.6 14.8 H1', W.goldHi, 0.9)
            disc(-4.5, 11.2, 1.2, W.white, 0.6)
        },
    },
}

const ex: WeddingLook = {
    girth: 0.98,
    outfit: (skin) => ({
        ...suit(skin, '#41557f', '#7f95bf'),
        cuff: shade(skin, -0.4),
        shoe: '#2a2530',
    }),
    head: {
        size: [36, 34],
        pivot: { x: 15, y: 24 },
        draw(pen) {
            const { skin, shape, line } = pen
            face(pen)
            line('M-1 2.8 Q2.6 5 6 2.6', '#b98f78', 1.8)
            shape(
                'M-5 2.4 Q-9 -13 -2 -13.4 Q2 -18.6 10 -17 Q14.4 -14.4 11.4 -9.6 Q7 -7 3 -8.2 Q-1.4 -8.6 -3 -3 L-3.2 1.6Z',
                '#2f242d',
            )
            line(
                'M-4.6 -6 Q-3 -11.4 2 -12.6 Q6 -15.4 10 -14 M-1.4 -8.8 Q3 -11.6 8.6 -10.6',
                '#77616f',
                0.9,
            )
            shape('M-5.4 -8 Q0 -10.2 7 -8 L7.2 -5.8 Q1 -7.6 -5.2 -5.4Z', skin, 0.7)
            shape('M1.4 -5.4 H8 V-2.4 Q4.4 -0.8 1.6 -2.8Z', '#17131b', 0.6)
            line('M1.6 -4.6 L-4 -4.4', W.ink, 1)
            line('M3 -4.2 L4.4 -4.4', '#ffffff', 0.8)
            line('M4 1.8 L6.6 1.2', '#8d4638', 0.9)
        },
    },
    torso: {
        size: [30, 32],
        pivot: { x: 15, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M0 -14.6 L5.4 -13 L6.4 3 H0Z', '#f1ece7', 0.7)
            shape(
                'M-6.6 -13.2 Q-1 -15.6 1.6 -14 L4.2 -4 L2.6 3.4 Q-3 4.8 -7 3.4 Q-8 -6 -6.6 -13.2Z',
                tube(ctx, skin, 8),
            )
            shape('M1.6 -14.4 L4.6 -9.4 L1.8 -6.4 L-1 -10.6Z', shade(skin, -0.38), 0.7)
            line('M4 -4 L2.6 2.8', W.silver, 1)
            line('M-4.6 -4 L-0.8 -5.4', W.silver, 1.1)
            for (const [x, y] of [
                [-4.6, -12.6],
                [-2.4, -13.2],
                [-5.4, -10.6],
            ] as const)
                disc(x, y, 0.6, W.silver, 0)
            line('M-7 2.2 H6.4', '#2a2530', 2)
            disc(4.6, 2.2, 1, W.silver, 0.5)
            line('M-5.8 -8 Q-6.4 -3 -5.8 0.6', shade(skin, 0.36), 0.9)
        },
    },
}

export const WEDDING_LOOKS = [
    resizeLook(bride, 0.84, 0.82),
    resizeLook(groom, 0.85, 0.93),
    resizeLook(mother, 0.84, 0.9, 0.9),
    resizeLook(ex, 0.92, 0.98),
]

function suit(skin: string, cloth: string, hem: string): Outfit {
    return { sleeve: skin, cuff: W.white, glove: W.skin, cloth, hem, shoe: '#231e2a', flare: 0 }
}

function face({ shape, disc }: LookPen) {
    shape(
        'M-4.6 -4 Q-4.6 -10 1 -10 Q6.6 -10 6.4 -3.6 L8.2 -0.8 L6.4 0 Q6.2 5 1.2 5.2 Q-4.6 4 -4.6 -4Z',
        W.skin,
    )
    disc(4.6, -3.8, 0.95, W.ink, 0)
}
