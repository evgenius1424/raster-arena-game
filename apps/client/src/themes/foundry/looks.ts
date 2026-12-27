import { hGradient, shade, vGradient } from '../canvas'
import type { LookDraw, LookPen } from '../looks'
import { C } from './palette'

const PLATE = '#8fa8c4'
const SUIT = '#465770'
const FACE = '#c98f6b'
const EDGE = '#bfd3e6'

const scout: LookDraw = {
    girth: 1,
    head: {
        size: [16, 16],
        pivot: { x: 8, y: 14 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape(
                'M-5.8 -4L-5.4 -8.6Q-4 -12 1 -11.8L4.6 -10.6L6 -7.5L5.5 -2L3.8 .2L-2 .4Z',
                metal(ctx, -12, 0),
            )
            shape(
                'M-5.7 -5.2L-5.4 -8.6Q-4 -12 1 -11.8L4.6 -10.6L6.5 -7.9L.5 -7.4L-2 -4Z',
                metal(ctx, -12, -4),
            )
            shape('M-5 -8.9Q-3.1 -12.1 1 -11.4L4.2 -10.3L5.1 -8.9L.3 -9.5L-5 -7.6Z', skin, 0)
            line('M-4.9 -8.8Q-3 -11.7 1.6 -11', shade(skin, 0.5), 0.7)
            shape('M-1.6 -7.1L6.4 -8L5.6 -3.4L2 -2.7L-.8 -4Z', C.ink)
            visor(pen, 'M-.3 -6.4L6.1 -7.2L5.2 -4.4L2 -4Z')
            disc(-3.3, -4.7, 2.1, skin)
            disc(-3.3, -4.7, 0.76, EDGE, 0.52)
            shape('M-2.8 -2.4L.2 -3.7L2.6 -2.2L5.8 -2.6L4.3 .4H.3Z', metal(ctx, -4, 0))
            line('M1 -1.6L3 -.7', C.ink, 0.72)
        },
    },
    torso: {
        size: [20, 20],
        pivot: { x: 10, y: 17 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            shape('M-4 1L-6 -12L-4 -15H4L6 -11L4 1Z', suit(ctx))
            shape('M-6.6 -12L-4 -14.8H4L6.6 -11L5 -6L1 -4.4L-5 -6Z', metal(ctx, -15, -4))
            line('M-6 -12L-4 -14H3.5L5 -12', EDGE, 0.7)
            shape('M-4 -8L1 -6L5 -8L4 -5L1 -3.5L-4 -5Z', metal(ctx, -8, -3.5))
            shape('M-4 -3H4V0H-4Z', '#162339')
            line('M1 -1.7H3', C.amber, 1.3)
            line('M-4 -4L-5 -9', skin, 1.2)
        },
    },
    gear: {
        size: [10, 20],
        pivot: { x: 7, y: 13 },
        draw({ ctx, shape, line, skin }) {
            line('M-3 -11V-6', C.ink, 1.6)
            line('M-3 -11V-10', C.amber, 1.2)
            shape('M-5 -5L-3 -7H2V4H-3L-5 2Z', suit(ctx))
            shape('M-5 -4H1V-1H-5Z', skin)
            line('M-4 -4H0', shade(skin, 0.5), 0.7)
            line('M-3 1H-1', C.cyan, 1.1)
        },
    },
}

const ponytail: LookDraw = {
    girth: 0.88,
    head: {
        size: [24, 23],
        pivot: { x: 15, y: 20.5 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            shape('M1 -10.4 Q-3.6 -16.4 -13 -16.8 Q-10.4 -12.6 -8.6 -8.4 Z', dye(pen, -17, -8))
            line('M-1.6 -11.6 Q-5 -15 -10 -15.8', shade(skin, 0.6))
            shape(
                'M-3.8 0 L-4.6 -3.6 L-11.4 -8.2 Q-6 -11.2 -0.4 -11 Q5 -10.6 5.6 -5.2 L5.2 -2 L3 0Z',
                metal(ctx, -11, 0),
            )
            shape('M-10 -8.1 Q-5 -10.2 0 -9.9 L-1 -8.6 Q-5 -8.8 -8.4 -7.2Z', skin, 0)
            visor(pen, 'M-1.4 -8.4 Q4.5 -9 5.5 -5.4 L5.2 -3 L1.6 -3.6Z')
            line('M-4 -3.4 L1.6 -3 L3.4 -0.8', shade(PLATE, -0.5))
        },
    },
    torso: {
        size: [16, 19],
        pivot: { x: 8, y: 17 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-3.6 0.6 L4 0.6 L3 -4.6 L4.8 -12 L2 -14.8 L-3 -14.8 L-4.8 -12 L-3 -4.6Z',
                suit(ctx),
            )
            shape(
                'M-4 -14 L4.4 -14 Q5.4 -10 2.8 -7 L-2.4 -7 Q-4.8 -10 -4 -14Z',
                metal(ctx, -14, -7),
            )
            shape('M-3.6 -13.4 L-1 -13.4 L3 -7.4 L0.6 -7.4Z', skin, 0)
            shape('M-3.7 -2.6 L4 -2.6 L4 -0.6 L-3.7 -0.6Z', '#1b1f29')
            line('M-2.6 -5.4 L2.6 -5.4', C.cyan, 0.8)
        },
    },
    hair: {
        size: [12, 17],
        pivot: { x: 6, y: 3 },
        at: { x: -6.4, y: -7 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            shape(
                'M-2.4 -0.4 Q0 -2 2.4 -0.4 Q4.4 5 3 12.4 L-3.2 12.4 Q-5 5 -2.4 -0.4Z',
                dye(pen, 0, 14),
            )
            line('M-1 1.4 Q-2.4 6 -1.6 11.6 M1.4 2 Q2 7 1.2 11', shade(skin, 0.55))
            shape('M-2.7 -1.4 L2.7 -1.4 L2.9 1 L-2.9 1Z', metal(ctx, -1.4, 1))
        },
    },
    hairTip: {
        size: [12, 18],
        pivot: { x: 6, y: 2 },
        at: { x: 0, y: 11 },
        draw(pen) {
            pen.shape('M-3.2 -0.6 L3 -0.6 Q4.6 5 -0.6 14.6 Q-5 7 -3.2 -0.6Z', dye(pen, -4, 16))
            pen.line('M-1.6 0.6 Q-2 6 -0.8 11', shade(pen.skin, 0.55))
        },
    },
}

const heavy: LookDraw = {
    girth: 1.3,
    head: {
        size: [18, 17],
        pivot: { x: 8.5, y: 14.5 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            shape(
                'M-6.6 1.4 L-7 -11 L-5.4 -13 L5 -13 L6.6 -11 L7.4 -4 L6 1.4Z',
                metal(ctx, -13, 1.4),
            )
            shape('M-6.9 -11.4 L-5.4 -13 L5 -13 L6.5 -11.4 L6.7 -9.8 L-6.9 -9.8Z', skin)
            shape('M-2 -8.8 L7 -8.8 L7.4 -3.7 L-2 -3.7Z', C.ink)
            visor(pen, 'M-.8 -7.8 L6.8 -7.8 L7 -5 L-.8 -5Z')
            line('M2 -2.8 L6.4 -2.8 M2 -1.2 L6 -1.2', shade(PLATE, -0.6))
            line('M-6 -9V-3L-4 -.2', EDGE, 0.7)
            line('M-5 -7.6 L-5 -7.4 M-5 -1.4 L-5 -1.2', C.ink, 1.2)
        },
    },
    torso: {
        size: [30, 30],
        pivot: { x: 20, y: 27 },
        draw({ ctx, skin, shape, line }) {
            shape('M-15.4 -16 L-15.4 -24 L-12.4 -24 L-12.4 -16Z', metal(ctx, -24, -14))
            shape('M-10.6 -16 L-10.6 -22 L-7.8 -22 L-7.8 -16Z', metal(ctx, -22, -14))
            line('M-15 -23 L-12.8 -23 M-10.2 -21 L-8.2 -21', C.amber, 1)
            shape(
                'M-17.6 -15.4 L-16 -17.4 L-5 -17.4 L-4 0 L-15.4 0 L-17.6 -2.4Z',
                suit(ctx, -18, -4),
            )
            shape('M-16.4 -13.4 L-7 -13.4 L-7 -8 L-16.4 -8Z', skin)
            line('M-17 -3V-15L-15.5 -16.5H-7', EDGE, 0.7)
            line('M-15.6 -6.4 L-7.6 -6.4 M-15.6 -4 L-7.6 -4', shade(PLATE, -0.1), 0.9)
            shape(
                'M-6 0.8 L6.4 0.8 L6.6 -5 L8.2 -12 L4 -15.4 L-5 -15.4 L-7.4 -12Z',
                suit(ctx, -7, 8),
            )
            shape('M-6 -14.6 L5 -14.6 L7.6 -11 L6 -5 L-5.4 -5Z', metal(ctx, -15, -5))
            shape('M-5.6 -9.6 L6.9 -9.6 L6.4 -7 L-5.4 -7Z', skin, 0)
            shape('M-6.2 -3.2 L6.6 -3.2 L6.6 -0.6 L-6.2 -0.6Z', '#1b1f29')
        },
    },
}

const topknot: LookDraw = {
    girth: 0.95,
    head: {
        size: [16, 23],
        pivot: { x: 8, y: 21 },
        draw(pen) {
            const { skin, shape, line } = pen
            shape(
                'M-3 0.4 L-3.6 -8 Q0 -10.6 4 -8.4 L4.4 -5 L5.4 -3.4 L4.2 -2.8 L3.6 -0.4 L0.6 0.6Z',
                vGradient(pen.ctx, -9, 0, [
                    [0, shade(FACE, 0.2)],
                    [1, shade(FACE, -0.35)],
                ]),
            )
            shape(
                'M-2.4 -0.6 Q-6.4 -3 -5 -8 Q-2 -12.6 3 -10.8 L4.4 -8 Q0 -8.6 -1 -5.6Z',
                dye(pen, -12, 0),
            )
            shape(
                'M-7.4 -13 Q-8 -17.6 -3.6 -18 Q1.2 -18 1 -13.4 Q0.2 -9.6 -3.2 -9.8 Q-6.8 -9.8 -7.4 -13Z',
                dye(pen, -18, -9),
            )
            line(
                'M-6 -13.6 Q-5.6 -16.6 -2 -16.4 M-3.6 -11.4 Q-0.6 -12.4 -0.8 -15 M-3 -8.4 Q-1 -10.2 2 -9.4',
                shade(skin, 0.6),
            )
            shape('M-5.6 -10.8 L-0.2 -11.6 L0 -10 L-4.8 -9.2Z', C.amber)
            visor(pen, 'M-1.6 -7.2 L4.9 -7 L5 -4.6 L-1.4 -4.8Z')
        },
    },
    torso: {
        size: [18, 24],
        pivot: { x: 9, y: 22 },
        draw({ ctx, skin, shape, line }) {
            shape('M-5.4 -13 L-7.4 -20 L-2.4 -16 L4.4 -15 L5 -12Z', shade(skin, -0.35))
            shape(
                'M-3.8 0.6 L4 0.6 L3.4 -4.6 L5 -12 L2 -14.6 L-3 -14.6 L-5 -12 L-3.2 -4.6Z',
                suit(ctx),
            )
            shape('M-4.4 -13.6 L4.6 -13.6 L3 -7 L0 -5 L-3 -7Z', metal(ctx, -14, -5))
            shape('M-4.8 -14 L4.8 -14 L4 -11.6 L-4.6 -11.6Z', skin)
            line('M0 -10.4 L0 -6.6', C.amber, 1.2)
            shape('M-3.7 -2.6 L4 -2.6 L4 -0.6 L-3.7 -0.6Z', '#1b1f29')
        },
    },
    gear: cape(({ ctx, skin, shape, line }) => {
        shape(
            CAPE,
            hGradient(ctx, -14, 6, [
                [0, skin],
                [0.4, shade(skin, -0.26)],
                [0.7, shade(skin, -0.12)],
                [1, shade(skin, -0.55)],
            ]),
        )
        line('M-1.6 3 Q-4 14 -10.6 22 M2 4 Q1.6 15 -2 24', shade(skin, -0.65), 0.9)
        line('M-3 2Q-6 15 -13.2 22.6', shade(skin, 0.4), 0.8)
        line('M-13.4 22.8 L-7 24.4 L-2 25.2 L4 23.6', C.amber, 0.9)
    }),
}

export const FOUNDRY_LOOKS = [scout, ponytail, heavy, topknot] as const

const CAPE = 'M-3 -1 L4 -1 L6 10 L4.6 24.4 L-2 26 L-7.4 25.2 L-14.4 23.4 Q-6.6 12 -3 -1Z'

function cape(draw: (pen: LookPen) => void) {
    return {
        size: [23, 30] as [number, number],
        pivot: { x: 16, y: 3 },
        at: { x: -3, y: -13 },
        draw,
    }
}

function visor({ ctx, density, shape }: LookPen, path: string) {
    ctx.save()
    shape(path, C.ink, 1.5)
    ctx.shadowColor = C.cyan
    ctx.shadowBlur = 1.4 * density
    shape(
        path,
        hGradient(ctx, 0, 5.4, [
            [0, '#27e2ff'],
            [0.55, C.cyanHot],
            [1, C.cyanHot],
        ]),
        0,
    )
    ctx.restore()
}

function dye({ ctx, skin }: LookPen, y0: number, y1: number) {
    return vGradient(ctx, y0, y1, [
        [0, shade(skin, 0.4)],
        [0.45, skin],
        [1, shade(skin, -0.4)],
    ])
}

function suit(ctx: CanvasRenderingContext2D, x0 = -6, x1 = 6) {
    return hGradient(ctx, x0, x1, [
        [0, shade(SUIT, 0.25)],
        [1, shade(SUIT, -0.35)],
    ])
}

function metal(ctx: CanvasRenderingContext2D, y0: number, y1: number) {
    return vGradient(ctx, y0, y1, [
        [0, shade(PLATE, 0.45)],
        [0.25, PLATE],
        [1, shade(PLATE, -0.45)],
    ])
}
