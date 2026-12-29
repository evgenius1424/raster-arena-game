import { hGradient, rgba, shade, vGradient } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { pepperoni } from './draw'
import { C } from './palette'

export interface Body {
    kind: 'chef' | 'courier' | 'nonna' | 'slice'
    cloth: string
    trim: string
    legs: string
    hand: string
}

interface PizzaLook extends LookDraw {
    body(skin: string): Body
}

const pizzaiolo: PizzaLook = {
    girth: 1,
    body: (skin) => ({ kind: 'chef', cloth: skin, trim: C.flour, legs: '#cfc4b4', hand: C.skin }),
    head: {
        size: [34, 42],
        pivot: { x: 16, y: 32 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            face(pen, C.skin)
            shape('M-3.8 -5.8Q-5 -1.6 -2.4 .4L-1 -2.6L-1.2 -6.2Z', C.hair, 0.7)
            line('M1.4 -6.7Q3.2 -7.7 5 -6.8', C.hair, 1.2)
            shape(
                'M1.6 -2.9Q4 -4.4 5.6 -3.2Q7.6 -3.4 9.6 -5.6Q9.8 -1.8 6.4 -1.5Q4.8 -1.4 4 -2Q2.4 -.6 -.4 -1.8Q-.8 -2.6 -.6 -3.6Q.6 -2.6 1.6 -2.9Z',
                C.hair,
                0.6,
            )
            line('M6.4 -2.5Q8 -2.9 8.8 -4', '#7a5548', 0.5)
            shape(
                'M-5.2 -8.6Q-10.6 -12 -9.4 -17.4Q-8.4 -21.6 -4 -21Q-1.4 -25 3 -23Q8.4 -23.6 8.8 -18.4Q11 -13.4 5.6 -8.8Q0 -7.6 -5.2 -8.6Z',
                hGradient(ctx, -9, 10, [
                    [0, '#c9b9a8'],
                    [0.5, '#f4ead9'],
                    [1, '#fffcf4'],
                ]),
            )
            line(
                'M-4 -20Q-5.4 -15 -3.6 -11.6M2.4 -21.6Q.8 -16 1.8 -11.4M6.8 -18.6Q5 -14.6 5 -11.4',
                '#b7a591',
                0.8,
            )
            shape('M-5.6 -11.2Q0 -9.6 6.4 -11.4L6 -7.2Q0 -5.8 -5.2 -7.2Z', tube(ctx, skin, 7), 0.8)
            line('M-4.6 -10Q0 -8.6 5.4 -10', shade(skin, 0.45), 0.6)
        },
    },
    torso: {
        size: [28, 34],
        pivot: { x: 14, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-6 -13.2Q0 -16.4 6 -13.2Q8.6 -6 7 1.4Q0 4 -6.6 1.4Q-8 -6 -6 -13.2Z',
                tube(ctx, skin, 8),
            )
            line('M-4.6 -11Q-6 -6 -5 -1.6', shade(skin, 0.4), 0.8)
            line('M2.4 -13.4Q3.8 -8 3 -3.4', shade(skin, -0.42), 0.8)
            for (const y of [-10.6, -7.6]) {
                disc(4.8, y, 0.85, C.flour, 0.5)
                disc(1.4, y + 0.2, 0.85, C.flour, 0.5)
            }
            shape(
                'M-7 -3Q0 -.8 7.4 -3.2L8.2 9.6Q4 12.4 .4 10.6Q-3.6 12.6 -7.8 9.8Z',
                hGradient(ctx, -8, 8, [
                    [0, '#c4b29b'],
                    [0.5, C.linen],
                    [1, '#fffaf0'],
                ]),
            )
            line('M-7.4 8.4Q-3.6 11 .4 9.2Q4 11 7.8 8.2', skin, 1.6)
            shape('M-7.2 -4Q0 -1.8 7.6 -4.2L7.5 -1.4Q0 .8 -7.2 -1.2Z', shade(skin, -0.2), 0.7)
            line('M-3 1Q-3.8 6 -3 9.8M3.8 0Q4.6 5 4 9.8', '#b7a591', 0.7)
            shape('M-.4 3Q3 4.2 6.6 2.8L6.4 6.4Q3 7.6 -.2 6.6Z', '#efe2cb', 0.6)
            shape('M-5.4 3Q-3.6 1.6 -2.6 3.4Q-2 5.4 -3.8 5.4Q-6 5 -5.4 3Z', '#cf4a2c', 0)
            disc(-2, 7.4, 0.7, '#cf4a2c', 0)
            disc(6, 0, 0.6, '#cf4a2c', 0)
            shape(
                'M-4.8 -13.8Q0 -11 5 -13.8L4.4 -11.2Q2.6 -9.8 1.4 -10L.6 -7L-1.4 -10.2Q-3.6 -10.4 -4.8 -13.8Z',
                C.flour,
                0.7,
            )
        },
    },
}

const courier: PizzaLook = {
    girth: 0.94,
    body: (skin) => ({ kind: 'courier', cloth: skin, trim: skin, legs: '#4c4650', hand: C.skin }),
    head: {
        size: [30, 30],
        pivot: { x: 14, y: 22 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            face(pen, C.skin)
            line('M3.2 -1.9Q4.2 -1.4 5 -2.2', '#7c3b2e', 0.8)
            shape(
                'M5.4 -6.4L6.6 -9Q6.2 -15.6 -1 -15.8Q-9.2 -15.6 -9.4 -7.4Q-9.4 -1.6 -5.4 .8Q-2.6 1.4 -1.4 -.6Q-.8 -4 .4 -6.4Z',
                vGradient(ctx, -16, 1, [
                    [0, shade(skin, 0.3)],
                    [0.4, skin],
                    [1, shade(skin, -0.4)],
                ]),
            )
            shape('M-2.4 -15.7Q1 -15.9 3 -14.5L1.2 -6.6H-1.4Q-3.6 -11 -5.6 -15Z', C.flour, 0.5)
            line('M-7.6 -8Q-7.4 -12.6 -4.6 -14', shade(skin, 0.6), 1)
            shape(
                'M.2 -6.2L2 -11Q5 -12.6 7.4 -10.2Q9 -7.6 8.4 -4.4Q4.4 -4 .2 -6.2Z',
                hGradient(ctx, 0, 9, [
                    [0, '#2a3440'],
                    [0.6, '#4f7488'],
                    [1, '#b9e0e4'],
                ]),
                0.8,
            )
            line('M3.4 -10.2L2.4 -6.8M5 -10.4L4.4 -6.6', '#e6f7f6', 0.7)
            disc(0.4, -8, 1.5, C.brass, 0.6)
            line('M-3 -.2Q-.4 1.8 2.4 .2', C.ink, 1)
        },
    },
    torso: {
        size: [28, 28],
        pivot: { x: 14, y: 19 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-5.2 -13.4Q0 -16 5.4 -13.2Q7.8 -7 6.2 1.6Q0 3.8 -5.8 1.6Q-7.2 -7 -5.2 -13.4Z',
                tube(ctx, skin, 7),
            )
            shape('M-6.4 -7Q0 -5.4 7 -7.2L6.9 -3.4Q0 -1.8 -6.4 -3.4Z', C.flour, 0.6)
            line('M-6 -5.2Q0 -3.6 6.8 -5.4', '#b9c3c4', 1)
            line('M2.6 -14.4Q3.8 -7 3 2', C.ink, 0.9)
            line('M-4 -11.6Q-4.8 -9.6 -4.8 -8', shade(skin, 0.5), 0.8)
            line('M-4.6 -13.4Q-2.4 -7 -5.6 -.6', '#3a3238', 2)
            line('M-4.6 -13.4Q-2.4 -7 -5.6 -.6', '#7d727a', 0.7)
            shape('M-5.8 -.4Q0 1.8 6.4 -.4L6 2.8Q0 4.8 -5.8 2.8Z', shade(skin, -0.45), 0.7)
            shape('M-3.6 -14.6Q1 -12 4.6 -14.2L5 -11.8Q1 -10 -3.8 -12Z', shade(skin, -0.3), 0.7)
        },
    },
    gear: {
        size: [28, 32],
        pivot: { x: 23, y: 10 },
        at: { x: -4.2, y: -9 },
        draw({ ctx, skin, shape, line }) {
            shape('M-18.4 -6.4L-15.6 -8.8H1.4V13.4L-1 15.4H-18.4Z', shade(skin, -0.5))
            shape(
                'M-18.4 -6.4H-1V15.4H-18.4Z',
                vGradient(ctx, -7, 16, [
                    [0, shade(skin, 0.12)],
                    [1, shade(skin, -0.24)],
                ]),
                0.9,
            )
            shape('M-18.4 -6.4L-15.6 -8.8H1.4L-1 -6.4Z', shade(skin, 0.4), 0.7)
            line('M-18 -2.6H-1.2', shade(skin, -0.5), 0.8)
            line('M-17.6 12.4H-1.4', C.flour, 1.4)
            shape('M-15.8 .4Q-9.6 -2.4 -3.6 .4L-9.8 11.2Z', '#ffe0a0', 0.8)
            line('M-15.8 .5Q-9.6 -2.3 -3.6 .5', C.crust, 1.8)
            for (const [x, y] of [
                [-11.8, 3],
                [-7.6, 3.4],
                [-9.8, 6.8],
            ] as const)
                pepperoni(ctx, x, y, 1.5)
        },
    },
}

const nonna: PizzaLook = {
    girth: 1.02,
    body: (skin) => ({
        kind: 'nonna',
        cloth: skin,
        trim: C.flour,
        legs: '#5a3448',
        hand: C.skinOld,
    }),
    head: {
        size: [30, 30],
        pivot: { x: 15, y: 21 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape(
                'M-3.6 .6Q-5 -9 .4 -9.6Q4.8 -9.4 4.8 -6Q7.8 -4.8 7.4 -3.2Q6.4 -2.2 4.9 -2.6Q5.6 -1.2 4.8 -.2Q3.4 1.4 1.4 1Z',
                hGradient(ctx, -4, 7, [
                    [0, shade(C.skinOld, -0.24)],
                    [0.6, C.skinOld],
                    [1, shade(C.skinOld, 0.2)],
                ]),
            )
            line('M2.8 -.9Q3.8 -1.7 4.8 -1.2', '#8a3b34', 0.8)
            line('M1.4 -2.8Q.6 -1.6 1.6 -.4M.8 -5.2L-.2 -5.8M.8 -4.4H-.4', '#b5806a', 0.55)
            shape(
                'M4.4 -9.2Q1.4 -10.6 -.8 -8.4Q-1.8 -6.8 -1.6 -5.2Q1.4 -6 4.4 -9.2Z',
                '#e8e2de',
                0.6,
            )
            line('M3.4 -9Q1 -8.8 -.6 -6.8', '#a89fa0', 0.5)
            line('M2.2 -7.6L4.8 -6.8', '#cfc6c2', 1.1)
            disc(3.5, -5, 1.75, '#dff0ee', 0.8)
            disc(3.9, -4.9, 0.7, C.ink, 0)
            line('M1.8 -5.2L-1.6 -5.6', C.ink, 0.7)
            shape(
                'M4.4 -9.8Q1 -15.6 -5 -13.4Q-10 -11 -8.8 -4.4Q-8 -.6 -3.4 1.8Q-.6 2.8 1.6 1.4Q-1.4 -1 -1.6 -4.6Q-1.2 -8.6 4.4 -9.8Z',
                tube(ctx, skin, 8),
            )
            line('M2.4 -11.4Q-2.4 -12.8 -5.6 -9.4', shade(skin, 0.5), 0.8)
            for (const [x, y] of [
                [-1.4, -11.4],
                [-4.4, -9.6],
                [-3.8, -5.8],
                [-6.6, -6.4],
                [-5.2, -2.6],
                [-2.6, -1],
            ] as const)
                disc(x, y, 0.75, C.flour, 0)
            shape('M-.6 1Q1.4 -.4 2.8 1.2Q1.6 3.2 -.4 2.6Z', shade(skin, -0.2), 0.6)
        },
    },
    hair: {
        size: [18, 16],
        pivot: { x: 14, y: 5 },
        at: { x: -7.4, y: -3 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M1 -2.4Q-5 -3.6 -10 .6Q-7.6 1.6 -8.4 4.6Q-3 5 1.6 1.4Z', tube(ctx, skin, 8), 0.8)
            line('M-.6 -.6Q-4.6 -.8 -7.8 1.2', shade(skin, -0.4), 0.6)
            disc(-4.4, 2.4, 0.7, C.flour, 0)
        },
    },
    hairTip: {
        size: [14, 14],
        pivot: { x: 8, y: 4 },
        at: { x: -2.6, y: 2 },
        draw({ ctx, skin, shape, disc }) {
            shape('M1.6 -2Q-3 .4 -5.4 5Q-2.8 4.8 -1.4 7.4Q2.6 4 3.2 -.6Z', tube(ctx, skin, 6), 0.8)
            disc(-0.4, 2.6, 0.7, C.flour, 0)
        },
    },
    torso: {
        size: [32, 36],
        pivot: { x: 16, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5.8 -13Q0 -16 5.8 -13Q8.6 -5 9.2 8.8Q0 13 -9 8.8Q-8.6 -5 -5.8 -13Z',
                tube(ctx, '#6d4056', 9),
            )
            for (const [x, y] of [
                [-6.4, 4],
                [-5, 8],
                [-6.8, 0.4],
            ] as const) {
                disc(x, y, 1.1, '#f0b8a0', 0)
                disc(x, y, 0.4, C.brassHi, 0)
            }
            shape(
                'M-3 -5.6Q2 -4.4 7.4 -6L8.8 8Q3.4 10.8 -2.8 9.4Z',
                hGradient(ctx, -4, 8, [
                    [0, '#d3c2ab'],
                    [0.6, C.linen],
                    [1, '#fffaf0'],
                ]),
                0.8,
            )
            line('M-2.6 7.6Q3.4 9.2 8.6 6.4', '#cf5a45', 1)
            shape('M.6 1.2Q3.8 2 7 .8L6.8 4.6Q3.6 5.6 .8 4.8Z', '#efe2cb', 0.6)
            line('M3.8 2.2V4.4M2.8 3H4.8', '#cf5a45', 0.7)
            shape(
                'M-7 -12.4Q-2 -16.6 2 -14.8Q6.4 -14.6 7.6 -11.2Q8.4 -7.6 6.4 -5.6Q3.4 -8.2 1.4 -3.2Q-3.4 -7.2 -8.4 -3.4Q-9.6 -8.4 -7 -12.4Z',
                tube(ctx, skin, 9),
            )
            line(
                'M-6 -11Q-7.4 -8 -7 -5.6M-3.4 -12.6Q-4 -9 -3 -6.4M.4 -12.6Q1.6 -9 1.2 -5.6M4.4 -12.4Q5.8 -10 5.4 -7.4',
                shade(skin, -0.36),
                0.7,
            )
            line(
                'M-8 -4.2l-.6 2M-6 -5l-.4 2.2M-3.6 -5.4l0 2.2M-1.2 -4.6l.2 2M1.4 -3.6l.4 2',
                shade(skin, 0.36),
                0.9,
            )
            disc(2.2, -10.2, 1.5, C.brass, 0.6)
            disc(2.2, -10.2, 0.7, '#d9503a', 0)
        },
    },
}

const slice: PizzaLook = {
    girth: 0.98,
    body: (skin) => ({ kind: 'slice', cloth: skin, trim: C.linen, legs: skin, hand: C.linen }),
    head: {
        size: [42, 48],
        pivot: { x: 20, y: 31 },
        draw(pen) {
            const { ctx, shape, line, disc } = pen
            const wedge =
                'M-12.4 -17.4Q0 -22 13 -17Q12 -11 9.4 -5.4Q8.8 -1 7.4 -.8Q6 -.8 6.6 -2.6Q5 3 3 7Q2.8 11.4 1.2 11.4Q-.4 11.2 -.2 8.4Q-3 4 -5 -.8Q-5.2 2.8 -6.6 2.6Q-8.2 2.2 -7.6 -3.6Q-10.8 -10 -12.4 -17.4Z'
            shape('M-13.6 -15.4Q-12.4 -8 -8 .8L-5 -1L-9.6 -16Z', shade(C.crust, -0.36), 0.8)
            shape(
                wedge,
                vGradient(ctx, -20, 9, [
                    [0, '#ffeab4'],
                    [0.5, '#ffd884'],
                    [1, '#f0a848'],
                ]),
            )
            line('M-10.6 -14.6Q-7 -4.6 -1 5.4', '#fff6d6', 1)
            line('M11 -14.4Q8.6 -5 3 4.6', '#d98a34', 0.9)
            pepperoni(ctx, 5.4, -11.6, 2.9)
            pepperoni(ctx, -6.4, -11.8, 2.6, 2)
            pepperoni(ctx, 1.4, 2.2, 2.3, 1)
            shape(
                'M-15 -16.6Q-17 -21.6 -12.4 -22.8Q-9 -26 -4.6 -24.8Q0 -27.4 5 -24.8Q10.4 -26 13 -22.4Q17.6 -20.8 15.4 -16.4Q13.4 -13.8 10 -15Q5.4 -16.8 0 -16.8Q-6 -16.8 -10 -14.8Q-13.4 -13.8 -15 -16.6Z',
                vGradient(ctx, -26, -14, [
                    [0, '#ffdf9e'],
                    [0.45, '#dd9c48'],
                    [1, '#8a4a1e'],
                ]),
            )
            line('M-12.4 -20.6Q-8 -23.4 -4 -22.6Q1 -24.6 6 -22.6', '#fff2cc', 1.1)
            for (const [x, y, r] of [
                [-10, -17.6, 1.1],
                [-1.4, -19.4, 1.4],
                [9.4, -19, 1.2],
                [3.6, -21, 0.7],
            ] as const)
                disc(x, y, r, '#6b3417', 0)
            shape(
                'M-4.6 -8.6H9.6L9 -5.4Q7.6 -3.6 5.4 -4.6L3.6 -7H2.2L.4 -4.6Q-2.6 -3.4 -4 -5.4Z',
                '#221418',
                0.7,
            )
            line('M-3 -7.4L-1.6 -5.6M5.4 -7.4L6.8 -5.6', '#fff0d0', 0.8)
            line('M-4.6 -8.4L-9 -9.4', '#221418', 1)
            line('M1.6 -1.6Q4 .2 6 -2', '#7c2c18', 1)
        },
    },
    torso: {
        size: [28, 28],
        pivot: { x: 14, y: 18 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5 -13Q0 -15 5 -13Q7 -6 5.6 1.8Q0 3.8 -5.2 1.8Q-6.6 -6 -5 -13Z',
                tube(ctx, skin, 7),
            )
            line('M-3.6 -10.6Q-4.6 -6 -3.8 -1.6', shade(skin, 0.42), 0.9)
            line('M2 -2.6Q3 -1.4 4.6 -2.6M1.6 -5.4Q3 -4.2 5 -5.4', shade(skin, -0.36), 0.7)
            shape('M-5.8 -.8Q0 1.4 6 -.8L6.2 2.2Q0 4.4 -5.8 2.2Z', C.linen, 0.7)
            disc(2.4, 1.6, 2, C.brass, 0.7)
            line('M1.4 .8H3.4L2.4 2.8Z', C.sauce, 0.7)
        },
    },
    gear: {
        size: [30, 38],
        pivot: { x: 22, y: 5 },
        at: { x: -2.4, y: -12 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-2 -2Q3 -3 5 0L4.6 17Q3 21 .6 17.6Q-1.6 23.4 -4.4 18.6Q-7.4 25 -10 19Q-13 22 -15.6 17Q-7 9 -2 -2Z',
                hGradient(ctx, -15, 5, [
                    [0, shade(skin, 0.16)],
                    [0.5, shade(skin, -0.3)],
                    [1, shade(skin, -0.5)],
                ]),
            )
            line('M-.6 1.6Q-3 11 -9 17.4M1.8 1.6Q1.6 11 -3.6 17.6', shade(skin, -0.6), 0.8)
            line(
                'M-14.4 17Q-12.6 19.4 -10.2 16.6Q-7.4 21.4 -4.6 16.4Q-1.8 20.2 .8 15.4Q2.8 18.2 4.2 15.4',
                rgba('#ffe3a0', 1),
                1.2,
            )
        },
    },
}

export const PIZZA_LOOK_NAMES = ['Pizzaiolo', 'Courier', 'Nonna', 'The Slice']
export const PIZZA_LOOKS = [pizzaiolo, courier, nonna, resizeLook(slice, 0.86, 0.94)]

function face({ ctx, shape, disc }: LookPen, tone: string) {
    shape(
        'M-3.4 .8Q-4.8 -9 .4 -9.6Q5 -9.4 4.8 -5.6L6.8 -3.8L5 -2.8Q4.6 .4 1.6 1Z',
        hGradient(ctx, -4, 6, [
            [0, shade(tone, -0.24)],
            [0.6, tone],
            [1, shade(tone, 0.2)],
        ]),
    )
    disc(3.4, -5.2, 0.85, C.ink, 0)
}
