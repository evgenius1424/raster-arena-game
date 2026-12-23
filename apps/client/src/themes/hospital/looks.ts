import { shade } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { H } from './palette'

export interface Dress {
    sleeve: string
    arm: string
    cuff?: string
    hand: string
    cloth: string
    shoe: string
    sole: string
    watch?: string
    short?: boolean
    bare?: boolean
    fluffy?: boolean
}

interface HospitalLook extends LookDraw {
    dress(skin: string): Dress
}

const GREY = '#8d8a88'
const GREY_HI = '#c9c6c0'
const CHESTNUT = '#6b3524'
const CHESTNUT_HI = '#b06a44'
const DENIM = '#4b6480'

const diagnostician: HospitalLook = {
    girth: 0.96,
    dress: (skin) => ({
        sleeve: skin,
        arm: skin,
        cuff: '#dfe8ea',
        hand: H.skin,
        cloth: DENIM,
        shoe: '#f3f1e8',
        sole: H.red,
    }),
    head: {
        size: [32, 32],
        pivot: { x: 15, y: 23 },
        draw(pen) {
            const { ctx, shape, line, disc } = pen
            face(pen, H.skin)
            ctx.globalAlpha = 0.62
            shape(
                'M-3.8 -0.6 Q-1 1 2.4 0.4 L6.6 0.2 Q6.2 5 1.2 5.2 Q-3.6 4.4 -3.8 -0.6Z',
                '#8a7a70',
                0,
            )
            ctx.globalAlpha = 1
            line('M3 2.2 Q4.8 1.4 6.2 1.8', '#7c4238', 1)
            for (const [x, y] of [
                [-1.6, 2.6],
                [0.4, 3.4],
                [2.2, 4.2],
                [-0.4, 1.6],
            ] as const)
                disc(x, y, 0.3, '#4f423e', 0)
            shape(
                'M-5 1 Q-8 -4 -6 -8.6 L-7.6 -10.4 L-4.4 -11.2 L-4.6 -14 L-1 -12.8 L1.2 -15 L3 -12.8 L6.4 -13.4 L5.8 -10.8 L8 -9.6 L6 -7.4 Q0.6 -9 -2 -5.6 L-2.8 0Z',
                GREY,
            )
            line(
                'M-5 -5 Q-4 -9.4 0 -11 M-3 -4.6 Q-1.4 -8.4 3.6 -9.6 M1.4 -12.6 L4 -11',
                GREY_HI,
                0.9,
            )
            line('M2.6 -6.2 L6.8 -5.4', '#5b5654', 1.5)
            line('M-1.2 -9.4 L7.2 -11', H.ink, 1.1)
            disc(2, -10.6, 1.9, '#bfe9f2', 0.7)
            disc(6.2, -11.4, 1.7, '#bfe9f2', 0.7)
        },
    },
    torso: {
        size: [32, 42],
        pivot: { x: 18, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-6.2 -13.4 Q0 -16.4 5.6 -13.4 Q7.4 -7 6.4 2 L7 7.6 Q0 9.6 -8.6 7 L-7 2 Q-8 -7 -6.2 -13.4Z',
                tube(ctx, skin, 8),
            )
            shape('M0.8 -14.8 L5.6 -13.4 Q7.2 -8 6.4 2 L4.6 3.4 L2.4 -3Z', '#cfdfe4', 0.6)
            line('M4.6 -10.4 l1.2 -1 M4 -7 l1.8 -1.2 M4.6 -3 l1.4 -.8', '#8fa9b2', 0.7)
            shape('M0.4 -14.8 L3.4 -2 L0.2 -5.4 L-1.8 -9.6Z', shade(skin, -0.34), 0.6)
            line('M3.4 -2 L5 7.6', shade(skin, -0.5), 0.8)
            line('M-4.8 -11.4 Q-5.6 -5 -5 5', shade(skin, 0.34), 0.9)
            shape('M-4.6 1.2 H0.4 V3 H-4.6Z', shade(skin, -0.24), 0.5)
            line('M-1.6 -14.2 Q0 -7 3.4 -6.6 M5 -13.6 Q6.4 -10 4.4 -6.8', H.ink, 1.8)
            line('M-1.6 -14.2 Q0 -7 3.4 -6.6 M5 -13.6 Q6.4 -10 4.4 -6.8', '#5d7480', 0.8)
            line('M4 -6.6 V-2.6', H.ink, 1.6)
            disc(4, -1.6, 1.7, H.steelHi, 0.7)
        },
    },
    gear: {
        size: [20, 42],
        pivot: { x: 12, y: 16 },
        at: { x: -7.4, y: 0 },
        draw({ line, disc }) {
            line('M-5 23 L4 -8 Q5.6 -13.4 1 -13.6 Q-3 -13.4 -3.6 -9.6', H.ink, 3.8)
            line('M-5 23 L4 -8 Q5.6 -13.4 1 -13.6 Q-3 -13.4 -3.6 -9.6', '#9b6238', 2.1)
            line('M-3.4 18 L3 -5', '#dba06a', 0.7)
            line('M-5.4 24 L-4.6 21.4', '#2c3438', 3)
            disc(3.2, -5.4, 1.4, H.amber, 0.6)
        },
    },
}

const surgeon: HospitalLook = {
    girth: 0.94,
    dress: (skin) => ({
        sleeve: skin,
        arm: skin,
        hand: '#dff3ee',
        cloth: skin,
        shoe: '#f3f1e8',
        sole: '#9fb4b0',
    }),
    head: {
        size: [32, 32],
        pivot: { x: 16, y: 23 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            face(pen, H.skinDeep)
            shape('M-0.6 -1.6 Q4 -3.2 8 -1.6 Q8.6 3 5.6 5.4 Q1.6 6.6 -1.4 3.6Z', '#eaf6f2', 0.7)
            line('M0.8 0.2 Q4 -0.8 7.6 0.2 M0.8 2.2 Q4 1.4 7.2 2.2', '#9dbdb8', 0.7)
            line('M-0.6 -1.4 L-5 -4.4 M-1.2 3.4 L-4.8 1', '#eaf6f2', 0.9)
            shape(
                'M-5.4 0 Q-9 -5 -6.4 -10.6 Q-3 -15.8 3 -14.6 Q8.4 -13 7.2 -6.4 Q0 -8.4 -3.4 -3.4Z',
                tube(ctx, skin, 8),
            )
            for (const [x, y] of [
                [-4.4, -7],
                [-1.4, -11],
                [3, -11.6],
                [1, -8.6],
                [5.4, -9],
            ] as const) {
                disc(x - 0.6, y, 0.8, '#ffffff', 0)
                disc(x + 0.6, y, 0.8, '#ffffff', 0)
                shape(`M${x - 1.3} ${y + 0.3}L${x} ${y + 1.8}L${x + 1.3} ${y + 0.3}Z`, '#ffffff', 0)
            }
            shape('M-6 -2.6 L-10 -0.6 L-9 -3 L-11 -4.6 L-6.4 -4.4Z', shade(skin, -0.2), 0.6)
            line('M-4 -8 Q1 -9.8 7.4 -7.4', H.ink, 1.6)
            shape('M4.8 -12 H9.4 V-8.4 H4.8Z', H.steel, 0.7)
            disc(9.6, -10.2, 1.4, '#fff3b8', 0.6)
            line('M2.8 -6 L6.4 -5.6', '#3b211a', 1.2)
        },
    },
    torso: {
        size: [30, 42],
        pivot: { x: 15, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5.6 -13.2 Q0 -15.8 5.4 -13.2 Q7.4 -7 6.4 0 L8.4 10.4 Q0 13.4 -8.6 10.4 L-6.6 0 Q-7.6 -7 -5.6 -13.2Z',
                tube(ctx, skin, 8),
            )
            shape(
                'M-0.4 -14.8 Q3 -13.6 5 -13.6 L4.8 -11.6 Q1.6 -11 -0.8 -12.8Z',
                shade(skin, -0.3),
                0.5,
            )
            line('M-3 1 Q-4 6 -5.4 9.6 M1 1.6 Q1.4 6 1 11 M4 1 Q5 5 6 9.6', shade(skin, -0.34), 0.9)
            line('M-4.4 -11 Q-5.4 -6 -4.8 -1.6', shade(skin, 0.36), 0.9)
            shape('M-6.8 -1 H6.6 V1 H-6.8Z', shade(skin, -0.36), 0.5)
            line('M-6 0 L-9.6 3.4 M-6 0 L-8.6 5.4', shade(skin, -0.2), 1.3)
            shape('M1.6 -8.6 H6.2 V-3.8 H1.6Z', shade(skin, -0.18), 0.5)
            line('M3 -8.6 V-11 M4.8 -8.6 V-10.4', H.steelHi, 0.9)
            disc(4.8, -10.8, 0.7, H.red, 0)
        },
    },
}

const intern: HospitalLook = {
    girth: 0.88,
    dress: (skin) => ({
        sleeve: skin,
        arm: '#f1efe4',
        hand: H.skin,
        cloth: skin,
        shoe: '#e9edf0',
        sole: '#5bb8c8',
        watch: H.amber,
        short: true,
    }),
    head: {
        size: [32, 30],
        pivot: { x: 15, y: 22 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            face(pen, H.skin)
            disc(4.6, -3.8, 1.8, '#ffffff', 0.6)
            disc(5.2, -3.7, 0.9, H.ink, 0)
            shape(
                'M-5 1.4 Q-8 -13 1 -13.4 Q8.4 -13.4 7 -7.2 Q4 -8 2.4 -9.6 Q0.6 -6.6 -1.4 -6 Q-2.6 -4 -3 1Z',
                CHESTNUT,
            )
            line('M-4.6 -5 Q-3.6 -11 2 -11.6 M-2.6 -7 Q0 -9 2 -10.4', CHESTNUT_HI, 0.9)
            line('M3 -7 Q4.6 -8 6 -7', CHESTNUT, 1)
            line('M-6.6 -7.4 L-0.4 -5.4', H.ink, 1.9)
            line('M-6.6 -7.4 L-0.4 -5.4', '#ffd13f', 1)
            shape('M-7.4 -9.4 Q-5 -11.8 -3 -11.6 L-4 -8.6 Q-5.8 -8 -6.4 -6.4Z', skin, 0.6)
            line('M3.8 1.6 Q5 3 6.2 1.4', '#a04a3c', 1)
            disc(2.2, 0, 1.1, H.blush, 0)
        },
    },
    hair: {
        size: [22, 22],
        pivot: { x: 17, y: 5 },
        at: { x: -5, y: -7 },
        draw({ shape, line }) {
            shape(
                'M0 -2.6 Q-7 -5 -10.4 1 Q-13 7 -9.6 13 Q-8.4 9.6 -6 9.4 Q-5 5 -3.4 3.4 Q-2 2.6 1 2Z',
                CHESTNUT,
            )
            line('M-2 -0.6 Q-7 -1 -9 5 M-3 1.4 Q-6 3 -7.4 8', CHESTNUT_HI, 0.9)
        },
    },
    hairTip: {
        size: [14, 14],
        pivot: { x: 8, y: 2 },
        at: { x: -7.4, y: 11.4 },
        draw({ shape }) {
            shape('M-2.4 -0.6 Q0.4 -2 2.6 -1.4 Q3 3.4 -3 8 Q-1.8 3.6 -2.4 -0.6Z', CHESTNUT)
        },
    },
    torso: {
        size: [30, 32],
        pivot: { x: 15, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5.4 -13.2 Q0 -15.6 5 -13.2 Q6.6 -8 5.8 -2 L6.8 4.6 Q0 6.6 -7 4.6 L-5.8 -2 Q-6.8 -8 -5.4 -13.2Z',
                tube(ctx, skin, 7),
            )
            shape('M0.4 -14.6 L4.8 -13.4 L3.4 -9Z', '#f1efe4', 0.6)
            line('M-4 -11.4 Q-5 -6 -4.4 3', shade(skin, 0.36), 0.9)
            line('M-0.6 -14 L3.4 -8.4 L5 -13', '#ffd13f', 1.1)
            shape('M1.8 -8 H6 V-2.4 H1.8Z', '#ffffff', 0.6)
            disc(3.2, -6, 0.9, H.blush, 0)
            line('M4.6 -6.6 H5.4 M2.6 -3.8 H5.2', '#7d9a98', 0.7)
            shape('M-3.8 -1.4 H1 V3 H-3.8Z', shade(skin, -0.2), 0.5)
            line('M-2.6 -1.4 V-3.6 M-1 -1.4 V-3', '#4c86d8', 1)
        },
    },
    gear: {
        size: [24, 32],
        pivot: { x: 17, y: 15 },
        at: { x: -6, y: -7 },
        draw({ shape, line, disc }) {
            shape('M-11 -8 Q-10.6 -11 -7 -11 H1 V11 H-8 Q-12 11 -12 7Z', '#f0c24a')
            line('M-9.4 -7 V5', '#fff0b8', 1.1)
            shape('M-11.4 0 H-3 V8.6 H-11.4Z', '#c48f2e', 0.7)
            line('M-9.6 2.4 H-5', '#8a5f1c', 0.8)
            shape('M-8.4 -14 H-1.6 V-11 H-8.4Z', '#c8494a', 0.7)
            shape('M-7 -11 L-6 -13 H1 V-11Z', '#4b82c4', 0.7)
            disc(-7.4, 5.8, 1.3, '#8fe6cf', 0.5)
        },
    },
}

const patient: HospitalLook = {
    girth: 1,
    dress: (skin) => ({
        sleeve: skin,
        arm: H.skin,
        cuff: '#ffffff',
        hand: H.skin,
        cloth: H.skin,
        shoe: '#ff9fb4',
        sole: '#ffffff',
        short: true,
        bare: true,
        fluffy: true,
    }),
    head: {
        size: [32, 32],
        pivot: { x: 15, y: 23 },
        draw(pen) {
            const { shape, line, disc } = pen
            face(pen, H.skin)
            shape('M-4.8 0.6 Q-7.6 -2 -6 -6 L-2.4 -5 L-2.6 0Z', '#4b3a34', 0.6)
            shape(
                'M-1 -12.4 Q-3.4 -17 0 -17.4 Q-0.6 -14.8 2 -14.4 Q3 -17.4 5.6 -16 Q3.4 -14.4 4.6 -12Z',
                '#4b3a34',
                0.6,
            )
            shape('M-6.2 -5 Q-6.8 -13 1 -13.4 Q7.8 -13.2 7.4 -6.2 Q0.6 -8.6 -6.2 -5Z', '#f8f5ea')
            line(
                'M-5.8 -8 Q1 -11.6 7 -8.4 M-4.4 -11 Q1 -13 5.8 -11 M-3 -12.4 L5.6 -7.4',
                '#b9c3b8',
                0.8,
            )
            disc(4.4, -9.8, 1.6, '#ef8a84', 0)
            disc(4.6, -3.6, 2, '#ffffff', 0.6)
            disc(5, -3.4, 0.8, H.ink, 0)
            line('M2.2 -0.6 Q4 0.6 6 -0.6', '#a98a92', 0.8)
            line('M2.6 2.2 Q4.4 1 6 2.4', '#a04a3c', 1)
            line('M4.6 1.8 L10.4 0.2', H.ink, 2.1)
            line('M4.6 1.8 L10.4 0.2', '#ffffff', 1.1)
            line('M9 0.6 L10.4 0.2', H.red, 1.2)
        },
    },
    torso: {
        size: [32, 42],
        pivot: { x: 16, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-6 -13.4 Q0 -16 5.6 -13.4 Q7.8 -7 7.4 0 L9.6 10 Q0 13 -10 10.4 L-7.4 0 Q-8 -7 -6 -13.4Z',
                tube(ctx, skin, 9),
            )
            line('M-2 0 Q-3 5 -4.4 9.6 M4 0 Q5 5 6 9.4', shade(skin, -0.32), 0.8)
            for (const [x, y] of [
                [-3.4, -10],
                [1, -8],
                [-4, -4],
                [4.4, -4],
                [0.6, -1.4],
                [-4.6, 3],
                [3, 4],
                [-1, 6.6],
                [6.6, 7.8],
                [-7, 8],
            ] as const)
                line(`M${x - 1} ${y}h2M${x} ${y - 1}v2`, '#ffffffd0', 0.9)
            line('M-9.4 9.2 Q0 11.8 9 8.8', '#ffffff', 1)
            shape('M0.6 -14.8 L5 -13.6 L4 -10.8Z', H.skin, 0.5)
            line('M-6 -9 L-8.6 -7.4 M-6 -9 L-8.8 -10.4', '#ffffff', 1.1)
        },
    },
    gear: {
        size: [28, 58],
        pivot: { x: 16, y: 36 },
        at: { x: -9.6, y: -2 },
        draw({ shape, line, disc }) {
            line('M0 19 V-30 M-7 -28 H7', H.ink, 3)
            line('M0 19 V-30 M-7 -28 H7', H.steel, 1.4)
            shape('M-10.4 -27 H-3 V-16 Q-3 -14 -5 -14 H-8.4 Q-10.4 -14 -10.4 -16Z', '#dff6f0', 0.8)
            shape(
                'M-9.6 -21.4 H-3.8 V-16.4 Q-3.8 -14.8 -5.2 -14.8 H-8.2 Q-9.6 -14.8 -9.6 -16.4Z',
                '#ffbf4d',
                0,
            )
            line('M-8.6 -25 V-17', '#ffffff', 1)
            line('M-6.6 -14 Q-6.6 -4 2 -3 Q8 -2 9 3', H.ink, 1.7)
            line('M-6.6 -14 Q-6.6 -4 2 -3 Q8 -2 9 3', '#ffd890', 0.8)
            disc(5.4, -26, 1.8, '#ff9fb4', 0.6)
        },
    },
}

export const HOSPITAL_LOOKS = [
    resizeLook(diagnostician, 0.92, 0.94, 0.94),
    resizeLook(surgeon, 0.9, 0.9),
    resizeLook(intern, 0.94, 0.96, 0.9),
    resizeLook(patient, 0.92, 0.9, 0.9),
]

function face({ shape, disc }: LookPen, tone: string) {
    shape(
        'M-4.6 -4 Q-4.6 -10 1 -10 Q6.6 -10 6.4 -3.6 L8.2 -0.8 L6.4 0 Q6.2 5 1.2 5.2 Q-4.6 4 -4.6 -4Z',
        tone,
    )
    disc(4.6, -3.8, 0.95, H.ink, 0)
}
