import { hGradient, shade } from '../canvas'
import type { LookDraw, LookPen } from '../looks'

const INK = '#10121b'
const RIM = '#d4dce0'
const FACE = '#b5876a'
const LIT = '#ffe7c0'

const ponytail: LookDraw = {
    girth: 0.9,
    head: {
        size: [24, 21],
        pivot: { x: 15, y: 18 },
        draw(pen) {
            const { skin, shape, line } = pen
            shape('M-1.6 1 Q-6.6 -1 -5.6 -8 L1 -9 L-0.4 -3Z', shade(skin, -0.15))
            face(pen)
            shape('M1.4 -8.4 L-1 -3 Q-3.6 -4 -3.4 -8.4Z', skin, 0)
            shape(
                'M-13 -8 Q-13.6 -14 -5 -15.6 Q4.6 -16.4 6.4 -10.4 L5.6 -8 Q-2 -9.6 -7.4 -6.4 Q-11 -5.4 -13 -8Z',
                INK,
            )
            shape('M-4.8 -15.4 L-3.6 -17.4 L-2.6 -15.6Z', INK)
            line('M-12 -9 Q-11.6 -13 -5 -14.6 Q0 -15.4 3.4 -13.6', RIM)
            line('M-7 -7 Q-2 -9.9 5.4 -8.6', skin, 1.3)
        },
    },
    torso: {
        size: [22, 24],
        pivot: { x: 11, y: 18 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-4.4 -13 L-5.4 -16.4 L1 -14 L4.4 -13 L3 -5 L8 4.4 L-8.4 4.4 L-3.2 -5Z',
                wool(ctx, skin, -8, 8),
            )
            shape('M-4.6 -15 L0 -13 L2.4 -7 L-2 -10.6Z', skin, 0.5)
            shape('M-3.6 -5.6 L3.6 -5.6 L3.8 -3.6 L-3.8 -3.6Z', INK, 0)
            line('M-4.4 -12 L-5.2 -16 L-2 -14.8 M-4 -3 L-7.6 3.6', RIM)
        },
    },
    hair: {
        size: [16, 17],
        pivot: { x: 8, y: 3 },
        at: { x: -4.6, y: -6 },
        draw(pen) {
            pen.shape('M-3 -1.6 Q0 -2.6 3 -1 Q5 5 3.6 12.4 L-4.4 12.4 Q-6.2 5 -3 -1.6Z', dye(pen))
            pen.line('M-2.6 0.6 Q-4.2 6 -3.2 11.4 M0.4 1 Q0.8 6 0 11.4', shade(pen.skin, 0.55))
        },
    },
    hairTip: {
        size: [16, 17],
        pivot: { x: 8, y: 2 },
        at: { x: 0, y: 11 },
        draw(pen) {
            pen.shape('M-4.4 -0.6 L3.6 -0.6 Q5 5 -1.6 13.6 Q-6.4 7 -4.4 -0.6Z', dye(pen))
            pen.line('M-2.6 0.4 Q-3.4 5 -2 10', shade(pen.skin, 0.55))
        },
    },
}

const heavy: LookDraw = {
    girth: 1.3,
    head: {
        size: [20, 22],
        pivot: { x: 9.5, y: 18.5 },
        draw(pen) {
            const { skin, shape, line } = pen
            shape('M-6 2.4 L-6 -6 L4.6 -6 L5.8 -3.4 L5 1 L3 2.4Z', FACE)
            shape('M-6 -6.6 L-1.4 -6 L-2 -1 L-6 0.6Z', INK)
            line('M2 -4.6 L4.2 -4.8', LIT)
            shape('M1 -2.4 L6.6 -2.8 L5.6 -0.6 L1.6 -0.4Z', INK, 0)
            shape('M-6.6 -8 Q-7.8 -17 0 -17.2 Q7.8 -17 6.6 -8Z', INK)
            shape('M-6.8 -10.4 L6.8 -10.4 L6.7 -7.6 L-6.7 -7.6Z', skin, 0)
            shape('M-8.8 -9 Q-8 -7.4 0 -7.4 Q8 -7.4 8.8 -9 Q9 -5.6 0 -5.6 Q-9 -5.6 -8.8 -9Z', INK)
            line('M-6 -11 Q-6 -15.8 0 -16 M-8.2 -7.6 Q-5 -6.4 0 -6.4', RIM)
        },
    },
    torso: {
        size: [28, 25],
        pivot: { x: 15.5, y: 21 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-10 1 L8.4 1 L9 -6 L9.4 -12 L5 -16 L-7 -17.4 L-12.4 -13.4 L-13.4 -5Z',
                wool(ctx, skin, -13, 9),
            )
            shape('M-6 -16.4 L2 -15.4 L6 -5.4 L2 -5 L-3 -10.4 L0 -11.4Z', skin, 0.6)
            shape('M1.4 -13.6 L4.6 -13.4 L4.4 -6.4Z', '#e9e6da', 0.4)
            line('M-9.4 0 L-12.4 -5 L-11.6 -12.8 L-6.6 -16.4', RIM)
            line('M-8.4 -9.6 L-8.4 -1 M-4.6 -9.6 L-4.6 -1', shade(skin, -0.05), 0.6)
            shape('M-10.2 -0.4 L8.6 -0.4 L8.4 2 L-9.8 2Z', INK)
        },
    },
}

const topknot: LookDraw = {
    girth: 0.95,
    head: {
        size: [22, 24],
        pivot: { x: 13, y: 21.5 },
        draw(pen) {
            const { skin, shape, line } = pen
            face(pen)
            shape(
                'M-8.6 -13.6 Q-9.2 -18.8 -4.4 -19.4 Q0.8 -19.2 0.6 -14.2 Q-0.4 -9.8 -4 -10 Q-8 -9.8 -8.6 -13.6Z',
                dye(pen),
            )
            shape('M-6.8 -11.6 L-0.8 -12.4 L-0.4 -10.6 L-6 -9.6Z', INK)
            shape('M-5 -4 L-11.6 -3.4 L-10 0.4 L-4 -1.6Z', skin)
            shape(
                'M-1 1.6 Q-7.4 -1 -5.8 -8.6 Q-3 -13.6 3 -11.8 L5.2 -8 Q1 -8.2 0 -4 Q0 -1 2.6 0.6Z',
                dye(pen),
            )
            line('M-4.6 -8.6 Q-2 -12 2.4 -10.6 M-7 -14.4 Q-6.8 -17.6 -3 -17.8', shade(skin, 0.6))
            shape('M0.8 -6.8 L5.4 -6.6 L4.8 -4 L1.4 -4.2Z', INK, 0.5)
            line('M2 -6 L3 -6', RIM)
        },
    },
    torso: {
        size: [19, 26],
        pivot: { x: 11, y: 22 },
        draw({ ctx, skin, shape, line }) {
            shape('M-4.6 -11 L-9 -19.6 L-2.6 -16 L3 -14.4 L5 -12Z', INK)
            line('M-5.4 -13 L-8 -18.6 L-3 -15.8', RIM)
            shape(
                'M-4.6 3 L4.8 3 L3.2 -5 L4.6 -12.6 L2 -14.4 L-3 -14.4 L-4.6 -12.6 L-3.2 -5Z',
                wool(ctx, skin, -5, 5),
            )
            shape('M-4 -13.8 L4.4 -13.4 L1 -9Z', skin, 0.5)
            line('M0.4 -8 L0.6 2', INK)
        },
    },
    gear: {
        size: [25, 32],
        pivot: { x: 18, y: 3 },
        at: { x: -3, y: -13 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-3 -1 L4 -1 L6.4 11 L5 25 L-2 26.6 L-8 25.4 L-15.6 23.6 Q-7 12 -3 -1Z',
                hGradient(ctx, -15, 6, [
                    [0, skin],
                    [0.35, shade(skin, -0.62)],
                    [0.65, shade(skin, -0.2)],
                    [1, shade(skin, -0.68)],
                ]),
            )
            line('M-3 1 Q-6.4 13 -14 23', RIM)
            line('M-0.6 4 Q-3 15 -7.4 24 M2.6 4 Q2.6 16 -1 25', INK, 0.8)
        },
    },
}

export const NOIR_LOOKS = [undefined, ponytail, heavy, topknot]

function face({ shape, line }: LookPen) {
    shape('M-3.6 -9 L4 -8.4 L4 -5 L5.3 -3.4 L4 -3 L3.6 0 L0 1 L-2.6 0Z', FACE)
    line('M2 -4.8 L3.8 -5', LIT)
    line('M3 -1.8 L4 -1.8', '#7a2f2c', 0.9)
}

function dye({ ctx, skin }: LookPen) {
    return hGradient(ctx, -6, 5, [
        [0, shade(skin, 0.15)],
        [0.5, skin],
        [1, shade(skin, -0.45)],
    ])
}

function wool(ctx: CanvasRenderingContext2D, skin: string, x0: number, x1: number) {
    return hGradient(ctx, x0, x1, [
        [0, shade(skin, -0.76)],
        [0.55, shade(skin, -0.36)],
        [1, shade(skin, -0.76)],
    ])
}
