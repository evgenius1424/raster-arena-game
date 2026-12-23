import { hGradient, shade } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { B } from './palette'

export interface Kit {
    tone: string
    hand: string
    cloth: string
    trim: string
    shoe: string
    accent: string
    band?: string
    sleeve?: string
    trousers?: boolean
}

interface BuzzerLook extends LookDraw {
    kit(skin: string): Kit
}

const TONE = { guard: '#a8673f', center: '#8a5535', goat: '#f0ebdf', referee: '#efc19b' }
const HAIR = '#2a1b22'
const HAIR_HI = '#6a4a4c'
const FUR_SHADE = '#cbc2b2'

const guard: BuzzerLook = {
    girth: 0.9,
    kit: (skin) => ({ ...uniform(skin, TONE.guard), band: B.cream }),
    head: {
        size: [32, 30],
        pivot: { x: 15, y: 21 },
        draw(pen) {
            const { skin, shape, line } = pen
            face(pen, TONE.guard)
            shape('M-5.2 -1.6Q-7.4 -12.6 .8 -13.2Q8 -13 7.4 -6.8L-3 -5.4L-3.6 -.8Z', HAIR)
            line(
                'M6 -9.8Q1 -13 -4.6 -8.4M6.6 -8.2Q1 -10.4 -5.2 -5.8M3.6 -12Q-1 -12.6 -4 -10',
                HAIR_HI,
                0.8,
            )
            shape('M-6 -7.4Q.6 -9.8 7.6 -8.6V-5.8Q.6 -7 -5.8 -4.2Z', skin)
            line('M-4.6 -6.4Q.8 -8.2 6.6 -7.4', shade(skin, 0.5), 0.8)
            line('M3.4 1.6Q5 2 6.2 1.1', '#6d3420', 0.9)
        },
    },
    hair: {
        size: [24, 24],
        pivot: { x: 18, y: 5 },
        at: { x: -5, y: -6 },
        draw({ skin, shape, line }) {
            for (const [x, y] of [
                [-1.6, 0.6],
                [-5, 2.6],
                [-7.6, 5.8],
                [-9.2, 9.6],
                [-9.8, 13.4],
            ] as const)
                shape(
                    `M${x - 2.7} ${y}Q${x} ${y - 3.2} ${x + 2.7} ${y}Q${x + 2} ${y + 3.2} ${x} ${y + 3.6}Q${x - 2} ${y + 3.2} ${x - 2.7} ${y}Z`,
                    HAIR,
                    0.6,
                )
            line('M-2.6 0.4L-1 1.6M-6 2.6L-4.4 3.8M-8.8 6L-7 6.8M-10.4 10L-8.4 10.4', HAIR_HI)
            line('M-7.6 4.4L-4 5.6', skin, 1.4)
        },
    },
    hairTip: {
        size: [14, 16],
        pivot: { x: 7, y: 2 },
        at: { x: -9.8, y: 15 },
        draw({ skin, shape }) {
            shape('M-2.4 1Q0 -1 2.4 1Q3.2 6 .4 11Q-2.8 7 -2.4 1Z', HAIR, 0.7)
            shape('M-2.6 0H2.6V2.6H-2.6Z', skin, 0.6)
        },
    },
    torso: {
        size: [30, 34],
        pivot: { x: 15, y: 19 },
        draw(pen) {
            shoulders(pen, TONE.guard, 5)
            jersey(
                pen,
                'M-4.6 -13.4L-2.4 -14.4Q.6 -9.6 3 -14.2L4.8 -13.2Q4 -9 6.2 -6.4L6 3.4Q0 5 -6.2 3.4L-6 -6.4Q-4 -9 -4.6 -13.4Z',
                7,
            )
            pen.line('M-.6 -6.4H3.6L1.2 1', B.cream, 1.7)
        },
    },
}

const center: BuzzerLook = {
    girth: 1.12,
    kit: (skin) => ({ ...uniform(skin, TONE.center), band: skin }),
    head: {
        size: [36, 36],
        pivot: { x: 17, y: 25 },
        draw(pen) {
            const { skin, shape, line } = pen
            shape(
                'M-7 -.6Q-12.4 -2 -11.6 -7.6Q-13 -13 -8.4 -15.6Q-5.8 -20 -.6 -19Q4.6 -21 7.6 -16.8Q12 -14.6 10.4 -10Q10.6 -7 7 -6.6L-3.6 -3Z',
                HAIR,
            )
            line(
                'M-9.4 -7Q-10.6 -11 -7.4 -13.4M-6 -15.6Q-3 -18 .4 -17M3 -17.2Q6 -17.4 7.4 -14.6M-7 -4Q-9 -5 -9.2 -6',
                HAIR_HI,
                1,
            )
            face(pen, TONE.center)
            shape('M-5 -4.6L-3.2 -8H6.6L7.2 -6.4Q1 -7.4 -2 -5.4L-3 -1.6Z', HAIR, 0.5)
            shape('M-6.4 -9.4Q.6 -11.4 7.8 -10V-6.8Q.6 -8.2 -6.2 -6Z', skin)
            line('M-5 -8.2Q.8 -9.8 6.8 -8.8', shade(skin, 0.5), 0.8)
            shape('M-4.4 -1Q-2 1.2 2 .6Q5.4 -.4 7 1Q7.4 6.4 1.4 7Q-4.6 5.8 -4.4 -1Z', HAIR)
            line('M2.6 2.6Q4.6 3.2 6 2.2', '#c98a74', 1.2)
        },
    },
    torso: {
        size: [32, 34],
        pivot: { x: 16, y: 20 },
        draw(pen) {
            shoulders(pen, TONE.center, 6.4)
            jersey(
                pen,
                'M-6.2 -13.6L-3.2 -15Q.6 -9.8 4 -14.8L6 -13.4Q5.4 -9.4 7.8 -6.6L7.6 4Q0 6.2 -7.8 4L-7.6 -6.6Q-5.6 -9.4 -6.2 -13.6Z',
                8.6,
            )
            pen.line(
                'M-.6 -6.6H-3.4V-3.6H-1.4Q0 -3 -.6 -1.2Q-1.6 .4 -3.6 -.4M5 -6.6H2.2V-3.6H4.2Q5.6 -3 5 -1.2Q4 .4 2 -.4',
                B.cream,
                1.4,
            )
        },
    },
}

const goat: BuzzerLook = {
    girth: 0.94,
    kit: (skin) => ({ ...uniform(skin, TONE.goat), band: skin, hand: '#5d5562' }),
    head: {
        size: [40, 40],
        pivot: { x: 19, y: 27 },
        draw({ skin, shape, line, disc }) {
            const horn =
                'M1.6 -10.4Q2.4 -19.6 -6.4 -20.4Q-13.6 -20 -13 -12.6Q-11.6 -8.8 -9 -10.4Q-10.4 -15.4 -6.4 -15.6Q-2.6 -15 -3.6 -9.4Z'
            shape(horn, '#d6a050', 0.9)
            line(
                'M-.4 -15.4L-3.4 -13.4M-3 -18.8L-4.6 -15.8M-7.2 -20L-7 -16M-11.4 -17.6L-9 -14.6M-12.6 -13.4L-10 -12.6',
                '#8f6126',
                0.9,
            )
            shape(
                'M-4.8 -3.4Q-5.6 -11 1.4 -11.4Q6 -11.2 7.4 -6.8L12.2 -3Q14 -.6 12.4 1.6Q10 3.6 6 2.8Q4 5.4 .4 5.2Q-4.6 3.8 -4.8 -3.4Z',
                TONE.goat,
            )
            shape('M9.6 -4.2L12.6 -2.8Q14 -.6 12.6 1.2Q10.6 1.4 9.4 -1Z', '#e7b9a8', 0.4)
            line('M11.6 -1.4l.6 .4', B.ink, 1.1)
            line('M7.4 1.4Q9.6 2 11.6 1.2', '#8a5f56', 0.9)
            shape('M2.4 3.4Q5 4.6 7 2.8Q8 7.6 4.2 11.4Q4.4 8 2.6 7.2Z', FUR_SHADE, 0.7)
            shape('M-3.6 -7.4Q-9.6 -9.8 -12.4 -5.8Q-8.6 -3 -3.6 -4.8Z', FUR_SHADE, 0.75)
            line('M-5 -6.2Q-8.4 -7 -10.4 -5.8', '#e7b9a8', 1.1)
            line('M-3 -1Q-2.6 2 -.6 3.2', FUR_SHADE, 1)
            shape('M-4.8 -9.6Q1 -12.6 6.8 -10V-7.2Q1 -9.4 -4.8 -6.6Z', skin)
            line('M-3.4 -8.8Q1 -10.8 5.6 -9', shade(skin, 0.5), 0.8)
            disc(4.8, -4.6, 1.5, '#f6d36a', 0.4)
            line('M4 -4.6H5.8', B.ink, 1)
        },
    },
    torso: {
        size: [30, 34],
        pivot: { x: 15, y: 19 },
        draw(pen) {
            shoulders(pen, TONE.goat, 5.4)
            jersey(
                pen,
                'M-5.2 -13.4L-2.8 -14.4Q.6 -9.6 3.4 -14.2L5.4 -13.2Q4.6 -9.2 6.8 -6.4L6.6 3.6Q0 5.4 -6.8 3.6L-6.6 -6.4Q-4.6 -9.2 -5.2 -13.4Z',
                7.6,
            )
            pen.line(
                'M-2 -6.2Q-3.8 -6 -3.6 -3Q-3.6 0 -2 0Q-.4 0 -.4 -3Q-.4 -6 -2 -6.2ZM3 -6.2Q1.2 -6 1.4 -3Q1.4 0 3 0Q4.6 0 4.6 -3Q4.6 -6 3 -6.2Z',
                B.cream,
                1.3,
            )
            pen.shape(
                'M-3 -14.6Q.4 -11 3.8 -14.4L2.6 -11.4L1.6 -12L.6 -9.8L-.6 -12L-2 -11.4Z',
                TONE.goat,
                0.6,
            )
        },
    },
    gear: {
        size: [14, 14],
        pivot: { x: 10, y: 5 },
        at: { x: -5.6, y: 1.6 },
        draw({ shape, line }) {
            shape('M2 -1.4Q-3 -4 -6.6 -2.4Q-8.4 .4 -5.6 4.6Q-3 3.6 2 3Z', TONE.goat)
            line('M-1 .4L-5 -.6M-1.4 1.8L-4.6 2.4', FUR_SHADE, 0.9)
        },
    },
}

const referee: BuzzerLook = {
    girth: 0.96,
    kit: (skin) => ({
        tone: TONE.referee,
        hand: TONE.referee,
        cloth: '#39415c',
        trim: skin,
        shoe: '#1c2134',
        accent: skin,
        sleeve: skin,
        trousers: true,
    }),
    head: {
        size: [30, 30],
        pivot: { x: 14, y: 20 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape(
                'M-4.8 -3.8Q-5.6 -12 1 -12.2Q7.4 -12 6.8 -4.4L8.4 -1.4L6.6 -.4Q6.2 5 1.2 5.2Q-4.6 4 -4.8 -3.8Z',
                tube(ctx, TONE.referee, 8),
            )
            line('M-1.4 -10.6Q1 -11.6 3 -10.6', '#ffffff', 1.1)
            shape('M-5 .6Q-7.4 -2.6 -5.6 -7Q-2.8 -7.4 -2.4 -4L-2.8 0Z', '#8d99b4')
            line('M-5 -5.4L-3.4 -1', '#c9d2e4', 0.8)
            disc(4.6, -4.4, 0.95, B.ink, 0)
            line('M2.6 -7L6.6 -6', '#6d7690', 1.6)
            shape('M1.6 -.2Q5 -1.8 9.2 .4Q9 2.4 6 1.6Q3 2.6 1.6 -.2Z', '#6d7690', 0.7)
            line('M5.4 3.4Q3 7 -2 6.4', skin, 1)
            shape('M4.4 2.2H8.4L9 3.6Q8 6 5.8 5Z', B.gold, 0.7)
        },
    },
    torso: {
        size: [30, 34],
        pivot: { x: 15, y: 19 },
        draw({ ctx, skin, shape, line, disc }) {
            const shirt =
                'M-6 -12.8Q0 -15.8 5.4 -12.8Q7.4 -7 6.6 2.6Q0 4.6 -6.8 2.6Q-7.8 -7 -6 -12.8Z'
            shape(shirt, tube(ctx, B.cream, 9))
            ctx.save()
            ctx.clip(new Path2D(shirt))
            for (const x of [-5, -1.5, 2, 5.5]) line(`M${x} -15Q${x + 0.6} -6 ${x} 4`, skin, 1.9)
            ctx.restore()
            line(shirt, B.ink, 0.75)
            shape('M-1 -14.8L2.4 -11.6L5.4 -13.4L3.6 -15.4Z', '#39415c', 0.6)
            shape('M-6.8 .8Q0 2.8 6.6 .8V3.4Q0 5.2 -6.8 3.4Z', '#1c2134', 0.7)
            disc(4.4, 2.8, 0.9, B.gold, 0.4)
        },
    },
    gear: {
        size: [16, 18],
        pivot: { x: 10, y: 3 },
        at: { x: -5.6, y: 1 },
        draw({ shape, line }) {
            shape('M-2.8 0H2.4L2.6 10.6L-1 9.2L-4 13L-8.4 9.4Z', '#f4d24b', 0.8)
            line('M-1.4 1.8L-4.4 8.4M.4 2L.2 7.4', '#fff3ae', 1)
        },
    },
}

export const BUZZER_LOOKS = [
    resizeLook(guard, 0.9, 0.96),
    resizeLook(center, 0.9, 0.98),
    resizeLook(goat, 0.86, 0.94),
    resizeLook(referee, 0.92, 0.94),
]

function uniform(skin: string, tone: string): Kit {
    return { tone, hand: tone, cloth: skin, trim: B.cream, shoe: '#f5f3ee', accent: skin }
}

function face({ shape, disc }: LookPen, tone: string) {
    shape(
        'M-4.6 -4 Q-4.6 -10 1 -10 Q6.6 -10 6.4 -3.6 L8 -0.8 L6.4 0 Q6.2 5 1.2 5.2 Q-4.6 4 -4.6 -4Z',
        tone,
    )
    shape('M-2.8 -3.4Q-5 -4.6 -5 -2.2Q-4.6 0 -2.6 -.6Z', shade(tone, -0.12), 0.5)
    disc(4.6, -3.4, 0.95, B.ink, 0)
}

function shoulders({ ctx, shape }: LookPen, tone: string, half: number) {
    shape(
        `M${-half} -12.6Q0 -16.6 ${half} -12.6L${half + 0.8} -5H${-half - 0.8}Z`,
        hGradient(ctx, -half, half, [
            [0, shade(tone, -0.35)],
            [0.6, tone],
            [1, shade(tone, 0.12)],
        ]),
    )
}

function jersey({ ctx, skin, shape, line }: LookPen, outline: string, half: number) {
    shape(outline, tube(ctx, skin, half + 1))
    ctx.save()
    ctx.clip(new Path2D(outline))
    line(outline, B.cream, 2.6)
    line(`M${-half + 1.6} -7Q${-half + 0.4} -2 ${-half + 1.4} 5`, shade(skin, 0.4), 0.9)
    ctx.restore()
    line(outline, B.ink, 0.75)
}
