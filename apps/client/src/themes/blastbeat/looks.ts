import { hGradient, shade } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { brokenHeart, rose } from './flora'
import { M } from './palette'

export interface Kit {
    tone: string
    hand: string
    sleeve?: string
    stripe?: string
    band?: string
    spikes?: boolean
    cloth: string
    seam: string
    shoe: string
    sole: string
    lace: string
}

interface MetalLook extends LookDraw {
    kit(skin: string): Kit
}

export const LOOK_NAMES = ['Frontman', 'Widow', 'Fallen Angel', 'Reaper']

const PALE = '#f6dcd0'
const PORCELAIN = '#f8e8e4'
const BONE = '#ece4d6'
const HAIR = '#1b1623'
const HAIR_HI = '#5f5280'
const SILVER = '#d9d4e4'
const SILVER_DARK = '#8f88a6'
const LEATHER = '#2c2636'
const LEATHER_HI = '#6a6080'
const DENIM = '#35303f'

const frontman: MetalLook = {
    girth: 0.84,
    kit: (skin) => ({
        tone: PALE,
        hand: PALE,
        sleeve: LEATHER,
        band: '#17121d',
        spikes: true,
        cloth: DENIM,
        seam: '#6d6584',
        shoe: skin,
        sole: '#ffffff',
        lace: '#ffffff',
    }),
    head: {
        size: [42, 40],
        pivot: { x: 21, y: 27 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            shape(
                'M-1 -12Q-8 -17 -13.4 -13.6L-9.6 -11.6L-16 -8L-11 -7.4L-15.6 -2.6L-10.4 -3.6L-13 2.4L-8.4 .4L-9 6.4L-3 2Z',
                HAIR,
            )
            line('M-6 -12L-11 -11M-7 -8L-12.6 -6.4M-7 -3.6L-11 -.6', skin, 1.1)
            face(pen, PALE)
            sadEye(pen)
            line('M3 2.6Q4.8 1.4 6.4 2.2', '#8c3c4a', 1)
            disc(5.4, 3.7, 0.6, M.steelHi, 0.35)
            shape(
                'M-6.4 0Q-9.6 -15.4 .4 -17Q9.6 -17 10.8 -8.6Q11.6 -3 9.8 3.6Q9.4 -1.6 7.4 -4.6Q4 -6.4 0 -7Q-3.4 -5.4 -3.8 .6Z',
                HAIR,
            )
            shape('M.4 -14.8Q7.6 -14 9.4 -7.4Q10.2 -3 9.6 1.4Q8.4 -5 3 -8.8Z', skin, 0.5)
            line('M2.6 -13Q7.4 -10.4 8.8 -4', shade(skin, 0.45), 0.8)
            line('M-5.4 -6Q-4.6 -13 .6 -14.4M-3.8 -7Q-2.2 -11 1.4 -11.6', HAIR_HI, 0.9)
        },
    },
    torso: {
        size: [32, 34],
        pivot: { x: 16, y: 19 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            shape('M-2 -15.4H3V-11H-2Z', PALE)
            shape('M-3.4 -13.6Q1 -15 4.6 -13L5.4 1.8Q0 3.4 -4 2Z', tube(ctx, skin, 7))
            shape(
                'M-2.4 -14.4L1 -10.4L4.4 -14.2L5 -11.6L2.2 -9.6L1 -10.4L-1 -9.2L-3.4 -12Z',
                shade(skin, 0.5),
                0.5,
            )
            shape('M.2 -10.4H2.2L3 -3.4L1.4 -1L-.2 -3.4Z', '#17121d', 0.4)
            jacket(pen)
            rose(ctx, -3.6, -8.4, 2.3)
            belt(pen, 5.8, 1.6, '#f2efe8')
        },
    },
    gear: {
        size: [16, 20],
        pivot: { x: 10, y: 3 },
        at: { x: -4.6, y: 2 },
        draw({ skin, shape, line }) {
            shape('M-2 -.6H2.4L2 7L-.2 5.4L-2 11.4L-4.6 7.8L-7 8.6Z', skin, 0.7)
            line('M-.8 1.2L-2.6 8M1 1.4L.6 5M-2.2 3L-5 7.4', '#17121daa', 0.9)
        },
    },
}

const widow: MetalLook = {
    girth: 0.82,
    kit: (skin) => ({
        tone: PORCELAIN,
        hand: PORCELAIN,
        sleeve: '#241e2d',
        stripe: skin,
        cloth: '#241e2d',
        seam: '#241e2d',
        shoe: '#2c2636',
        sole: skin,
        lace: M.steelHi,
    }),
    head: {
        size: [42, 40],
        pivot: { x: 20, y: 27 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            face(pen, PORCELAIN)
            sadEye(pen)
            line('M4.8 -1.6L4.4 2.2M3.4 -1.8L3.2 .4', '#3a2f44', 0.7)
            shape('M3.8 2.2Q5.4 1.2 6.8 2.2Q5.6 4 3.8 2.2Z', '#a81f33', 0)
            shape(
                'M-6.4 6Q-10.4 -14 .2 -16Q9.6 -16 10 -8.4Q9.800 -5 8.4 -3.400Q6.6 -8 1.6 -8.600Q-2 -6 -2.200 4L-3 9.600L-6 10Z',
                HAIR,
            )
            line(
                'M-5.6 2Q-6.800 -10 0 -13.4M-3.6 1Q-4.4 -7 .6 -10.6M3 -13.8Q7.4 -12.6 8.4 -7.4',
                HAIR_HI,
                0.9,
            )
            line('M-4.4 7Q-5.200 -4 -1.4 -9.400', skin, 1.5)
            rose(ctx, -3.4, -11.6, 4.4, '#c22a40')
            shape('M-7.6 -10.4Q-10.6 -11 -11.4 -8.4Q-8.8 -7.4 -7 -8.600Z', '#5d7450', 0.5)
        },
    },
    hair: {
        size: [26, 32],
        pivot: { x: 18, y: 4 },
        at: { x: -3.4, y: -5 },
        draw({ skin, shape, line }) {
            shape(
                'M3 -2Q-4.600 -4 -7 2Q-10 10 -9.400 24L-6.800 20L-5.400 26L-3 19Q1.6 11 3.400 4Z',
                HAIR,
            )
            line('M.4 .4Q-5 3 -6.600 11L-7 17', HAIR_HI, 0.9)
            line('M1.600 4Q-2.6 10 -4.400 20M-2.400 1.600Q-5.400 8 -5.600 15', skin, 1.3)
        },
    },
    hairTip: {
        size: [14, 16],
        pivot: { x: 8, y: 3 },
        at: { x: -5.6, y: 18 },
        draw({ skin, shape, line }) {
            shape(
                'M-3.400 -1Q.4 -2 3 0L1.600 6L.4 4.600L-1.400 11L-2.600 6.400L-4.600 9Z',
                HAIR,
                0.7,
            )
            line('M-.6 .4L-1.800 7', skin, 1.2)
        },
    },
    torso: {
        size: [34, 40],
        pivot: { x: 17, y: 19 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            shape('M-4.600 -12.600Q0 -16 4.600 -12.800L5.200 -8H-5.200Z', PORCELAIN)
            line('M-1.600 -14Q1 -12.800 3.200 -13.800', '#17121d', 1.5)
            shape(
                'M-5 .4Q0 -1 5 .4L10 9L7 8.400L6.200 11L3 9.200L1 12L-1.600 9.400L-4.600 11.600L-6 8.800L-9.600 9.600Z',
                '#241e2d',
            )
            line('M-3.600 1.600L-6.600 8M-.8 1.400L-1.200 8.400M2 1.400L4 8.200', skin, 1.1)
            shape(
                'M-5.200 -10.200Q-2.400 -12 0 -9.400Q2.600 -12 5.200 -10.200Q4 -5 5.400 1.400Q0 3.200 -5.400 1.400Q-4 -5 -5.200 -10.200Z',
                tube(ctx, skin, 7),
            )
            line(
                'M-1.200 -7.600L1.600 -5.800M1.600 -7.600L-1.200 -5.800M-1.200 -4.800L1.600 -3M1.600 -4.800L-1.200 -3M-1.200 -2L1.600 -.2M1.600 -2L-1.200 -.2',
                '#17121d',
                0.8,
            )
            line('M-4.600 -10Q-2.400 -11.200 0 -8.800Q2.600 -11.200 4.600 -10', '#17121d', 1.2)
            line('M-3.800 -8Q-3.200 -4 -4 .6', shade(skin, 0.4), 0.8)
        },
    },
}

const fallen: MetalLook = {
    girth: 0.92,
    kit: (skin) => ({
        tone: PALE,
        hand: '#241e2d',
        band: '#e9e2d8',
        cloth: DENIM,
        seam: skin,
        shoe: '#2c2636',
        sole: '#8f88a6',
        lace: skin,
    }),
    head: {
        size: [42, 40],
        pivot: { x: 20, y: 27 },
        draw(pen) {
            const { skin, shape, line } = pen
            shape(
                'M-1 -12Q-9 -14.600 -12 -9.600L-8.600 -8.600L-13 -4L-8.600 -4.200L-10.400 2L-5.600 .4L-5.400 5L-1 1Z',
                SILVER_DARK,
            )
            face(pen, PALE)
            sadEye(pen)
            line('M4.600 -1.400V3.600', '#2c2636', 0.9)
            line('M3 3Q4.800 1.800 6.400 2.800', '#8c3c4a', 1)
            shape(
                'M-6 -.6Q-9 -14.600 .6 -16.400Q9.600 -16.200 10.200 -8.400Q10.400 -5 9.400 -2.400Q7.6 -5.6 3 -6.6L1 -4.4Q.2 -6.600 -2.200 -6.600Q-3.200 -4 -3.200 -.2Z',
                SILVER,
            )
            line(
                'M-4.800 -5.600Q-4 -12.600 1.600 -14M-1.400 -8.800Q3 -10.400 6.800 -5.600M3.200 -13.600Q8 -12 8.800 -6.400',
                '#ffffff',
                0.9,
            )
            line(
                'M-3.400 -9.400Q0 -12.600 4.600 -11.600M6 -14Q9 -11.600 9.200 -7.600',
                SILVER_DARK,
                0.8,
            )
            line(
                'M-6 -12Q-9 -16.600 -4 -18.400Q3 -20 7.600 -18.200Q10.600 -16.600 7 -15.400',
                M.ink,
                2.4,
            )
            line(
                'M-6 -12Q-9 -16.600 -4 -18.400Q3 -20 7.600 -18.200Q10.600 -16.600 7 -15.400',
                skin,
                1.2,
            )
        },
    },
    torso: {
        size: [32, 34],
        pivot: { x: 16, y: 19 },
        draw(pen) {
            const { ctx, skin, shape, line } = pen
            shape('M-2 -15.400H3.400V-11H-2Z', PALE)
            shape(
                'M-5.800 -13Q0 -15.400 5.400 -13Q6.800 -6 5.800 2Q0 3.800 -6 2Q-7 -6 -5.800 -13Z',
                tube(ctx, skin, 8),
            )
            line('M-3 -13.600Q.8 -9.400 4.200 -13.600', '#17121d', 1.3)
            brokenHeart(ctx, 0.4, -5.6, 0.62, '#17121d', skin)
            line('M-5 -11.400Q-5.900 -5 -5.200 .6', shade(skin, 0.42), 0.9)
            line('M-5.800 -12.400L4.800 .4', '#17121d', 1.7)
            line('M-4.600 -11L4 -.6', M.steelHi, 0.5)
            belt(pen, 6, 1.8, '#34303e')
        },
    },
    gear: {
        size: [44, 54],
        pivot: { x: 36, y: 20 },
        at: { x: -2.6, y: -10.4 },
        draw({ skin, shape, line }) {
            const feathers: [number, number, number, number][] = [
                [-27, -10, -30, 10],
                [-24, -12.6, -27.4, 16],
                [-20, -13.6, -23, 20.6],
                [-16, -13.2, -18, 23.6],
                [-12, -11.4, -13, 23],
                [-8, -8.4, -8.6, 19.4],
                [-4.4, -4.8, -4.6, 14],
            ]
            for (const [i, [x, y, tx, ty]] of feathers.entries()) {
                shape(
                    `M${x - 2.4} ${y}Q${tx - 3.6} ${ty * 0.6} ${tx} ${ty}Q${tx + 4.4} ${ty * 0.6} ${x + 2.8} ${y}Z`,
                    i % 2 ? '#2b2438' : '#352d46',
                    0.8,
                )
                line(
                    `M${tx + (x - tx) * 0.1} ${ty - 1.6}L${tx + (x - tx) * 0.36} ${ty - (ty - y) * 0.36}`,
                    skin,
                    1.7,
                )
            }
            shape(
                'M3 1.6Q-4 -2 -9 -8Q-16 -16.800 -25.600 -14.400Q-30 -12.600 -29 -8Q-25 -10 -20 -7.600Q-10 -2 0 6Z',
                '#443a58',
            )
            line('M-26.600 -12.400Q-17 -14.600 -10 -6.600Q-5 -1.400 1 2', '#8d80ac', 0.9)
        },
    },
}

const reaper: MetalLook = {
    girth: 0.94,
    kit: (skin) => ({
        tone: BONE,
        hand: BONE,
        sleeve: LEATHER,
        stripe: skin,
        cloth: DENIM,
        seam: '#6d6584',
        shoe: skin,
        sole: '#ffffff',
        lace: '#17121d',
    }),
    head: {
        size: [42, 42],
        pivot: { x: 20, y: 28 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-8.400 5Q-13 -8 -6.600 -14.800Q-1 -20 8 -16Q11.400 -13.600 10.600 -9.400L8.600 -11.600Q5 -5 6 4.800Q1 9 -8.400 5Z',
                tube(ctx, LEATHER, 12),
            )
            shape(
                'M10 -11Q2 -14.400 -2.200 -8.400Q-4.400 -2 0 5.200Q4 7.800 7.200 4.800Z',
                skin,
                0.5,
            )
            shape('M9.600 -9.400Q3.400 -12 .2 -7.400Q-1.600 -2 1.600 4.200Q4 6 7 4Z', '#17111d', 0)
            shape(
                'M1 -5.400Q1.400 -10.800 6.200 -11Q11 -10.400 10.800 -5Q10.600 -2.600 9.600 -1.600L9.400 2.400Q7.200 4.400 4 3.400L3.400 .4Q.8 -1.400 1 -5.400Z',
                BONE,
            )
            line('M2.600 -7.800Q3.800 -9.800 6.400 -9.800', '#ffffff', 1)
            disc(4.6, -5, 1.8, '#17111d', 0)
            disc(8.8, -5, 1.4, '#17111d', 0)
            line('M4.400 -3.200L4 1.400M8.800 -3.400V-.6', '#a81f33', 0.9)
            shape('M7 -2.800L8 -1L6.400 -1Z', '#17111d', 0)
            line('M4.400 1.800Q6.600 1 9 1.600', '#5b4a50', 0.8)
            line('M-7.400 2Q-10 -7 -4.800 -13.400Q0 -17.400 6 -15', LEATHER_HI, 1)
        },
    },
    torso: {
        size: [34, 36],
        pivot: { x: 17, y: 20 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-6.200 -12.800Q0 -16 5.800 -12.800Q7.800 -6 7 3.600Q0 5.600 -7 3.600Q-8 -6 -6.200 -12.800Z',
                tube(ctx, LEATHER, 10),
            )
            line('M.6 -10.600V.6', BONE, 1.5)
            line(
                'M-4.400 -9.200Q-1.600 -10.400 0 -8.800M-4.800 -6Q-1.600 -7.400 0 -5.800M-4.400 -2.800Q-1.600 -4.200 0 -2.600M5.200 -9.200Q2.800 -10.400 1.200 -8.800M5.600 -6Q2.800 -7.400 1.200 -5.800M5.200 -2.800Q2.800 -4.200 1.200 -2.600',
                BONE,
                1.2,
            )
            shape('M-7.200 .8Q0 3.200 7.200 .8V4Q0 6 -7.200 4Z', skin, 0.7)
            shape(
                'M-6.200 -12.400Q0 -9.400 5.800 -12.600L6 -9.800Q0 -6.800 -6.600 -9.800Z',
                skin,
                0.7,
            )
            line('M-4.800 -11Q0 -9 4.400 -11', shade(skin, 0.45), 0.7)
        },
    },
    gear: {
        size: [20, 30],
        pivot: { x: 14, y: 4 },
        at: { x: -4.4, y: -10.6 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M3 -2.400Q-4 -3 -6 2Q-8.600 9 -11 17L-8.400 16.600L-8 19L-5.600 16.600L-4 19Q-1.600 10 3 3Z',
                tube(ctx, skin, 9),
            )
            line('M-7.600 8.600L-3 10.200M-9 13L-4.200 14.400', '#17121d', 1.6)
        },
    },
}

export const METAL_LOOKS = [
    resizeLook(frontman, 0.92, 0.94),
    resizeLook(widow, 0.92, 0.94),
    resizeLook(fallen, 0.92, 0.94, 0.86),
    resizeLook(reaper, 0.92, 0.92),
]

function face({ ctx, shape }: LookPen, tone: string) {
    shape(
        'M-4.6 -4Q-4.6 -10 1 -10Q6.6 -10 6.4 -3.6L7.8 -.8L6.4 0Q6.2 4.6 1.6 5.2Q-4.6 4 -4.6 -4Z',
        hGradient(ctx, -5, 8, [
            [0, shade(tone, -0.22)],
            [0.5, tone],
            [1, shade(tone, 0.14)],
        ]),
    )
    shape('M-2.8 -3.4Q-5 -4.6 -5 -2.2Q-4.6 0 -2.6 -.6Z', shade(tone, -0.12), 0.5)
}

function sadEye({ shape, line, disc }: LookPen) {
    shape(
        'M2 -3.800Q4.400 -6 6.800 -3.800Q6.200 -1.400 4.400 -1.200Q2.600 -1.600 2 -3.800Z',
        '#3a2f44',
        0,
    )
    disc(4.8, -3.3, 1.15, '#ffffff', 0)
    disc(5.1, -3.2, 0.7, M.ink, 0)
    line('M2 -4.200Q4.400 -5.600 6.800 -3.900', M.ink, 0.9)
}

function jacket({ shape, line, disc }: LookPen) {
    shape(
        'M-6.200 -12.400Q-3.400 -15.400 -1.800 -14.400L-2.800 -8L-.8 -1.600L-1.600 2.400Q-4 3 -6.800 1.600Q-7.600 -6 -6.200 -12.400Z',
        LEATHER,
    )
    shape(
        'M3.600 -14Q5.800 -13.800 6.200 -11.600Q7.400 -6 6.400 1.600L4.200 2.200L3.800 -4L4.400 -9Z',
        LEATHER,
    )
    line('M-5.400 -11Q-6.400 -5 -6 .4M-2.600 -12.600L-3.600 -8L-1.800 -2', LEATHER_HI, 0.8)
    for (const y of [-1.8, 0.2]) disc(-5, y, 0.55, M.steelHi, 0.2)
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
