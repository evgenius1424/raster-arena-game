import { hGradient, shade } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { W } from './palette'

export interface Outfit {
    sleeve: string
    cuff: string
    hand: string
    cloth: string
    seam: string
    shoe: string
    sole: string
    width: number
    skirt?: string
}

interface WeddingLook extends LookDraw {
    outfit(skin: string): Outfit
}

const bride: WeddingLook = {
    girth: 0.94,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: shade(skin, -0.3),
        hand: W.skinDeep,
        cloth: W.white,
        seam: W.creamDark,
        shoe: W.white,
        sole: skin,
        width: 3.6,
        skirt: W.skinDeep,
    }),
    head: {
        size: [36, 34],
        pivot: { x: 18, y: 24 },
        draw(pen) {
            const { shape, line, disc } = pen
            face(pen, W.skinDeep)
            shape('M-5 2 Q-8.4 -12.6 1 -12.8 Q8 -12.6 6.8 -7.4 Q1 -9.6 -2.6 -4.6 L-3 1Z', '#2d1f2b')
            line('M-5 -5 Q-3.6 -10.4 2.6 -11.2', '#7b5a6d', 0.9)
            shades(pen, W.white, '#40364f')
            shape('M4.2 1.2 Q6.8 0.8 6.4 2.4 Q5 3 4.2 1.2Z', '#c22f55', 0.4)
            disc(-3, 1.9, 1.2, W.gold, 0.5)
        },
    },
    hair: {
        size: [34, 30],
        pivot: { x: 23, y: 12 },
        at: { x: -6, y: -7 },
        draw({ shape, line, disc }) {
            shape('M0 0 Q-8 4 -7 13 L-3 11.4 L-1 15 Q0.6 6 2.4 1Z', W.cream, 0.8)
            shape('M0 0 Q-4 -10 -13 -9.6 Q-17 -2 -12 3 Q-5 4 0 0Z', W.white)
            shape('M0 0 Q0 -10 7 -10 Q9 -4 4.6 0.6 Q2 1.6 0 0Z', W.white)
            line(
                'M-2.6 -1 Q-7 -4.6 -11.4 -5.6 M-3 0.6 Q-8 1 -11 0 M1 -1.4 Q2.6 -6 5.6 -7',
                W.creamDark,
                0.8,
            )
            disc(0, 0, 2.3, W.white)
        },
    },
    hairTip: {
        size: [16, 20],
        pivot: { x: 9, y: 2 },
        at: { x: -4, y: 11 },
        draw({ shape, line }) {
            shape('M-3.4 0 L3 0 Q3.4 7 0 14 L-2.4 11.4 L-5.8 13.4 Q-3.6 6 -3.4 0Z', W.cream, 0.8)
            line('M-0.4 1 Q-0.4 6 -2.4 10.4', W.creamDark, 0.7)
        },
    },
    torso: {
        size: [34, 34],
        pivot: { x: 17, y: 19 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-4.8 -4 H5.2 Q7.8 3 8.6 10.6 Q0 12.8 -8.8 10.6 Q-7.8 3 -4.8 -4Z',
                hGradient(ctx, -9, 9, [
                    [0, '#cbb8c4'],
                    [0.5, W.white],
                    [1, '#ffffff'],
                ]),
            )
            line('M-1 0 Q-2.6 6 -3.6 10.6 M3 0 Q4 5 4.4 10.4', W.creamDark, 0.7)
            shape('M1 -13.6 L5.4 -12.6 L6 -3 H0.6Z', W.white, 0.7)
            shape('M1.6 -14 L4.8 -13.4 L3.8 -9.4Z', W.skinDeep, 0.4)
            shape(
                'M-6 -13 Q-1 -15.6 2.4 -13.6 L4.2 -5.4 L3.4 3.4 Q-2 5.4 -8 3.6 Q-8.4 -6 -6 -13Z',
                tube(ctx, skin, 8),
            )
            shape('M1.6 -14 L4.4 -5.4 L1.2 -7.8 L-0.6 -11.4Z', shade(skin, -0.34), 0.6)
            line('M-6 -10 Q-6.6 -4 -6.4 1.6', shade(skin, 0.4), 0.9)
            line('M-4.4 -0.4 H-0.4', shade(skin, -0.44), 1)
            disc(2.4, -1.6, 0.8, W.goldHi, 0)
        },
    },
}

const groom: WeddingLook = {
    girth: 0.98,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: W.white,
        hand: W.skinPale,
        cloth: shade(skin, -0.12),
        seam: shade(skin, -0.4),
        shoe: W.white,
        sole: W.steelDark,
        width: 3,
    }),
    head: {
        size: [34, 40],
        pivot: { x: 16, y: 30 },
        draw(pen) {
            const { shape, line, disc } = pen
            disc(-2.6, -15, 3.6, '#8a4a28')
            line('M-4.4 -16 Q-2.6 -18 -0.6 -16.4', '#d99a62', 0.9)
            face(pen, W.skinPale)
            shape(
                'M-4.8 -2 L-1.6 -1.4 Q1 0.6 4 0 L7 -0.4 Q8 5 5.6 8 Q2.6 10.4 -0.6 8 Q-4 5 -4.8 -2Z',
                '#8a4a28',
            )
            line('M3.6 1.8 H6.4', '#5b2a1a', 1.1)
            line('M-1.4 3 Q0 6 2.4 7.2', '#c98450', 0.8)
            shape(
                'M-5 -0.6 Q-7 -12.4 0.6 -12.4 Q7.6 -12.4 6.6 -7.6 Q1 -8.6 -2 -5 L-2.8 -1Z',
                '#8a4a28',
            )
            line('M-4.4 -5 Q-3 -9.8 2.4 -10.6 M-3.6 -7.6 L-2.8 -12', '#d99a62', 0.8)
            line('M2.8 -6 L6 -6.2', '#6f381f', 1.2)
        },
    },
    torso: {
        size: [34, 36],
        pivot: { x: 17, y: 21 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-6.6 -13.4 Q0 -16.4 6 -13.4 Q8 -6 7.4 5 Q0 7 -8 5 Q-8.6 -6 -6.6 -13.4Z',
                tube(ctx, skin, 8.4),
            )
            shape('M1 -14.8 L5.8 -13.4 L6 -8.4 L4 -5.4Z', W.white, 0.6)
            shape('M0.4 -14.8 L4.2 -5 L0.4 -7.4 L-2 -11.4Z', shade(skin, -0.3), 0.6)
            line('M4 -5 L3.4 5.4', shade(skin, -0.46), 0.9)
            for (const y of [-2.4, 0.8]) for (const x of [1.4, 5.4]) disc(x, y, 0.7, W.goldHi, 0)
            line('M-5.6 0.6 H-1.6', shade(skin, -0.46), 1)
            line('M-1.6 -7 L-3.4 -12 M-1.6 -7 L-0.2 -11.6 M-1.6 -7 L-5 -10.4', '#e8d3ba', 1.1)
            disc(-1.6, -7.6, 1.7, W.marigold, 0.6)
            line('M-6.2 -10 Q-7 -4 -6.4 2', shade(skin, 0.36), 0.9)
        },
    },
}

const creator: WeddingLook = {
    girth: 0.98,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: W.white,
        hand: W.skinPale,
        cloth: '#4b4260',
        seam: '#8b80a8',
        shoe: skin,
        sole: W.white,
        width: 3.9,
    }),
    head: {
        size: [36, 36],
        pivot: { x: 18, y: 25 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            shape('M-4 -9 Q-10.4 -8 -9.4 0 Q-9 5 -6.4 6.4 Q-2 6.4 -1.6 2Z', '#f0b4cc')
            face(pen, W.skinPale)
            shape(
                'M-4 5.6 Q-8.4 -12.6 1 -12.8 Q8.6 -12.8 7.4 -5.6 L4.8 -6.8 Q2 -8.4 -1.4 -6 Q-2.6 0 -1.4 5Z',
                '#f0b4cc',
            )
            line('M-5 -4 Q-4 -10 1.6 -11 M-3.8 -3 Q-4.2 1 -3.4 4', '#fff0f6', 0.9)
            line('M-4.6 -11 Q0 -16.6 5 -12.4', W.ink, 3.6)
            line('M-4.6 -11 Q0 -16.6 5 -12.4', skin, 2)
            disc(-2.6, -3.4, 3.6, skin)
            disc(-2.6, -3.4, 1.7, shade(skin, -0.4), 0.5)
            line('M-1.4 -0.8 Q1 3.6 5 3.2', W.ink, 1.1)
            disc(5.4, 3, 1, W.ink, 0)
            line('M4.6 1.4 L6.4 0.9', '#c2466a', 0.9)
        },
    },
    torso: {
        size: [34, 34],
        pivot: { x: 17, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-5.4 -6 H5.8 L6.2 4.4 Q0 6 -6.6 4.4Z', '#4b4260')
            shape('M-5 -12 Q0 -15.4 5 -12 L5.6 -1 Q0 0.6 -5.6 -1Z', W.white, 0.8)
            for (const [y, half] of [
                [-11.4, 6.4],
                [-7.2, 7.2],
                [-3, 7],
            ] as const)
                shape(
                    `M${-half} ${y - 2} Q${-half - 1.4} ${y} ${-half} ${y + 2.2} H1.4 Q3 ${y} 1.4 ${y - 2}Z`,
                    tube(ctx, skin, 8),
                )
            line('M-5.8 -12 H-1 M-6.4 -7.8 H-1 M-6.2 -3.6 H-1', shade(skin, 0.44), 0.9)
            line('M3 -13 Q5.8 -8 4.6 -4.4', W.ink, 0.9)
            shape('M3 -4.6 H7 V-0.4 H3Z', W.gold, 0.6)
            disc(5, -2.5, 0.8, W.white, 0)
            line('M-6.2 2 H6', W.goldHi, 1)
        },
    },
    gear: {
        size: [30, 44],
        pivot: { x: 15, y: 38 },
        at: { x: -6, y: -3 },
        draw({ line }) {
            line('M2 4 L-3 -14', W.ink, 3)
            line('M2 4 L-3 -14', W.steelDark, 1.4)
            const ring = 'M-4 -33 A8.6 8.6 0 1 0 -3.9 -33'
            line(ring, W.ink, 5.4)
            line(ring, '#ffe9d0', 3.4)
            line(ring, '#ffffff', 1.3)
            line('M-4 -28.6 V-20.4', W.ink, 5.4)
            line('M-4 -28 V-21', '#6a6fd0', 3)
        },
    },
}

const ex: WeddingLook = {
    girth: 1.04,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: shade(skin, -0.26),
        hand: W.skin,
        cloth: '#8ea9cc',
        seam: '#dbe8f6',
        shoe: '#2f2939',
        sole: W.white,
        width: 3.7,
    }),
    head: {
        size: [40, 34],
        pivot: { x: 19, y: 24 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape('M-3.6 -7 Q-8.6 -4 -8.4 3.4 L-10 7.4 L-4.4 6.4 L-1.8 1Z', '#e3c27c')
            line('M-5.6 -3 Q-7 1 -7.2 5', '#fff0c0', 0.8)
            face(pen, W.skin)
            shades(pen, '#241d2c', '#5a4a72')
            line('M3.8 2 Q5.2 1 6.6 1.8', '#8d4638', 0.9)
            line('M1.6 4 Q3.6 5 5.4 3.8', '#b98a62', 1.1)
            shape('M-6 -7.6 L-4.6 -15.6 Q1 -17.6 6.4 -15.4 L7.6 -7.4Z', tube(ctx, skin, 8))
            shape('M-6.2 -9.4 Q1 -11 7.6 -9.2 L12 -4.4 Q1 -8 -10.4 -4.2Z', shade(skin, -0.14))
            line('M-8 -5.8 Q1 -8.8 9.8 -5.9', shade(skin, 0.36), 0.8)
            line('M-3.4 -14 L-4.2 -10.8', shade(skin, 0.4), 0.9)
            disc(3, -12.4, 1.3, W.marigold, 0.5)
        },
    },
    torso: {
        size: [36, 36],
        pivot: { x: 18, y: 21 },
        draw({ ctx, skin, shape, line }) {
            shape('M-3 -14.6 Q-10.6 -14 -9.4 -7.4 Q-4.6 -5.4 0 -9.4Z', shade(skin, -0.22))
            shape(
                'M-6.8 -12.6 Q0 -16 6 -12.8 Q8.6 -5 8 3.8 Q0 6.2 -8.2 3.8 Q-9 -5 -6.8 -12.6Z',
                tube(ctx, skin, 9),
            )
            shape('M0 0 H7 L7.4 -3 Q4 -5 1 -3Z', shade(skin, -0.2), 0.6)
            line('M-8 3.2 Q0 5.6 7.8 3.2', shade(skin, -0.4), 1.6)
            line('M2.4 -13 V-8.6 M4.6 -12.8 V-9.4', W.white, 0.9)
            line('M-6.4 -13 L6.4 -1.4', W.ink, 2.6)
            line('M-6.4 -13 L6.4 -1.4', '#4b4260', 1.4)
            shape('M-2.4 -9.4 L4.4 -3.8 L1.4 -0.2 L-5.4 -5.8Z', '#332b40', 0.8)
            line('M-1.8 -7.4 L2.8 -3.6', W.steel, 0.7)
            line('M-7 -8 Q-7.6 -3 -7 1', shade(skin, 0.36), 0.9)
        },
    },
    gear: {
        size: [46, 38],
        pivot: { x: 24, y: 28 },
        at: { x: 0, y: 1 },
        draw({ shape, line, disc }) {
            line('M-12 -1 Q-21 -8 -15 -15 Q-10 -19.4 -8 -14', W.ink, 7.4)
            line('M-12 -1 Q-21 -8 -15 -15 Q-10 -19.4 -8 -14', '#ff8fb6', 5.4)
            line('M-14.6 -4 Q-18.6 -8.6 -15 -13.4', W.pinkHi, 1.2)
            shape('M-8.4 -15.4 Q-3.6 -14.6 -4.6 -9.6 Q-7.4 -10 -9.4 -12Z', W.white, 0.8)
            shape('M-5.4 -13 Q-3.4 -11.6 -4.6 -9.6 L-6.6 -10.4Z', W.ink, 0.4)
            disc(-10.4, -16, 0.9, W.ink, 0)
            shape('M-17 1 Q-17 -4.6 0 -4.6 Q17 -4.6 17 1 Q17 7 0 7 Q-17 7 -17 1Z', '#ff8fb6')
            line('M-13 -0.6 Q0 -4.6 13 -0.6', W.pinkHi, 1.4)
            shape('M12 -2 Q19 -8 20.4 -3 Q20 1.6 14 2.6Z', '#ff6fa2')
        },
    },
}

export const WEDDING_LOOKS = [
    resizeLook(bride, 0.88, 0.9),
    resizeLook(groom, 0.86, 0.92),
    resizeLook(creator, 0.86, 0.9, 0.86),
    resizeLook(ex, 0.86, 0.9, 0.9),
]

function shades({ shape, line }: LookPen, frame: string, lens: string) {
    line('M1.4 -4.4 L-3.6 -4', W.ink, 1.9)
    line('M1.4 -4.4 L-3.6 -4', frame, 0.9)
    shape('M0.6 -6 L8.4 -6.6 L7.6 -2.6 Q4 -1.2 1.2 -2.8Z', frame, 0.7)
    shape('M2 -5 L7.2 -5.4 L6.8 -3.2 Q4.4 -2.4 2.4 -3.4Z', lens, 0)
    line('M3 -4.4 L4.4 -4.6', '#ffffff', 0.7)
}

function face({ shape, disc }: LookPen, tone: string) {
    shape(
        'M-4.6 -4 Q-4.6 -10 1 -10 Q6.6 -10 6.4 -3.6 L8.2 -0.8 L6.4 0 Q6.2 5 1.2 5.2 Q-4.6 4 -4.6 -4Z',
        tone,
    )
    disc(4.6, -3.8, 0.95, W.ink, 0)
}
