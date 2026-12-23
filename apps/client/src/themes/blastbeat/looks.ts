import { hGradient, shade } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { circle } from './draw'
import { M } from './palette'

export interface Kit {
    tone: string
    hand: string
    sleeve?: string
    band?: string
    spikes?: boolean
    cloth: string
    shorts?: boolean
    robe?: boolean
    seam: string
    shoe: string
    sole: string
    lace: string
}

interface MetalLook extends LookDraw {
    kit(skin: string): Kit
}

export const LOOK_NAMES = ['Screamer', 'Shredder', 'Reaper', 'Band Mum', 'Purist', 'Roadie']

const PALE = '#f2cdb4'
const TAN = '#dda27c'
const RUDDY = '#e2a182'
const CORPSE = '#efece6'
const SKULL = '#e9dfca'
const BLACK_HAIR = '#1d1824'
const BLACK_HI = '#5a4d70'
const BLOND = '#dcb468'
const BLOND_HI = '#ffe5a6'
const BLOND_DARK = '#a37a38'
const JEANS = '#4a4860'

const screamer: MetalLook = {
    girth: 0.86,
    kit: (skin) => ({
        tone: PALE,
        hand: PALE,
        band: '#2a2433',
        cloth: JEANS,
        seam: '#6d6a88',
        shoe: skin,
        sole: '#ffffff',
        lace: '#ffffff',
    }),
    head: {
        size: [36, 34],
        pivot: { x: 18, y: 24 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            shape(
                'M-2 -10Q-9.5 -13 -12 -8.4L-8.6 -8L-13.4 -4.4L-9 -4.4L-12.4 .6L-8 -.6L-9.4 4.4L-3 2Z',
                BLACK_HAIR,
            )
            face(pen, PALE)
            line('M3.2 1.9Q5 3.4 6.8 1.7', '#8c4a46', 1)
            disc(5.6, 3.4, 0.6, M.steelHi, 0.35)
            shape(
                'M-6 -1Q-8.6 -13.4 .4 -14.6Q8.4 -14.6 9.4 -7.4Q10 -3.4 8.2 1.4Q6.6 -3 2.4 -5.6Q0 -7 -2.8 -5.4L-3.4 -.6Z',
                BLACK_HAIR,
            )
            line(
                'M-4.6 -8.6Q-1 -12.4 4.4 -11.4M-1 -8.2Q4.4 -9 7.6 -3.4M-5.2 -5Q-4.8 -7 -3 -8.4',
                BLACK_HI,
                0.9,
            )
            line('M1.6 -12.6Q7.6 -10.8 8.6 -2.6', skin, 1.8)
            line('M1.8 -4.4Q3 -3.6 4 -3.6', M.ink, 1)
        },
    },
    torso: {
        size: [30, 34],
        pivot: { x: 15, y: 19 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            const tee =
                'M-5.4 -12.8Q0 -15.4 5 -12.8Q6.6 -7 5.4 1.6Q0 3.4 -5.6 1.6Q-6.8 -7 -5.4 -12.8Z'
            shape('M-2 -15.4H3V-11H-2Z', PALE)
            shape(tee, tube(ctx, skin, 7.6))
            line('M-2.4 -13.4Q.8 -11 3.8 -13.4', '#1d1824', 1.2)
            wings(pen, 0.4, -6.4, 0.86, '#1d1824')
            belt(pen, 5.8, 1.4, '#f2efe8')
        },
    },
    gear: {
        size: [16, 20],
        pivot: { x: 10, y: 3 },
        at: { x: -4.6, y: 2 },
        draw({ skin, shape, line }) {
            shape('M-2 -.6H2.4L2 7L-.2 5.4L-2 11.4L-4.6 7.8L-7 8.6Z', skin, 0.7)
            line('M-.8 1.2L-2.6 8M1 1.4L.6 5M-2.2 3L-5 7.4', '#ffffffaa', 0.7)
        },
    },
}

const shredder: MetalLook = {
    girth: 0.94,
    kit: () => ({
        tone: TAN,
        hand: TAN,
        band: '#2a2433',
        spikes: true,
        cloth: '#3b3846',
        seam: '#8b88a0',
        shoe: '#f1eee6',
        sole: '#ffffff',
        lace: '#2a2433',
    }),
    head: {
        size: [36, 36],
        pivot: { x: 18, y: 24 },
        draw(pen) {
            const { skin, shape, line } = pen
            face(pen, TAN)
            shape('M2 1.6Q4.4 .6 7 1.6Q7 6.4 2.8 8.4Q-1.6 7 -3 2.6Q-.6 3.6 2 1.6Z', BLOND_DARK, 0.6)
            line('M3.2 3Q4.8 3.6 6 2.8', '#7a3a32', 0.9)
            shape(
                'M-6 1.6Q-8.8 -13 .8 -13.8Q8 -13.6 7.4 -7.4Q3 -8.4 -.4 -6Q-2.4 -3 -2 3L-3 9L-6.4 8Z',
                BLOND,
            )
            line(
                'M-5 -5Q-3.6 -11 2.4 -12M-4.6 4Q-5.2 -3 -2.4 -7.4M-3.4 6.6Q-4 2 -3.2 -1',
                BLOND_HI,
                0.9,
            )
            shape('M-6.6 -7Q.4 -11 7.6 -9.4L7.4 -6.4Q.4 -8 -6.4 -4Z', skin)
            line('M-4.6 -6.4Q.6 -8.8 6 -8.2', '#ffffff90', 0.8)
            line('M2.6 -5.4L6.2 -4.8', BLOND_DARK, 1.2)
        },
    },
    hair: {
        size: [26, 30],
        pivot: { x: 18, y: 4 },
        at: { x: -3.6, y: -5 },
        draw({ shape, line }) {
            shape(
                'M3 -2Q-4 -4.4 -7 1.6Q-10 8 -10.4 15L-8.4 13.4L-8.6 21L-5.6 16.6L-4.4 22L-2 16Q1.6 10 3.4 4Z',
                BLOND,
            )
            line(
                'M1 0Q-4.6 1 -6.6 9L-7.4 15M1.6 3Q-3 6.4 -4.8 16M-2 -1.4Q-6 1 -7.6 7',
                BLOND_HI,
                0.9,
            )
            line('M2.4 5.6Q-.6 10 -2.4 14.6', BLOND_DARK, 0.9)
        },
    },
    hairTip: {
        size: [16, 18],
        pivot: { x: 9, y: 3 },
        at: { x: -6, y: 15 },
        draw({ shape, line }) {
            shape('M-3.6 -1Q.6 -2.4 4 -.4L2.6 6L1 4.4L-.8 11.6L-2.2 6.4L-5 9.4Z', BLOND, 0.7)
            line('M-1.8 .4L-3.4 6.4M1.2 .4L-.4 7.4', BLOND_HI, 0.8)
        },
    },
    torso: {
        size: [32, 34],
        pivot: { x: 16, y: 19 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape('M-2 -15.4H3.4V-11H-2Z', TAN)
            shape('M-4 -13.6Q1 -15.4 5 -12.8L6 2Q0 3.8 -5.6 2Z', '#2a2433')
            wings(pen, 2.8, -7, 0.56, '#d8d2c6')
            shape(
                'M-6.4 -12.4Q-3.4 -15.6 0 -14.2L-1.2 -5L-.4 1.8Q-3.6 2.8 -6.8 1.4Q-7.8 -6 -6.4 -12.4Z',
                tube(ctx, skin, 7),
            )
            shape('M3 -14Q5.6 -14 6.2 -11.6Q7.4 -6 6.4 1.2L4.8 1.6L4.4 -6Z', skin)
            line('M-5.6 -11.4L-5.8 .6M-1.9 -12L-2.2 .8', shade(skin, 0.4), 0.7)
            shape('M-5.4 -10.4H-2.4V-7.4H-5.4Z', M.bone, 0.45)
            line('M-4.6 -8.2V-9.6L-3.900 -8.8L-3.2 -9.600V-8.2', M.crimson, 0.7)
            disc(-3.9, -4.4, 1.6, M.gold, 0.45)
            shape('M-5.2 -1.6H-2.6V.2H-5.2Z', '#6fd0c0', 0.4)
            belt(pen, 6, 1.8, '#34303e')
        },
    },
}

const reaper: MetalLook = {
    girth: 1,
    kit: (skin) => ({
        tone: SKULL,
        hand: SKULL,
        sleeve: skin,
        cloth: skin,
        robe: true,
        seam: shade(skin, -0.4),
        shoe: '#f3f0ea',
        sole: M.crimson,
        lace: '#2a2433',
    }),
    head: {
        size: [38, 38],
        pivot: { x: 18, y: 26 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-8 5Q-12.4 -7 -6 -13.4Q-1 -18.6 7.4 -14.8Q10.6 -13 10 -9L8.4 -11Q5 -5 6 4.6Q1 9 -8 5Z',
                tube(ctx, skin, 12),
            )
            shape('M9.4 -10.6Q2 -13.6 -1.8 -8Q-4 -2 0 5Q4 7.6 7 4.6Z', '#1b1420', 0.4)
            shape(
                'M.2 -5.4Q.6 -10.6 5.4 -10.8Q10.2 -10.2 10 -5Q9.8 -2.6 8.8 -1.6L8.6 2.4Q6.4 4.4 3.2 3.4L2.6 .4Q0 -1.4 .2 -5.4Z',
                SKULL,
            )
            line('M1.8 -7.6Q3 -9.6 5.6 -9.6', '#ffffff', 1)
            disc(3.8, -5, 1.75, '#1b1420', 0)
            disc(8, -5, 1.4, '#1b1420', 0)
            disc(4.2, -5.2, 0.5, '#ffd27a', 0)
            disc(8.2, -5.2, 0.45, '#ffd27a', 0)
            shape('M6.2 -2.8L7.2 -1L5.6 -1Z', '#1b1420', 0)
            line('M3.6 1.2Q5.8 2.200 8.2 .8', '#5b4a44', 0.8)
            line('M5 .9V2.200M6.6 .9V2', '#5b4a44', 0.5)
            line('M-7 2Q-9.4 -6 -4.6 -12', shade(skin, 0.4), 1.1)
            line('M-3.8 5Q-6 -3 -3.4 -8.6', shade(skin, -0.4), 1)
        },
    },
    torso: {
        size: [34, 38],
        pivot: { x: 17, y: 19 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-6 -12.6Q0 -16.2 5.6 -12.6Q8 -4 8.2 8L5.6 6.4L3.4 10.4L.6 7L-2.6 11L-5 7L-8.4 9.4Q-8.4 -4 -6 -12.6Z',
                tube(ctx, skin, 10),
            )
            line('M-3.6 -10Q-5.2 -1 -5 5.4M3.6 -10Q5.2 -2 5.2 4.6', shade(skin, -0.36), 0.9)
            line('M-5.2 -10.6Q-6.6 -4 -6.6 3', shade(skin, 0.42), 0.9)
            line('M-7.2 -.2Q0 2.4 7.4 -.4', '#e4d6ae', 1.8)
            line('M4 .6L4.6 6', '#e4d6ae', 1.3)
            line('M-2.4 -13.6L1 -7.6L4 -13.2', '#1b1420', 1.1)
            shape('M-1.6 -7.600H3.6V-1.4H-1.6Z', M.boneHi, 0.6)
            shape('M-1.6 -7.6H3.6V-5.8H-1.6Z', M.crimson, 0)
            line('M-.6 -4.2H2.6M-.6 -2.8H1.6', '#5b4a44', 0.7)
        },
    },
}

const mum: MetalLook = {
    girth: 0.94,
    kit: (skin) => ({
        tone: PALE,
        hand: PALE,
        sleeve: skin,
        cloth: '#8a7f92',
        seam: '#aca2b4',
        shoe: '#6b4a3c',
        sole: '#d9c7a8',
        lace: '#8f6a56',
    }),
    head: {
        size: [36, 36],
        pivot: { x: 18, y: 25 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            const curls = '#a9a2a8'
            shape(
                'M-6.6 1.4Q-11 .6 -10 -3.600Q-12.4 -7.4 -8.8 -9.8Q-8.6 -14 -4.4 -13.8Q-1.4 -17 2 -14.8Q6.6 -15.6 7.6 -11.6Q10 -9 7.4 -6.6L-2.4 -4.4L-3 2Z',
                curls,
            )
            face(pen, PALE)
            shape(
                'M-4.6 -3Q-4.6 -7 -1.4 -7.6Q3 -6.4 7.2 -8.4Q5 -12.6 .4 -11.8Q-5.6 -11.4 -6 -5Z',
                curls,
                0.5,
            )
            line(
                'M-8 -4.4Q-9.4 -6.6 -7 -8M-6.6 -10Q-5.6 -12 -3.4 -11.6M-1 -13.4Q1.4 -14 2.6 -12.6M4 -12.8Q6 -12.4 5.8 -10.4',
                '#ded8dc',
                1,
            )
            ctx.globalAlpha = 0.5
            disc(4.8, -3, 2.3, '#dff2ff', 0)
            ctx.globalAlpha = 1
            line(circle(4.8, -3, 2.3), '#7a3a52', 0.9)
            line('M2.4 -3.4L-1.6 -4', '#7a3a52', 0.9)
            disc(5, -3, 0.8, M.ink, 0)
            line('M3 1.8Q5 3.6 6.6 1.4', '#b53f4e', 1.2)
            line('M-2.4 -5.4Q-1.6 -15.8 2 -15.4', M.ink, 2.6)
            line('M-2.4 -5.4Q-1.6 -15.8 2 -15.4', '#4b4656', 1.4)
            shape('M-5 -5Q-5 -7.4 -2.4 -7.4Q.2 -7.4 .2 -5V-.6Q.2 1.8 -2.4 1.8Q-5 1.8 -5 -.6Z', skin)
            line('M-3.6 -5Q-3.4 -6 -2.200 -6.2', '#ffffff', 0.9)
        },
    },
    torso: {
        size: [32, 36],
        pivot: { x: 16, y: 19 },
        draw({ ctx, skin, shape, line, disc }) {
            shape('M-1.6 -15.4H3V-11H-1.6Z', PALE)
            shape('M-4 -13.4Q1 -15 5 -12.6L6.4 4Q0 5.6 -6 4Z', '#f4ece0')
            shape(
                'M-5.8 -12.8Q-2.4 -15.4 0 -13.8L-.4 -4L.6 5.4Q-4 6.4 -7.2 4.8Q-7.8 -5 -5.8 -12.8Z',
                tube(ctx, skin, 8),
            )
            shape('M3.2 -13.8Q5.4 -13.4 6 -11.4Q7.8 -4 7.4 4.8L4.4 5.4L4 -4Z', skin)
            line('M-7 3Q-4 4.4 .4 3.8M4.4 3.8L7.4 3', shade(skin, -0.36), 0.9)
            line('M-4.6 -11.4Q-6 -5 -5.6 2', shade(skin, 0.42), 0.9)
            for (const y of [-7.6, -4, -0.4]) disc(-0.6, y, 0.7, '#f7e7b8', 0.35)
            for (const [x, y] of [
                [-1.4, -12.2],
                [0, -11.2],
                [1.6, -10.9],
                [3, -11.5],
            ] as const)
                disc(x, y, 0.75, '#ffffff', 0.35)
        },
    },
    gear: {
        size: [20, 22],
        pivot: { x: 13, y: 3 },
        at: { x: -4.4, y: -3 },
        draw({ shape, line, disc }) {
            line('M1 -1Q-6 -1 -7.4 6', M.ink, 2)
            line('M1 -1Q-6 -1 -7.4 6', '#8c5a3e', 1)
            shape('M-11 5.4H-.4L.6 14.6Q-5.6 16.4 -12 14.6Z', '#8c5a3e')
            line('M-10 6.8H-1.6', '#c79068', 1)
            shape('M-11.2 5.2H-.2L-.8 9.4Q-5.6 11 -10.600 9.4Z', '#a06a48', 0.6)
            disc(-5.6, 9.8, 1, M.goldHi, 0.4)
        },
    },
}

const purist: MetalLook = {
    girth: 1,
    kit: (skin) => ({
        tone: CORPSE,
        hand: '#2a2433',
        sleeve: '#2f2a38',
        band: '#1f1a28',
        spikes: true,
        cloth: '#37323f',
        seam: skin,
        shoe: '#29242f',
        sole: '#6c6678',
        lace: M.steel,
    }),
    head: {
        size: [36, 36],
        pivot: { x: 18, y: 24 },
        draw(pen) {
            const { shape, line, disc } = pen
            face(pen, CORPSE)
            shape(
                'M1.800 -5.8Q4.6 -7.4 7 -5.4Q7.4 -3 6 -1.8L6.6 1.4L4.6 -1.2L3.4 .8L2.8 -1.8Q1.4 -3 1.8 -5.8Z',
                '#17121c',
                0,
            )
            disc(4.8, -3.6, 0.85, '#f4f1ea', 0)
            line('M2.4 3.4Q4.4 1.6 6.8 2.4', '#17121c', 1.5)
            line('M3 3.2L2.4 5M5 2.4V4.4', '#17121c', 0.8)
            line('M-.6 -7.4L3 -8.2', '#17121c', 1)
            shape(
                'M-5.8 2.6Q-8.6 -12.4 .6 -13.4Q7.6 -13.4 7 -8.2Q2.4 -9.4 -.6 -6.4Q-2.6 -2 -1.8 5L-3.4 11L-6 9Z',
                BLACK_HAIR,
            )
            line('M-4.8 -4Q-3.6 -10.6 2 -11.6M-4 5.4Q-4.8 -2 -2.4 -7', BLACK_HI, 0.9)
        },
    },
    hair: {
        size: [24, 30],
        pivot: { x: 17, y: 4 },
        at: { x: -3.6, y: -5 },
        draw({ shape, line }) {
            shape(
                'M3 -2Q-3.6 -4 -6 2Q-8.400 9 -8.4 21L-6 17.6L-4.6 23L-2.4 17Q1.6 10 3.4 4Z',
                BLACK_HAIR,
            )
            line('M1 0Q-4 2 -5.6 9L-6.200 15M1.4 4Q-2.4 8 -3.8 16', BLACK_HI, 0.9)
        },
    },
    hairTip: {
        size: [14, 16],
        pivot: { x: 8, y: 3 },
        at: { x: -5, y: 15 },
        draw({ shape, line }) {
            shape('M-3.4 -1Q.4 -2 3 0L1.6 6L.4 4.6L-1.4 11L-2.6 6.4L-4.6 9Z', BLACK_HAIR, 0.7)
            line('M-1.6 .4L-2.8 6.2', BLACK_HI, 0.8)
        },
    },
    torso: {
        size: [36, 36],
        pivot: { x: 18, y: 20 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape(
                'M-6 -12.8Q0 -15.6 5.4 -12.8Q7.4 -7 6.4 2Q0 3.8 -6.6 2Q-7.6 -7 -6 -12.8Z',
                tube(ctx, '#37323f', 9),
            )
            line('M-4.600 -11Q-6 -5 -5.4 .6', '#6a6278', 0.9)
            shape('M-6 -12.6L-2 -14.2L6.6 -1.4L6.200 2.4L3 2.4Z', skin, 0.7)
            line('M-3 -12.4L5.4 .6', '#ffffff80', 0.7)
            for (const [x, y] of [
                [-5, -9],
                [-3.2, -5.6],
                [-1, -2.2],
            ] as const)
                disc(x, y, 0.7, M.steelHi, 0.3)
            for (const [x, a] of [
                [-7.6, -0.7],
                [-4.6, -0.3],
                [3.8, 0.3],
                [6.8, 0.7],
            ] as const) {
                ctx.save()
                ctx.translate(x * 0.8, -12.4 + Math.abs(x) * 0.12)
                ctx.rotate(a)
                shape('M-1.3 .8L0 -5.6L1.3 .8Z', M.steelHi, 0.6)
                ctx.restore()
            }
            for (let x = -6; x <= 6; x += 1.7)
                shape(`M${x - 0.6} .4h1.2v3.200l-.6 .9l-.6 -.9Z`, M.gold, 0.35)
        },
    },
    gear: {
        size: [24, 34],
        pivot: { x: 16, y: 4 },
        at: { x: -3.6, y: -11.6 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M4 -1.6Q-3 -3.4 -5.6 2Q-10 12 -12 25L-9 22.4L-7.4 26.4L-4.6 22.6L-2.6 26L-.6 21.6L2 23Q4.6 10 4.6 2Z',
                tube(ctx, skin, 12),
            )
            line('M-3.6 2Q-7 12 -8 21M0 2Q-2.6 12 -2.8 21', shade(skin, -0.4), 0.9)
        },
    },
}

const roadie: MetalLook = {
    girth: 1.1,
    kit: (skin) => ({
        tone: RUDDY,
        hand: RUDDY,
        sleeve: undefined,
        band: skin,
        cloth: '#7d7758',
        shorts: true,
        seam: '#a59e78',
        shoe: '#8f6238',
        sole: '#3a2c26',
        lace: M.goldHi,
    }),
    head: {
        size: [36, 36],
        pivot: { x: 16, y: 23 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            face(pen, RUDDY)
            shape(
                'M-4.6 -1.600Q-3 1 .6 .4Q4.6 -.8 7.4 1Q9 7.4 3.4 11Q-4 9.600 -4.6 -1.6Z',
                '#a8552a',
            )
            line('M-1.6 3Q-.6 7 2.2 9M1.8 3.6Q2.4 6.4 4 8M5 3.6L5.6 6', '#e0884c', 0.9)
            line('M2.6 2.4Q4.6 3 6.4 2', '#5a2418', 1)
            line('M2.6 -5.4L6.4 -5.2', '#a8552a', 1.4)
            shape('M-6.2 -5.200Q-6.4 -12.6 1 -12.8Q7 -12.4 7.4 -7.6L-3.4 -5.6Z', skin)
            shape('M-5.2 -7.4Q-11 -8 -11.4 -4.8Q-8 -3.6 -5 -4.8Z', skin)
            line('M-3.6 -9.6Q-1 -11.6 3 -11.4', '#ffffff80', 0.9)
            disc(-2.4, -1.8, 2.1, '#2a2433')
            line('M-2.4 -.4Q1.4 2.4 6.6 .2', '#2a2433', 1.1)
            disc(7, 0, 0.9, '#2a2433', 0.3)
        },
    },
    torso: {
        size: [34, 36],
        pivot: { x: 17, y: 19 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape(
                'M-6.4 -12.8Q0 -15.6 6 -12.8Q9.400 -6 9 1.4Q0 4.2 -7.4 1.8Q-8 -7 -6.4 -12.8Z',
                tube(ctx, skin, 10),
            )
            line('M-4.8 -11Q-6.2 -5 -6 .4', shade(skin, 0.42), 0.9)
            line('M-1 -8.4H5.6M.4 -6H4.4', '#1d1824', 1.6)
            line('M-7.4 1.2Q0 3.8 8.8 1', M.ink, 2.6)
            line('M-7.4 1.2Q0 3.8 8.8 1', '#6b4a3c', 1.5)
            disc(-3.2, 4.4, 2.9, '#d9d6cf')
            disc(-3.2, 4.4, 1.2, '#4a4552', 0.5)
            line('M4.4 3L4 7M5.6 3L6.2 6.6', M.goldHi, 1)
        },
    },
}

export const METAL_LOOKS = [
    resizeLook(screamer, 0.9, 0.94),
    resizeLook(shredder, 0.9, 0.95),
    resizeLook(reaper, 0.88, 0.9),
    resizeLook(mum, 0.88, 0.94),
    resizeLook(purist, 0.9, 0.94, 0.82),
    resizeLook(roadie, 0.92, 0.96),
]

function face({ ctx, shape, disc }: LookPen, tone: string) {
    shape(
        'M-4.6 -4Q-4.6 -10 1 -10Q6.6 -10 6.4 -3.6L8 -.8L6.4 0Q6.2 5 1.2 5.2Q-4.6 4 -4.6 -4Z',
        hGradient(ctx, -5, 8, [
            [0, shade(tone, -0.22)],
            [0.5, tone],
            [1, shade(tone, 0.14)],
        ]),
    )
    shape('M-2.8 -3.4Q-5 -4.6 -5 -2.2Q-4.6 0 -2.6 -.6Z', shade(tone, -0.12), 0.5)
    disc(4.6, -3.4, 0.95, M.ink, 0)
}

function wings({ ctx, line, disc }: LookPen, x: number, y: number, size: number, color: string) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    line(
        'M0 -1Q-3.4 -4.6 -5.6 -3.4M0 .4Q-3 -2 -5.2 -.8M0 1.8Q-2.4 .4 -4.2 1.6M0 -1Q3.4 -4.6 5.6 -3.4M0 .4Q3 -2 5.2 -.8M0 1.8Q2.4 .4 4.2 1.6',
        color,
        1.3,
    )
    disc(0, -0.4, 1.7, color, 0)
    line('M0 1V4.6', color, 1.8)
    ctx.restore()
}

function belt({ shape, line }: LookPen, half: number, y: number, color: string) {
    shape(
        `M${-half} ${y - 1}Q0 ${y + 0.8} ${half} ${y - 1}V${y + 1.6}Q0 ${y + 3.4} ${-half} ${y + 1.6}Z`,
        color,
        0.6,
    )
    let studs = ''
    for (let x = -half + 1.2; x < half; x += 1.7)
        studs += `M${x} ${y + 1.1 - (x / half) ** 2 * 0.8}h.1`
    line(studs, color === '#34303e' ? M.steelHi : '#77728a', 1.1)
}
