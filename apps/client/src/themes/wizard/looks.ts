import { hGradient, radial, shade, vGradient } from '../canvas'
import type { LookDraw, LookPen } from '../looks'
import { cloth } from './draw'
import { W } from './palette'

const BEARD = '#8a4f2a'
const HORN = '#efe2c4'
const STEEL = '#8d93a6'

const ponytail: LookDraw = {
    girth: 0.9,
    head: {
        size: [36, 27],
        pivot: { x: 18, y: 24.5 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            shape('M-2 1.4 Q-7 0 -6 -8 L0 -8 L-0.4 -3Z', hair(pen, -8, 2))
            face(pen)
            shape('M-0.4 -8 L-1.4 -2.4 Q-3.6 -4 -3.4 -8Z', hair(pen, -8, 2), 0)
            shape(
                'M-6.2 -8 Q-4.6 -14 -6.4 -17.4 Q-10 -19.6 -14.6 -16.4 Q-12 -23.6 -4.4 -22.4 Q3 -20.4 6.4 -8Z',
                robe(ctx, skin, -23, -7),
            )
            shape('M-6 -10.4 Q0 -8.8 6 -10.4 L6.4 -7.6 L-6.2 -7.6Z', W.gold)
            shape(
                'M-15.4 -5.6 Q-12 -10 0 -9.4 Q11 -9.6 15.6 -6.6 Q8 -5.8 1 -6 Q-9 -6 -15.4 -5.6Z',
                robe(ctx, skin, -10, -5),
            )
            line('M-13 -6.8 Q-6 -8.8 4 -8.4', shade(skin, 0.5))
        },
    },
    torso: {
        size: [18, 20],
        pivot: { x: 9, y: 17 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-5.6 2 L5.8 2 L3.4 -5 L4.6 -12.6 L2.6 -14.4 L-2.8 -14.4 L-4.6 -12.6 L-3.2 -5Z',
                cloth(ctx, -5, 5, skin),
            )
            shape('M-3.4 -6.4 L3.6 -6.4 L3.8 -3.4 L-3.6 -3.4Z', W.woodDark)
            line('M-1.6 -6 L1.8 -3.8 M1.8 -6 L-1.6 -3.8', W.gold)
            line('M-2.6 -14 L1 -8.4 L3 -13.8', W.goldHi, 0.9)
        },
    },
    hair: {
        size: [16, 17],
        pivot: { x: 8, y: 3 },
        at: { x: -4, y: -5 },
        draw(pen) {
            pen.shape(
                'M-3 -1.6 Q0 -2.6 3 -1 Q5.4 5 4 12.4 L-4.6 12.4 Q-6.4 5 -3 -1.6Z',
                hair(pen, -2, 15),
            )
            pen.line('M-2.4 1 Q-4 6 -3 11.4 M0.4 1 Q0.6 6 0 11.4', shade(pen.skin, 0.65))
        },
    },
    hairTip: {
        size: [16, 17],
        pivot: { x: 8, y: 2 },
        at: { x: 0, y: 11 },
        draw(pen) {
            pen.shape(
                'M-4.6 -0.6 L4 -0.6 Q6 5 2 10.6 L0.6 8.6 L-1.4 13.6 L-3 9.4 L-5.4 10.4 Q-6.4 4 -4.6 -0.6Z',
                hair(pen, -5, 14),
            )
            pen.line('M-2.6 0.6 L-3 8 M0.6 0.6 L-0.6 10', shade(pen.skin, 0.65))
        },
    },
}

const heavy: LookDraw = {
    girth: 1.22,
    head: {
        size: [30, 32],
        pivot: { x: 14, y: 21.5 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            face(pen)
            shape(
                'M-5 -5.6 Q0 -3 5.6 -4.4 Q8 1.4 4.6 6.4 L2.4 9.6 L-0.6 7.4 Q-6 4 -5 -5.6Z',
                vGradient(ctx, -5, 9, [
                    [0, shade(BEARD, 0.25)],
                    [1, shade(BEARD, -0.4)],
                ]),
            )
            line(
                'M-2.4 -2 Q-2 3 0.6 6 M1.6 -2.4 Q2 3 2.4 7.4 M4.6 -2.6 Q5.4 1.6 4 5',
                shade(BEARD, 0.45),
            )
            shape('M-4.4 -7.6 Q-12.4 -7.8 -12.6 -19.6 Q-9 -13.4 -2.8 -12.6Z', horn(ctx))
            shape('M4 -8 Q11.6 -8 12.4 -19.6 Q8.6 -13.6 2.4 -13Z', horn(ctx))
            shape(
                'M-6.6 -6.2 Q-7.6 -14.6 0 -14.8 Q7.6 -14.6 6.8 -6.2Z',
                vGradient(ctx, -15, -6, [
                    [0, shade(STEEL, 0.5)],
                    [0.5, STEEL],
                    [1, shade(STEEL, -0.45)],
                ]),
            )
            shape('M-7 -8.6 L7.2 -8.6 L7 -6 L-6.8 -6Z', skin)
            shape('M3.4 -6 L5.4 -6 L5.2 -2.6 L4 -3Z', STEEL)
        },
    },
    torso: {
        size: [28, 25],
        pivot: { x: 14, y: 21 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-8 3 L8.4 3 L7 -5 L8 -12 L4 -15 L-5 -15 L-8.6 -12 L-7 -5Z',
                cloth(ctx, -8, 8, skin),
            )
            shape('M-7.4 -5.4 L7.4 -5.4 L7.6 -2.2 L-7.6 -2.2Z', W.woodDark)
            shape('M0 -5.8 L4 -5.8 L4 -1.8 L0 -1.8Z', W.gold)
            shape(
                'M-12.6 -8.4 L-13 -14 L-9.6 -18.4 L-4 -17.4 L2 -17.6 L8.4 -15.4 L10.4 -10.4 L8 -8.4 L5.4 -10 L2.6 -7.6 L-1 -9.6 L-4.4 -7.4 L-8 -9.6Z',
                vGradient(ctx, -18, -7, [
                    [0, '#d8c3a2'],
                    [1, '#7a5a3a'],
                ]),
            )
            line(
                'M-10.6 -11 L-11 -14.6 M-7 -11 L-7.4 -15.4 M-3 -10.6 L-3.4 -15 M1.6 -10.4 L1.6 -15 M6 -11.4 L5.4 -14.6',
                '#f3e6cc',
            )
        },
    },
}

const topknot: LookDraw = {
    girth: 0.95,
    head: {
        size: [18, 26],
        pivot: { x: 9, y: 23 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            face(pen)
            shape(
                'M-2 -0.6 Q-7 -2.6 -5.4 -8.4 Q-2 -13 3.4 -11 L5 -7.8 Q0.4 -9 -0.8 -5Z',
                hair(pen, -12, 0),
            )
            shape(
                'M-8 -14.4 Q-8.6 -20 -3.6 -20.4 Q1.8 -20.2 1.4 -14.8 Q0.4 -10.4 -3.2 -10.6 Q-7.4 -10.6 -8 -14.4Z',
                hair(pen, -20, -10),
            )
            line(
                'M-6.4 -15 Q-6 -18.6 -2.2 -18.6 M-3.8 -12.6 Q-0.6 -13.4 -0.6 -16.8',
                shade(skin, 0.7),
            )
            shape('M-6 -11.6 L0.2 -12.4 L0.4 -10.8 L-5.2 -10Z', W.gold)
            line('M-5.2 -7.4 Q0 -9.4 4.8 -7.6', W.gold, 1.3)
            disc(4.2, -8.2, 1.2, W.frostHot, 0.5)
        },
    },
    torso: {
        size: [20, 27],
        pivot: { x: 11, y: 24 },
        draw({ ctx, skin, shape, line }) {
            shape('M-5 -11 L-9.6 -21.4 L-3.6 -17 L3 -15 L5 -12Z', shade(skin, -0.3))
            line('M-5.6 -13 L-8.4 -19.6 L-3.6 -16', W.gold, 0.9)
            shape(
                'M-5 1.6 L5.2 1.6 L3.6 -5 L4.8 -12.4 L2.4 -14.4 L-3 -14.4 L-4.8 -12.4 L-3.4 -5Z',
                cloth(ctx, -5, 5, shade(skin, 0.25)),
            )
            line('M0.4 -13.4 L0.8 1', W.gold, 1.2)
            shape('M-3.8 -4.8 L4 -4.8 L4.2 -3 L-4 -3Z', W.gold)
        },
    },
    gear: {
        size: [25, 32],
        pivot: { x: 18, y: 3 },
        at: { x: -3, y: -13 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-3 -1 L4 -1 L7 11 L5 25 L0 27.4 L-5 25.4 L-9.6 27 L-16 23.4 Q-7 12 -3 -1Z',
                hGradient(ctx, -15, 7, [
                    [0, shade(skin, 0.1)],
                    [0.4, shade(skin, -0.45)],
                    [0.7, shade(skin, -0.1)],
                    [1, shade(skin, -0.5)],
                ]),
            )
            line('M-1.6 3 Q-4 15 -9.4 24 M2.4 4 Q2.4 16 0 25', shade(skin, -0.6), 0.9)
            line('M-14.6 22.8 L-9.4 25.6 L-5 24 L0 26 L4.4 24', W.gold, 0.9)
        },
    },
}

export const WIZARD_LOOKS = [undefined, ponytail, heavy, topknot]

function face({ ctx, shape }: LookPen) {
    shape(
        'M-3.4 0.4 Q-4.6 -8.6 0 -9 Q4.6 -8.8 4.4 -5 L5.4 -3.6 L4.2 -2.8 Q3.8 0 1 0.6Z',
        radial(ctx, 1.6, -5.4, 7, [
            [0, shade(W.skin, 0.2)],
            [0.7, W.skin],
            [1, shade(W.skin, -0.3)],
        ]),
        0.6,
    )
    ctx.fillStyle = W.ink
    ctx.beginPath()
    ctx.ellipse(2.6, -5, 0.6, 0.85, 0, 0, Math.PI * 2)
    ctx.fill()
}

function hair({ ctx, skin }: LookPen, y0: number, y1: number) {
    return vGradient(ctx, y0, y1, [
        [0, shade(skin, 0.55)],
        [0.5, shade(skin, 0.3)],
        [1, shade(skin, -0.2)],
    ])
}

function robe(ctx: CanvasRenderingContext2D, skin: string, y0: number, y1: number) {
    return vGradient(ctx, y0, y1, [
        [0, shade(skin, 0.25)],
        [0.6, skin],
        [1, shade(skin, -0.35)],
    ])
}

function horn(ctx: CanvasRenderingContext2D) {
    return vGradient(ctx, -20, -7, [
        [0, '#ffffff'],
        [0.5, HORN],
        [1, shade(HORN, -0.45)],
    ])
}
