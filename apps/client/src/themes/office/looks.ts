import { shade } from '../canvas'
import { resizeLook, tube, type LookDraw, type LookPen } from '../looks'
import { O } from './palette'

export interface Outfit {
    sleeve: string
    cuff: string
    hand: string
    trousers: string
    crease: string
    shoe: string
    sole: string
    sock: string
    short?: boolean
    wrist?: string
}

interface OfficeLook extends LookDraw {
    outfit(skin: string): Outfit
}

const boss: OfficeLook = {
    girth: 1.06,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: O.paper,
        hand: '#e8b48e',
        trousers: shade(skin, -0.3),
        crease: shade(skin, 0.1),
        shoe: '#4a2c24',
        sole: '#241a1c',
        sock: O.note,
    }),
    head: {
        size: [34, 34],
        pivot: { x: 16, y: 24 },
        draw(pen) {
            const { shape, line, disc } = pen
            face(pen, '#e8b48e')
            shape('M-4.8 0Q-6.4 -4 -4.6 -8.4Q-2 -8.6 -1.2 -7L-1.8 -3.4L-3 -1Z', '#b9bcc6')
            shape(
                'M-5 -6.6Q-6.4 -12 -1 -13.4Q3 -18 9 -14.6Q12.6 -11.4 8 -9Q4 -7.6 0 -8.6Q-3 -8.6 -5 -6.6Z',
                '#d5d8e0',
            )
            line(
                'M-3 -9.6Q0 -13 4.6 -13.4M0 -9.8Q4 -12.4 8.6 -12M-4.2 -8.6Q-3 -11 -1 -12',
                '#8e93a2',
                0.8,
            )
            line('M2 -15Q5.6 -16 8.4 -13.8', '#ffffff', 0.9)
            line('M2.6 -6.8Q4.4 -8 6 -6.8', '#8e93a2', 1.4)
            shape('M3 0.4Q5.4 -1.2 8 0.4Q8.4 2 6.6 1.6Q4.4 2.6 3 0.4Z', '#d5d8e0', 0.6)
            line('M4 2.9Q5.4 3.3 6.4 2.7', '#9a4a3c', 0.9)
            disc(-2, -1.6, 1.2, '#d99a78', 0.5)
        },
    },
    torso: {
        size: [32, 34],
        pivot: { x: 16, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-7 -13Q0 -16.6 6.6 -13Q9.4 -6 8.2 4.6Q0 7.4 -8.2 4.6Q-9.4 -6 -7 -13Z',
                tube(ctx, skin, 9),
            )
            shape('M0.4 -14.8L6.6 -13L7.6 -5L4.4 0.4Z', O.paper, 0.6)
            shape('M4 -14L6.6 -13.2L6 -11.4L8.8 -3L6.6 1L4.4 -2.6L4.6 -11.4Z', '#c23b46', 0.6)
            line('M5 -8L7.8 -6.4M5 -5L8.2 -3.4', O.note, 0.9)
            shape('M0.4 -14.8L-2.6 -10L-0.8 -8.6L-1.8 -7.4L4.4 1.4L2 -6Z', shade(skin, -0.26), 0.6)
            line('M4.4 1L4.8 5.6', shade(skin, -0.5), 0.9)
            disc(3.2, 3, 0.8, O.woodHi, 0.5)
            shape('M-5 -8.6L-1.8 -9.4V-7.4L-4.8 -6.6Z', O.paper, 0.4)
            line('M-5.8 0.6H-1.4', shade(skin, -0.42), 1.2)
            line('M-6 -11Q-7 -6 -6.6 -1', shade(skin, 0.4), 0.9)
        },
    },
}

const accountant: OfficeLook = {
    girth: 0.94,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: shade(skin, -0.32),
        hand: '#f0c6a4',
        trousers: '#5a5468',
        crease: '#8a84a0',
        shoe: '#7a3a40',
        sole: '#33222a',
        sock: O.paper,
    }),
    head: {
        size: [36, 34],
        pivot: { x: 16, y: 25 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            disc(-5.6, -11.6, 4.2, '#7a4632')
            line('M-8 -12.6Q-6 -14.8 -3.6 -13.4M-7.4 -10.4Q-5.4 -12 -3.4 -10.8', '#b87a54', 0.8)
            face(pen, '#f0c6a4')
            shape('M-5 1Q-7.6 -11.6 1 -12.4Q7 -12 6.8 -7.4Q2 -9 -1 -6.4L-3 0Z', '#7a4632')
            line('M-4.6 -4Q-4 -9.6 1 -10.6', '#b87a54', 0.8)
            line('M-9.6 -14.6L-1 -9.4', O.ink, 2.4)
            line('M-9.6 -14.6L-1 -9.4', O.note, 1.3)
            line('M-1.6 -9.8L-.6 -9.1', O.pink, 1.6)
            shape('M-5.6 -7.4Q1 -9.8 7.2 -8.6V-6.4Q1 -7.6 -5.4 -5Z', O.paper, 0.6)
            ctx.save()
            ctx.globalAlpha = 0.92
            shape('M5.8 -9Q11 -9.4 14 -5.6Q9.6 -6.4 6.6 -6.2Z', skin)
            ctx.restore()
            line('M7.4 -8Q10.4 -8 12 -6.4', '#ffffff', 0.8)
            disc(4.6, -3.4, 2.3, '#e8f6ff', 0.9)
            disc(5, -3.4, 0.9, O.ink, 0)
            line('M2.3 -3.8L-3.4 -4.4', O.ink, 0.9)
            line('M4.4 1.6Q5.8 1.8 6.6 1', '#c2404e', 1.2)
            disc(-2.6, 0.8, 0.8, O.note, 0.4)
        },
    },
    hair: {
        size: [14, 22],
        pivot: { x: 7, y: 3 },
        at: { x: -5, y: -3 },
        draw: receipt,
    },
    hairTip: {
        size: [14, 20],
        pivot: { x: 7, y: 2 },
        at: { x: 0, y: 14.4 },
        draw({ shape, line }) {
            shape('M-2.6 0H2.6L3.4 10L1.8 8.8L.4 10.8L-1 9.2L-2.4 11Z', O.paper, 0.6)
            line('M-1.4 2.4H1.4M-1.4 4.6H1M-1 6.8H1.8', '#5a6a7a', 0.8)
        },
    },
    torso: {
        size: [30, 34],
        pivot: { x: 15, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5.6 -13Q0 -15.6 5.2 -13Q7.4 -7 6 -3L7.4 4.6Q0 7 -7.6 4.6L-6 -3Q-7.4 -7 -5.6 -13Z',
                tube(ctx, skin, 7.6),
            )
            shape('M0.6 -14.4L5.4 -12.8L6 -4L6.6 4.8L3.8 5.4L2.8 -6Z', O.paper, 0.6)
            shape('M3.8 -13.4L1.4 -14.8L1.2 -11.6ZM3.8 -13.4L6.8 -13.6L6 -11Z', O.paper, 0.5)
            for (const y of [-9, -5.6, -2.2, 1.2]) disc(4.8, y, 0.55, O.steelDark, 0)
            line('M2.8 -6L3.8 5', shade(skin, -0.44), 1.1)
            shape('M-5 -1H0V3.6H-4.8Z', shade(skin, -0.16), 0.5)
            shape('M-4 -4.4H-0.6V0.6H-4Z', '#33343f', 0.6)
            line('M-3.4 -3.4H-1.2', '#9fe0a8', 1)
            line('M-4.6 -11Q-5.6 -7 -4.8 -3.6', shade(skin, 0.38), 0.9)
        },
    },
}

const intern: OfficeLook = {
    girth: 0.88,
    outfit: (skin) => ({
        sleeve: O.paper,
        cuff: O.paper,
        hand: '#9a6446',
        trousers: '#c2a67e',
        crease: '#8f7550',
        shoe: skin,
        sole: '#f4f0e8',
        sock: O.paper,
        short: true,
        wrist: skin,
    }),
    head: {
        size: [32, 32],
        pivot: { x: 15, y: 23 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            face(pen, '#9a6446')
            for (const [x, y, r] of [
                [-4.4, -5, 3],
                [-4.6, -9.4, 3.4],
                [-1, -12.4, 3.8],
                [3.6, -12.6, 3.6],
                [6.4, -9.8, 2.6],
            ] as const)
                disc(x, y, r, '#33222a')
            shape('M-5 -5Q-4 -11 1 -11.4Q6 -11.4 6.4 -8.4Q1 -9.4 -2 -6.2L-3 -2Z', '#33222a', 0)
            line(
                'M-5.4 -10.6Q-4 -12 -2.8 -11M0 -14.6Q1.6 -15 2.2 -13.8M4.6 -14.4Q6 -13.8 6 -12.6',
                '#7a5562',
                0.9,
            )
            line('M-1.6 -4.4Q-3.4 -17 3.6 -16.2', O.ink, 2.4)
            line('M-1.6 -4.4Q-3.4 -17 3.6 -16.2', skin, 1.3)
            shape('M-4 -5.6Q-1.6 -7 0 -5.4V-1Q-1.6 0.4 -4 -1Z', skin)
            line('M-2.8 -4.6V-2', '#ffffff', 0.9)
            line('M3 -6.8Q4.6 -7.8 6 -7', '#33222a', 1.1)
            line('M3.4 1.2Q5.4 3 6.6 0.8', '#f6e4d4', 1.3)
        },
    },
    torso: {
        size: [30, 34],
        pivot: { x: 16, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5.4 -13Q0 -15.6 5 -13Q7 -7 6.2 4Q0 6 -6.6 4Q-7 -7 -5.4 -13Z',
                tube(ctx, skin, 7),
            )
            shape('M0.2 -14.6L5.2 -13L4.4 -8.6Z', O.paper, 0.6)
            shape('M3 -13.4L5.2 -12.6L5 -8.4L4 -8.6Z', '#33343f', 0.5)
            for (const [x, y] of [
                [-3.4, -5],
                [0.4, -5],
                [4, -5],
            ] as const)
                shape(
                    `M${x} ${y - 2.6}L${x + 1.7} ${y}L${x} ${y + 2.6}L${x - 1.7} ${y}Z`,
                    shade(skin, 0.5),
                    0.4,
                )
            line('M-6 1.8Q0 3.8 6 1.8', shade(skin, -0.4), 1.4)
            line('M-1.6 -14L1.6 -1.6M4.6 -13L2.2 -1.6', '#33343f', 1)
            shape('M-0.4 -1.8H4.4V4.4H-0.4Z', O.paper, 0.6)
            disc(1.2, 0.4, 1, '#9a6446', 0)
            line('M0.6 2.8H3.4', O.red, 0.9)
            line('M-4.4 -11Q-5.4 -6 -5 -1.6', shade(skin, 0.4), 0.8)
        },
    },
    gear: {
        size: [30, 38],
        pivot: { x: 17, y: 22 },
        at: { x: -8, y: -8 },
        draw({ skin, shape, line }) {
            for (const [x, y, c] of [
                [-6.4, -9, O.paper],
                [0.4, -9.6, skin],
            ] as const) {
                shape(`M${x - 2.6} ${y - 5}H${x + 2.6}L${x + 2} ${y + 5}H${x - 2}Z`, c, 0.7)
                shape(`M${x - 3.2} ${y - 7}H${x + 3.2}V${y - 5}H${x - 3.2}Z`, '#33343f', 0.6)
                shape(`M${x - 2.4} ${y - 2.4}H${x + 2.4}V${y + 1.4}H${x - 2.4}Z`, '#b07a50', 0.5)
            }
            shape('M-11 -5H5.4V11Q-3 13.6 -11 11Z', '#b98c5c')
            shape('M-11 -5H5.4V-1.4H-11Z', '#d9ad78', 0.6)
            shape('M-6 1.4H0V3.4H-6Z', '#4a3228', 0.5)
            line('M-9.6 6H-5M-9.6 8H-7', '#6d4c34', 0.9)
            line('M-9.6 -3.8H4', '#f6d6a4', 0.8)
        },
    },
}

const support: OfficeLook = {
    girth: 0.96,
    outfit: (skin) => ({
        sleeve: skin,
        cuff: shade(skin, -0.3),
        hand: '#f3d0b4',
        trousers: '#3f4456',
        crease: '#6a7088',
        shoe: '#2c2d38',
        sole: skin,
        sock: skin,
    }),
    head: {
        size: [34, 32],
        pivot: { x: 16, y: 23 },
        draw(pen) {
            const { skin, shape, line, disc } = pen
            face(pen, '#f3d0b4')
            shape('M-5 2Q-8 -11 1 -11.6Q7.4 -11.4 7 -5.6Q3.6 -8.4 -0.6 -6.4L-2.8 2.4Z', '#2f3c58')
            line('M-4.4 -1Q-4.4 -8 1 -9.6M3 -9Q5.4 -8.8 6 -7', '#6f86b4', 0.9)
            shape('M-6 -7Q-6 -14.6 1.6 -14.8Q8.4 -14.6 8 -7.6Q1 -9.8 -6 -7Z', '#4a4f62')
            shape('M-6.6 -7.8Q1 -11 8.6 -8.4V-5.8Q1 -8.2 -6.4 -5Z', '#646a80')
            line('M-3 -11.6Q-1.4 -13.2 1 -13.4', '#a2a9c0', 0.9)
            disc(-2.2, -2.8, 2.2, '#33343f')
            disc(-2.2, -2.8, 0.9, skin, 0)
            line('M-1.6 -0.8Q0.6 3.6 5.6 3', O.ink, 1.1)
            disc(6, 2.8, 1, '#33343f', 0.4)
            line('M2.8 -5.2L6 -5.6', '#2f3c58', 1.1)
            line('M4.2 0.8H6.2', '#a84a48', 0.9)
        },
    },
    hair: {
        size: [16, 24],
        pivot: { x: 8, y: 4 },
        at: { x: -5.4, y: -5 },
        draw({ skin, line }) {
            const path = 'M0 0C-5 1 -4 5 0 5S4 9 0 9S-4 13 0 14.4'
            line(path, O.ink, 4.2)
            line(path, skin, 2.7)
            line(path, shade(skin, 0.5), 0.7)
        },
    },
    hairTip: {
        size: [14, 18],
        pivot: { x: 7, y: 2 },
        at: { x: 0, y: 14.4 },
        draw({ skin, shape, line }) {
            shape('M-2 -.6H2V3.4H-2Z', skin, 0.7)
            shape('M-3 3H3V9.6H-3Z', '#e4f2fa', 0.8)
            line('M-1.8 6.4V9M-.6 6.4V9M.6 6.4V9M1.8 6.4V9', O.wood, 0.7)
            line('M-1.4 4.2H1.4', '#ffffff', 0.9)
        },
    },
    torso: {
        size: [30, 34],
        pivot: { x: 15, y: 20 },
        draw({ ctx, skin, shape, line }) {
            shape('M-6 -13Q0 -16 5.6 -13Q7.8 -7 7 4Q0 6.6 -7.2 4Q-8 -7 -6 -13Z', tube(ctx, skin, 8))
            shape('M-5 -12.6Q0 -10 5.6 -13Q5 -16 0 -16Q-5 -16 -5 -12.6Z', shade(skin, -0.24), 0.7)
            line('M2.4 -12L2 -7.6M4.2 -12.4L4.4 -8.4', O.paper, 1)
            shape('M-2.6 -5.6H4.6V-.6H-2.6Z', '#2c2d38', 0.6)
            line('M-1.4 -4.2L.2 -3L-1.4 -1.8M1.2 -1.8H3.2', '#9fe0a8', 0.9)
            line('M-5 2.4Q0 4.4 5.6 2.4', shade(skin, -0.42), 1.2)
            line('M-5.2 -10Q-6.2 -5 -5.6 0', shade(skin, 0.38), 0.9)
        },
    },
    gear: {
        size: [30, 40],
        pivot: { x: 17, y: 25 },
        at: { x: -8.4, y: -7 },
        draw({ skin, shape, line, disc }) {
            for (const x of [-9, -3.4, 2.2]) {
                line(`M${x} -6L${x - 1.4} -19`, O.ink, 2.6)
                line(`M${x} -6L${x - 1.4} -19`, '#5c6176', 1.3)
            }
            shape('M-12 -7H5V11Q-3 13.4 -12 11Z', '#3a3d4c')
            line('M-10.6 -5.6H3.6', '#858ca4', 1)
            for (const y of [-2.6, 2, 6.6]) {
                shape(`M-10.4 ${y - 1.6}H3.2V${y + 1.6}H-10.4Z`, '#23252f', 0.5)
                disc(-8.6, y, 0.8, '#7be08a', 0)
                disc(-6.2, y, 0.8, y === 2 ? O.note : '#7be08a', 0)
                line(`M-3.6 ${y}H1.8`, skin, 1.1)
            }
        },
    },
}

export const OFFICE_LOOKS = [
    resizeLook(boss, 0.88, 0.94),
    resizeLook(accountant, 0.88, 0.94),
    resizeLook(intern, 0.9, 0.96, 0.84),
    resizeLook(support, 0.9, 0.94, 0.8),
]

function face({ shape, disc }: LookPen, tone: string) {
    shape(
        'M-4.6 -4 Q-4.6 -10 1 -10 Q6.6 -10 6.4 -3.6 L8.2 -0.8 L6.4 0 Q6.2 5 1.2 5.2 Q-4.6 4 -4.6 -4Z',
        tone,
    )
    disc(4.6, -3.8, 0.95, O.ink, 0)
}

function receipt({ shape, line }: LookPen) {
    shape(
        'M-2.2 -1.4Q1 -2 2.6 0Q3.4 6 1.8 9Q1 12 2.6 15.4H-2.6Q-4 11.6 -2.8 8Q-1.4 4 -2.2 -1.4Z',
        O.paper,
        0.6,
    )
    line('M-.8 2H1.6M-1 4.6H1.8M-1.6 7.2H1M-2 9.8H.4M-1.8 12.4H1', '#5a6a7a', 0.8)
}
