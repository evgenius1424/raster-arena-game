import { hGradient, rgba, shade, vGradient } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { C } from './palette'

export interface Body {
    kind: 'king' | 'mermaid' | 'shark' | 'crab'
    tone: string
    cloth: string
    trim: string
    hand: string
}

interface CoralLook extends LookDraw {
    body(skin: string): Body
}

const HAIR = '#b9763f'
const HAIR_HI = '#eebf80'
const HAIR_DARK = '#5e3324'
const BRONZE = '#b08a4c'
const SILVER = '#dfe5dc'
const SILVER_DARK = '#7d949b'

const poseidon: CoralLook = {
    girth: 0.94,
    body: (skin) => ({ kind: 'king', tone: C.skin, cloth: skin, trim: C.gold, hand: C.skin }),
    head: {
        size: [36, 44],
        pivot: { x: 19, y: 26 },
        draw(pen) {
            const { ctx, shape, line, disc } = pen
            const foam = vGradient(ctx, -10, 14, [
                [0, '#f6f6ea'],
                [0.5, SILVER],
                [1, SILVER_DARK],
            ])
            shape('M-1 -10Q-8 -10 -8.6 -3Q-11.6 -1 -10 2.6Q-12.4 5 -9.4 7.8Q-5 8 -3 3L0 -4Z', foam)
            line('M-4 -7Q-7.4 -4 -7 0Q-8.6 2 -7.6 5.6', '#8dbcc8', 0.7)
            face(pen, C.skin)
            shape(
                'M-3 -4Q-.6 -1.4 2.2 -2.4L5.4 -2.6Q7.8 .6 6.4 4Q8 7 5.4 9.4Q6.6 12.6 3.6 15.4Q3.6 13 1.8 13.4Q1.6 16 -.6 16.4Q.4 13 -1.4 11Q-3.8 8.6 -3 5Q-4.8 1 -3 -4Z',
                foam,
            )
            line(
                'M-1.4 -1Q-2.6 3 -.4 6Q1.2 9 .4 14M1 -.8Q0 3 2.2 6.4Q3.4 9.6 2.8 13M3.6 -.8Q5.4 2.4 4 5.4Q5.2 8.4 4.4 12',
                '#8dbcc8',
                0.7,
            )
            shape('M1.4 -3.1Q4 -4.2 7.2 -1.4Q4.6 -1.2 2 -1.7Z', '#f6f6ea', 0.5)
            line('M1.4 -7L5.4 -5.9', SILVER_DARK, 1.7)
            line('M1.6 -7.3L5 -6.4', '#f6f6ea', 0.8)
            shape(
                'M-7 -8.2L-8.4 -14.6L-5.4 -11.6L-4.6 -17.4L-2 -11.8L.6 -20.4L2.6 -11.8L5.4 -17.2L5.6 -11.4L8.4 -14L7 -8.4Q0 -6.6 -7 -8.2Z',
                vGradient(ctx, -20, -7, [
                    [0, C.goldHi],
                    [0.5, C.gold],
                    [1, C.goldDark],
                ]),
            )
            line('M-6.6 -9.8Q0 -8.2 6.8 -10', C.goldHi, 0.7)
            line('M-6.4 -8.6Q0 -7 6.8 -8.8', C.goldDark, 0.6)
            line('M.6 -18V-12.4M-4.4 -15.6L-3.6 -11.6M5 -15.4L4.4 -11.6', C.goldHi, 0.5)
            disc(1, -10.2, 1.1, '#4f9c9c', 0.4)
        },
    },
    torso: {
        size: [26, 30],
        pivot: { x: 13, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5.6 -13.4Q0 -16 5.6 -13.4Q8 -8 5.8 -3L5.6 1H-5.6L-5.8 -3Q-7.6 -8 -5.6 -13.4Z',
                tube(ctx, C.skin, 7),
            )
            line(
                'M1 -9Q3.6 -6.8 6.4 -9M3.6 -7V-1.6M1.6 -5H5.8M1.8 -2.8H5.6',
                shade(C.skin, -0.34),
                0.7,
            )
            shape(
                'M-6 -13Q-2 -15.6 1 -14.6L6.2 -4L6.2 1.4H-6L-5.8 -3Q-7.6 -8 -6 -13Z',
                tube(ctx, skin, 7),
            )
            line(
                'M-4 -12Q-1 -6 4.6 -1M-5.4 -9Q-3 -4 1.4 0M-2 -13.4Q1 -8 5.6 -3.6',
                shade(skin, -0.4),
                0.7,
            )
            line('M-4.8 -11Q-2 -5.4 3 -.8', shade(skin, 0.3), 0.5)
            line('M1 -14.4L6 -4', C.gold, 1.3)
            shape('M-6.2 -1.4Q0 .4 6.2 -1.4L6.6 2Q0 4 -6.6 2Z', C.gold, 0.7)
            disc(3, 0.8, 2, C.gold, 0.6)
            line('M3 2.2V-.4M2 -.6Q2 .8 3 .8Q4 .8 4 -.6', C.goldDark, 0.5)
            shape(
                'M-6.4 1.6Q0 3.6 6.4 1.6L7.4 6.4L3.6 5L.6 7.6L-3 5.2L-7.4 6.8Z',
                tube(ctx, skin, 8),
            )
            shape('M-6.8 -13.4Q-4 -16.6 -.4 -14.2L-1.8 -10.4Q-4.6 -11.8 -7.4 -9.8Z', C.gold, 0.6)
            line('M-6 -12.4Q-4 -14.4 -1.6 -13M-6.4 -11Q-4.4 -12.6 -2 -11.6', C.goldDark, 0.6)
        },
    },
    gear: {
        size: [34, 40],
        pivot: { x: 24, y: 4 },
        at: { x: -2.4, y: -12.4 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-3 -1.6Q2 -2.6 4.6 0L6 20Q3.6 25 .8 21.6Q-1.6 27 -4.6 22.6Q-8 28 -10.6 22.4Q-15 26 -17 20.6Q-7 11 -3 -1.6Z',
                hGradient(ctx, -16, 6, [
                    [0, shade(skin, 0.05)],
                    [0.5, shade(skin, -0.44)],
                    [1, shade(skin, -0.24)],
                ]),
            )
            line(
                'M-1.4 2Q-3.6 13 -10 20M1.6 2Q1 13 -4 20.6M3.6 3Q4 12 1.6 19.6',
                shade(skin, -0.6),
                0.8,
            )
            line(
                'M-15.8 20.8Q-13 23.4 -10.8 20.4Q-8 25.6 -4.8 20.6Q-1.8 24.8 .8 19.6Q3.4 22.6 5.4 19',
                C.foam,
                1.3,
            )
        },
    },
}

const mermaid: CoralLook = {
    girth: 0.92,
    body: (skin) => ({ kind: 'mermaid', tone: skin, cloth: skin, trim: C.goldHi, hand: C.skinSea }),
    head: {
        size: [30, 32],
        pivot: { x: 15, y: 25 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape('M-1 1.8Q-8.4 1.4 -8 -7L1 -9.4L0 -2Z', HAIR_DARK)
            shape(
                'M-3.2 .8Q-4.8 -9 .4 -9.6Q4.6 -9.4 4.6 -5.8L5.8 -3.9L4.7 -3.2Q4.6 -.2 1.8 .9Z',
                hGradient(ctx, -4, 6, [
                    [0, shade(C.skinSea, -0.2)],
                    [0.55, C.skinSea],
                    [1, shade(C.skinSea, 0.2)],
                ]),
                0.8,
            )
            line('M2.2 -7.6Q3.4 -8.2 4.6 -7.6', HAIR_DARK, 0.6)
            disc(3.3, -5.4, 0.75, '#1c5a62', 0)
            line('M1.8 -5.8Q3 -6.9 4.5 -6.2M1.8 -5.8L1 -6.3', C.ink, 0.55)
            line('M3.2 -1.9Q4 -1.4 4.7 -2', '#b3524e', 0.75)
            disc(1.7, -3.4, 0.9, rgba('#e59a86', 0.6), 0)
            shape(
                'M5.4 -8Q5.6 -13.4 -.4 -14Q-7.8 -14.2 -9.2 -7.6Q-10.2 -2.2 -5.4 2Q-4.6 -2.4 -2 -5Q-.6 -8.8 5.4 -8Z',
                tube(ctx, HAIR, 8),
                0.8,
            )
            line('M3.8 -10.4Q-2.6 -12 -5.6 -7Q-7.4 -3.4 -5.8 .2', HAIR_HI, 0.8)
            line('M2 -9Q-3 -9.4 -4.4 -5.4M-7.6 -8Q-8.8 -4 -7 -1.4', HAIR_DARK, 0.6)
            shape('M-3 -4.8L-7 -7.4L-6.2 -4.6L-7.6 -2.6L-3.4 -2.2Q-2.4 -3.4 -3 -4.8Z', skin, 0.5)
            line('M-3.6 -4.2L-6 -6M-3.6 -3.2L-6.4 -3', shade(skin, 0.45), 0.45)
            line('M-7.6 -11.2Q-1 -15 5.6 -9.6', C.goldDark, 1.9)
            line('M-7.6 -11.4Q-1 -15.2 5.6 -9.8', C.goldHi, 0.9)
            shape('M.4 -12.8Q.2 -15.4 2.4 -17.4Q4 -14.8 3.2 -11.4Z', C.gold, 0.6)
            disc(2.1, -13.2, 0.9, C.pearl, 0.4)
            for (const [x, y] of [
                [-2.4, -13.6],
                [-5.2, -12.8],
                [4.8, -10.6],
            ] as const)
                disc(x, y, 0.75, C.pearl, 0.4)
        },
    },
    hair: {
        size: [20, 21],
        pivot: { x: 11, y: 4 },
        at: { x: -4.6, y: -4 },
        draw({ ctx, shape, line }) {
            shape(
                'M-3 -2Q1 -3.4 3.4 0Q5.6 4 3 8Q5 11 2.6 14L-5 13.6Q-8.6 10 -6 6Q-7.6 2 -3 -2Z',
                tube(ctx, HAIR, 6),
            )
            line('M-2.4 0Q-5.4 4 -3.6 7.6Q-5.6 10 -3.4 12.8', HAIR_HI, 0.9)
            line('M1 0Q2.4 4 .4 8Q2 10.6 .2 13', HAIR_DARK, 0.7)
        },
    },
    hairTip: {
        size: [21, 19],
        pivot: { x: 12, y: 3 },
        at: { x: -1.2, y: 12.4 },
        draw({ ctx, shape, line }) {
            shape(
                'M-4.4 -1.6H4Q6.4 2.6 3.6 6Q3.8 10 -.6 9.4Q-2 14 -7.6 11.6Q-5 9.6 -6.8 6Q-7.6 2 -4.4 -1.6Z',
                tube(ctx, HAIR, 6),
            )
            line('M-2.6 0Q-5 3.6 -3.2 6.4Q-4 9 -5.4 10.4', HAIR_HI, 0.9)
            line('M1 0Q2.4 3.6 .2 7.4', HAIR_DARK, 0.7)
        },
    },
    torso: {
        size: [26, 28],
        pivot: { x: 13, y: 18 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-4.4 -13Q0 -15.6 4 -13L4.6 -6L3.4 -2H-3.4L-4.2 -6Z', tube(ctx, C.skinSea, 6))
            shape(
                'M-4.6 -10.6Q-1.6 -9 0 -10.6Q3 -9.2 5.4 -10.4Q6.8 -7 3.8 -5.2L3.4 -3Q0 -1.6 -3.4 -3L-3.8 -5.2Z',
                tube(ctx, skin, 7),
            )
            line('M1.2 -9.6L2.8 -5.8M3.8 -9.6L3.2 -6M-3 -9.4L-1.4 -5.6', shade(skin, 0.45), 0.7)
            shape('M-4 -2.4Q0 -.8 4 -2.4L5.6 3.6Q0 7.2 -5.6 3.6Z', tube(ctx, skin, 7))
            for (const [x, y] of [
                [-3, 0],
                [0, 0.6],
                [2, 0],
                [-3.6, 2.4],
                [-1, 3],
                [1.8, 2.6],
            ] as const)
                line(`M${x - 0.6} ${y}q1.2 1.9 2.4 0`, shade(skin, -0.34), 0.6)
            line('M-4.2 -2.2Q0 -.4 4.2 -2.2', C.pearl, 1.5)
            line('M-2.8 -13Q1 -10.6 3.6 -12.8', C.pearl, 1.2)
            disc(1.6, -11.2, 1.2, C.gold, 0.5)
        },
    },
    gear: {
        size: [30, 28],
        pivot: { x: 23, y: 7 },
        at: { x: -3, y: -3 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M1 -3Q4 0 2.6 5Q-3 7 -6 13Q-8 10 -12 11.6Q-12 7 -16.4 5.6Q-13 2 -15 -2Q-7 -1 1 -3Z',
                hGradient(ctx, -16, 3, [
                    [0, shade(skin, 0.5)],
                    [0.6, shade(skin, 0.1)],
                    [1, shade(skin, -0.3)],
                ]),
            )
            line(
                'M0 0Q-7 .4 -13 -.6M0 1.6Q-7 3 -14 5.4M.6 3Q-6 5.6 -10.8 10M1.4 4Q-3.6 7 -6 11',
                shade(skin, -0.32),
                0.7,
            )
        },
    },
}

const shark: CoralLook = {
    girth: 1.12,
    body: (skin) => ({ kind: 'shark', tone: skin, cloth: '#3d312d', trim: BRONZE, hand: skin }),
    head: {
        size: [42, 32],
        pivot: { x: 17, y: 22 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-3 -10.6Q-6 -18 -13.4 -19.6Q-10.8 -13 -9 -6Z', tube(ctx, shade(skin, -0.2), 9))
            line(
                'M-11.6 -18Q-7.4 -14 -6 -9M-10.6 -15.4Q-8.4 -12 -7.6 -8.6',
                shade(skin, -0.45),
                0.6,
            )
            shape(
                'M-7.8 3.4Q-10.6 -5.6 -4 -11Q3 -14.8 11 -11.4Q17.4 -8.8 21.4 -5.4Q16 -4.2 11 -4L7 3.6Q0 6.4 -7.8 3.4Z',
                vGradient(ctx, -13, 4, [
                    [0, shade(skin, 0.18)],
                    [0.45, skin],
                    [1, shade(skin, -0.38)],
                ]),
            )
            shape(
                'M21 -5.4Q14 -6 9 -4.8Q3 -3 -.6 -.6Q-4 1.6 -3.8 4.2Q2 6 7.4 4.2Q12 3.4 14.6 .4L11.4 -2.8Q17 -3.4 21 -5.4Z',
                '#d5dcd2',
                0.7,
            )
            line('M5 -1.4Q9 .2 13 -1.4Q16 -2.8 19 -4', C.ink, 1)
            line('M4 -2.4Q4.2 -1.4 5.4 -1.2', C.ink, 0.8)
            line('M6.4 .8Q9.6 2 12.6 .4', '#a9b6b0', 0.6)
            disc(7, -6.9, 1.6, '#f0ebdf', 0.6)
            disc(7.6, -6.8, 0.95, '#0d2438', 0)
            disc(7.9, -7.2, 0.35, '#ffffff', 0)
            shape('M4 -9.4Q7.4 -10.4 10.4 -8.2Q7 -9 4.4 -8.2Z', shade(skin, -0.35), 0.4)
            line(
                'M-5.6 -5.4Q-4 -2.8 -5 .4M-3.6 -6Q-2 -3.4 -3 -.4M-1.6 -6.2Q-.2 -4 -1 -1.4M.4 -6Q1.6 -4.4 .9 -2.6',
                shade(skin, -0.58),
                0.8,
            )
            line('M-2 -11Q5 -13 11.6 -10', shade(skin, 0.5), 0.7)
            line('M11 -10.4L12.6 -7M13 -9.8L13.8 -7.6M-1 -9.4L3 -8.2', shade(skin, -0.42), 0.6)
            disc(17.6, -7, 0.45, C.ink, 0)
        },
    },
    torso: {
        size: [30, 32],
        pivot: { x: 14, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-6.6 -13.2Q0 -17 6.6 -13Q10 -6 7.4 1.6Q0 5.6 -6.8 1.6Q-9 -6 -6.6 -13.2Z',
                tube(ctx, skin, 9),
            )
            shape('M2 -14.6Q5.6 -14.4 6.6 -13Q9.8 -6 7.4 1.6L3.6 3Q-.6 -5 2 -14.6Z', C.belly, 0.6)
            line('M3.6 -8.6Q6 -7.8 8 -8.8M3 -4.4Q5.6 -3.4 8 -4.4', '#b8c9cf', 0.8)
            line('M5.4 -13.6L-7 -1.6M-6.4 -11L6.4 -1', C.ink, 3.2)
            line('M5.4 -13.6L-7 -1.6M-6.4 -11L6.4 -1', '#6b4b38', 1.9)
            shape('M-7.8 -13Q-4.6 -17 -.6 -14.4L-2 -10Q-5.2 -11.6 -8.6 -8.8Z', BRONZE, 0.7)
            line('M-7 -11.6Q-4.6 -14 -1.6 -12.6', C.goldHi, 0.6)
            shape('M-7.2 .2Q0 3.6 7.6 .2L7.8 3Q0 6.4 -7.4 3Z', C.wood, 0.7)
            shape('M1.4 1.2H5.2V5H1.4Z', C.gold, 0.6)
            disc(-0.4, -6.4, 2.3, BRONZE, 0.6)
            line('M-.4 -7.8V-4.8M-1.4 -7.4Q-1.4 -6 -.4 -6Q.6 -6 .6 -7.4', C.goldDark, 0.6)
        },
    },
    gear: {
        size: [34, 36],
        pivot: { x: 25, y: 14 },
        at: { x: -5, y: -6 },
        draw({ ctx, skin, shape, line }) {
            shape('M2 -8Q-5 -13 -12 -11.6Q-7 -6 -5.6 2L2 3Z', tube(ctx, shade(skin, -0.12), 10))
            line('M0 -6.6Q-4.6 -9.6 -8.8 -10', shade(skin, 0.4), 0.8)
            shape(
                'M3 2Q2 10 -8 12.4Q-10 19 -17 20.4Q-14.6 14.6 -16 10.6Q-21 7 -22.4 .6Q-14 1.6 -10.4 6Q-3 5 -2 0Z',
                hGradient(ctx, -20, 3, [
                    [0, shade(skin, 0.16)],
                    [0.6, skin],
                    [1, shade(skin, -0.35)],
                ]),
            )
            line('M-19.6 2.6Q-15 4.6 -12.6 8M-14.6 17.6Q-12.6 14 -11 11', shade(skin, -0.4), 0.8)
        },
    },
}

const crab: CoralLook = {
    girth: 0.84,
    body: (skin) => ({ kind: 'crab', tone: skin, cloth: skin, trim: C.belly, hand: skin }),
    head: {
        size: [40, 34],
        pivot: { x: 20, y: 25 },
        draw({ ctx, skin, shape, line, disc }) {
            for (const [x, tip] of [
                [0.6, -0.4],
                [7, 8.6],
            ] as const) {
                line(`M${x} -9L${tip} -13.6`, C.ink, 3.4)
                line(`M${x} -9L${tip} -13.6`, shade(skin, -0.1), 1.9)
                disc(tip, -14.8, 2.1, '#0a0f16', 0.7)
                disc(tip + 0.6, -15.4, 0.6, '#f0d48a', 0)
            }
            shape(
                'M-15.6 -1.8L-18.4 -5.4L-13.8 -5.8L-14.8 -10.4L-9.6 -8.8L-8.6 -13.4L-4.2 -10.6L-1.6 -14L1.6 -11L5.6 -13.2L8 -9.8L13 -11L13 -7L17.6 -6.4L15.4 -2.4Q12 3.6 2 4.4Q-10 4.2 -15.6 -1.8Z',
                vGradient(ctx, -13, 4, [
                    [0, shade(skin, 0.26)],
                    [0.45, skin],
                    [1, shade(skin, -0.45)],
                ]),
            )
            line('M-11 -5.6Q-4 -9 2.6 -8.4T12.4 -5.6', shade(skin, 0.5), 0.8)
            line(
                'M-12.6 -2.6Q-6 -5.6 -1.4 -4.6M-7 -8Q-5.6 -4 -8.6 .8M-2.6 -8.8Q-3 -6 -1.4 -4.4',
                shade(skin, -0.45),
                0.8,
            )
            for (const [x, y, r] of [
                [-10, -4, 0.8],
                [-5.4, -6.4, 0.6],
                [-9.4, -0.8, 0.5],
                [-5, -1.4, 0.7],
                [9.6, -7.4, 0.6],
            ] as const)
                disc(x, y, r, shade(skin, 0.45), 0)
            shape(
                'M-1 -3.2Q5.6 -4.8 12.6 -3Q11.4 1.6 5.6 2.6Q.4 1.8 -1 -3.2Z',
                shade(skin, 0.3),
                0.6,
            )
            line('M2.4 -1.4Q6 1 9.8 -1.6', C.ink, 0.9)
            line('M5 1.4L5.4 2.6M7.4 1.2L7.6 2.4', shade(skin, -0.45), 0.6)
        },
    },
    torso: {
        size: [28, 28],
        pivot: { x: 14, y: 19 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-7 -13.6Q0 -15.6 7 -13.6Q10 -6 6 1.4Q0 5.6 -6 1.4Q-10 -6 -7 -13.6Z',
                tube(ctx, skin, 9),
            )
            shape(
                'M-1 -13.4Q4 -14 6.6 -12.6Q8.8 -6 5.4 .6Q2 3.2 -1 2.6Q-3 -5 -1 -13.4Z',
                C.sand,
                0.7,
            )
            line(
                'M-1.8 -9.4Q3 -8 7.4 -9.6M-2 -5.6Q3 -4 7.4 -5.8M-1.6 -1.8Q3 -.2 6 -2',
                C.sandDark,
                0.9,
            )
            line('M-5.6 -11Q-7 -6 -4.8 -1', shade(skin, 0.5), 0.8)
            shape(
                'M-8.4 -12.4L-9.6 -16.4L-5.8 -14.6L-4 -18L-1.6 -14.4L-3 -10Q-6 -11 -8.4 -12.4Z',
                shade(skin, -0.16),
                0.7,
            )
        },
    },
    gear: {
        size: [30, 34],
        pivot: { x: 24, y: 12 },
        at: { x: -5, y: -7 },
        draw({ line, skin }) {
            for (const path of [
                'M2 -4Q-6 -10.6 -10.6 -7Q-14 -4 -16.6 1.4',
                'M2 0Q-6 -4 -9.6 0Q-12.6 4 -13.6 9.4',
                'M2 4Q-3.6 2.4 -6.6 6.6Q-8.6 10.6 -8 15.6',
            ]) {
                line(path, C.ink, 4)
                line(path, skin, 2.4)
                line(path, shade(skin, 0.4), 0.6)
            }
        },
    },
}

export const CORAL_LOOK_NAMES = ['Poseidon', 'Mermaid', 'Shark', 'Crab']
export const CORAL_LOOKS = [
    resizeLook(poseidon, 0.93, 0.93),
    mermaid,
    shark,
    resizeLook(crab, 0.92, 0.92),
]

function face({ ctx, shape, disc }: LookPen, tone: string) {
    shape(
        'M-3.4 .8Q-4.8 -9 .4 -9.6Q5 -9.4 4.8 -5.6L6.4 -3.6L4.8 -2.8Q4.6 .4 1.6 1Z',
        hGradient(ctx, -4, 6, [
            [0, shade(tone, -0.24)],
            [0.6, tone],
            [1, shade(tone, 0.2)],
        ]),
    )
    disc(3.4, -5.2, 0.85, C.ink, 0)
}
