import { hGradient, shade } from '../canvas'
import { tube, type LookDraw, type LookPen, type PartDraw } from '../looks'
import { F } from './palette'

export interface Dress {
    sleeve: string
    cuff: string
    hand: string
    cloth: string
    stripe: string
    shoe: string
    gown?: boolean
}

interface FortissimoLook extends LookDraw {
    dress(skin: string): Dress
}

const maestro: FortissimoLook = {
    girth: 0.96,
    dress: (skin) => evening(skin, skin),
    head: {
        size: [34, 36],
        pivot: { x: 17, y: 26 },
        draw(pen) {
            const { shape, line } = pen
            shape(
                'M-4 3.4 Q-9 6 -11.4 2.4 Q-8.6 1.6 -10 -0.6 Q-15 -1.4 -13.4 -6 Q-10.4 -5 -11.6 -8 Q-14.6 -12.6 -8.6 -14 Q-9 -19.6 -2.8 -17.6 Q1 -21.6 4.6 -17 Q9.8 -17.4 8.6 -11 L5 -7 Q-2 -7 -4 0Z',
                F.wig,
            )
            face(pen)
            shape(
                'M-4.4 1 Q-6.6 -3 -4.4 -6 Q-7.8 -11 -1.6 -11.6 Q2 -15.8 6.4 -11.4 Q7 -9 4 -9 Q-1.8 -8.6 -2.4 -3Z',
                F.wig,
            )
            line(
                'M-8.6 -11 Q-4 -13 -1.6 -16 M-11.4 -4 Q-8 -4 -6.4 -6 M-9 2 Q-6.4 2 -5.4 0 M1 -13.4 Q3.6 -15.4 5.8 -14.6 M-9.6 -8 Q-7 -8 -5.6 -10',
                F.wigDark,
                0.9,
            )
            line('M-6.4 -14.6 Q-3 -15.6 -1.6 -16.8 M3 -17 Q5.8 -17.4 7 -14', '#ffffff', 0.9)
            line('M2.6 -7 L6.6 -7.8', F.wigDark, 1.9)
            line('M3.4 1.2 Q5 0.4 6 1', '#a04a3c', 0.9)
        },
    },
    torso: {
        size: [34, 40],
        pivot: { x: 20, y: 20 },
        draw(pen) {
            const { ctx, skin, shape, line, disc } = pen
            shape(
                'M-6.6 -2 L-1.4 -1 L-3.4 7 L-9.6 16.6 L-12.4 14.8 Q-10.4 7 -6.6 -2Z',
                tube(ctx, shade(skin, -0.2), 9),
            )
            line('M-5 1 Q-7 8 -10.4 14', shade(skin, -0.48), 0.8)
            shape(
                'M-6.2 -13.4 Q0 -16.4 5.6 -13.4 Q7.6 -7 6.8 2.4 Q0 4.6 -7 2.4 Q-8 -7 -6.2 -13.4Z',
                tube(ctx, skin, 8),
            )
            shape('M0.6 -14.8 L5.6 -13.4 Q7.2 -8 6.6 -1.6 L4.6 0.6 L2.2 -2Z', F.ivory, 0.6)
            line('M4.2 -11 V-2', F.ivoryDark, 0.6)
            for (const y of [-9.4, -6.6, -3.8]) disc(4.4, y, 0.6, F.brass, 0)
            shape('M0.4 -14.6 L3 -2.4 L-0.6 -6 L-2.4 -10Z', shade(skin, -0.36), 0.6)
            line('M-4.6 -11.4 Q-5.4 -6 -4.8 -1', shade(skin, 0.36), 0.9)
            shape('M2.8 -14 L0.4 -16.2 V-12Z M2.8 -14 L6.4 -15.8 L6 -12Z', F.ivory, 0.6)
            shape('M-4.6 -10 l2.4 -.6 .4 2 -2.6 .4Z', F.ivory, 0.4)
        },
    },
}

const diva: FortissimoLook = {
    girth: 0.98,
    dress: (skin) => ({
        sleeve: skin,
        cuff: F.ivory,
        hand: F.skin,
        cloth: skin,
        stripe: skin,
        shoe: F.brassDark,
        gown: true,
    }),
    head: {
        size: [42, 40],
        pivot: { x: 25, y: 29 },
        draw(pen) {
            const { ctx, shape, line, disc } = pen
            face(pen)
            shape('M4.6 0.8 Q8 0.6 7.2 3 Q5.2 3.6 4.6 0.8Z', '#7c1f2c', 0.5)
            disc(2.4, -1, 1.3, F.blush, 0)
            shape(
                'M-5.8 -4.4 Q-6.6 -13.6 1 -14 Q8 -13.6 7.4 -4.8Z',
                hGradient(ctx, -6, 8, [
                    [0, F.silverDark],
                    [0.55, F.silver],
                    [1, '#ffffff'],
                ]),
            )
            line('M1.2 -13.6 V-6 M-2.4 -12.6 Q-3 -9 -2.6 -6 M4.6 -12.6 Q5 -9 4.8 -6', F.silverDark)
            shape('M-6.4 -6.2 Q0.6 -7.8 8 -6 V-3.8 Q0.6 -5.6 -6.4 -4Z', F.brass)
            disc(4.8, -5.4, 1.2, F.velvetHi, 0.5)
            shape(
                'M1 -9 Q-7 -9.6 -19 -20 Q-18.6 -14.6 -14.4 -12.6 Q-16 -11.8 -15 -9.4 Q-11.6 -7.4 -9.6 -7.6 Q-9 -5.6 -4 -5.4 Q0.4 -5.6 1 -9Z',
                F.ivory,
            )
            line(
                'M-1 -8 Q-8 -9 -16 -16.6 M-2 -7 Q-8 -8 -13.6 -11.4 M-2 -6.2 Q-6 -6.2 -9 -7.8',
                F.ivoryDark,
                0.9,
            )
            disc(-0.4, -7.4, 1.6, F.brassHi, 0.6)
        },
    },
    hair: {
        size: [16, 22],
        pivot: { x: 8, y: 4 },
        at: { x: -4, y: -2 },
        draw: braid,
    },
    hairTip: {
        size: [14, 16],
        pivot: { x: 7, y: 2 },
        at: { x: 0, y: 14.6 },
        draw({ skin, shape }) {
            shape('M-2.4 0 Q0 -1.6 2.4 0 Q3 6 0 11.6 Q-3 6 -2.4 0Z', '#efbd52', 0.7)
            shape('M-2.8 0 H2.8 V2.4 H-2.8Z', skin, 0.6)
        },
    },
    torso: {
        size: [34, 34],
        pivot: { x: 17, y: 19 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-4.6 -4 L5 -4 Q9.6 3.6 11.4 10.4 Q0 13.8 -11.8 10.4 Q-9.4 3.6 -4.6 -4Z',
                tube(ctx, skin, 11),
            )
            line(
                'M-3 -2 Q-6 4 -7.6 9.6 M-0.8 -2 Q-1.6 5 -2 11 M2 -2 Q3.6 4 4.4 10.4',
                shade(skin, -0.32),
                0.9,
            )
            line('M-11 8.8 Q0 12.2 10.8 8.8', F.brass, 1.6)
            shape(
                'M-5.6 -13 Q0 -15.4 5.2 -13 Q7.4 -8 5.4 -3 L-5 -3 Q-7.4 -8 -5.6 -13Z',
                tube(ctx, skin, 7),
            )
            shape(
                'M-2 -13.4 Q2.6 -14.6 5.6 -12.4 Q8.2 -8 5.6 -3.4 Q1.6 -2.2 -1.6 -3.8 Q-3.2 -8.6 -2 -13.4Z',
                hGradient(ctx, -3, 8, [
                    [0, F.silverDark],
                    [0.5, F.silver],
                    [1, '#ffffff'],
                ]),
            )
            disc(3.4, -9.2, 2.3, F.brass, 0.6)
            line('M2.4 -9.6 Q3.4 -11 4.4 -9.6', F.brassHi, 0.8)
            line('M-1 -5 Q2 -4 5 -5', F.silverDark, 0.8)
            shape('M-5.6 -4.2 H6 V-1.8 H-5.4Z', F.brass, 0.6)
        },
    },
}

const soloist: FortissimoLook = {
    girth: 0.86,
    dress: (skin) => evening(skin, F.ivory),
    head: {
        size: [32, 30],
        pivot: { x: 15, y: 22 },
        draw(pen) {
            const { skin, shape, line } = pen
            face(pen)
            shape(
                'M-5 1.4 Q-8 -13 1 -13.4 Q8.4 -13.4 7 -7.4 Q3 -9.6 -0.4 -7.4 Q-2.6 -5 -3 1Z',
                '#5f2c20',
            )
            line('M-4.6 -5 Q-3.6 -11 2 -11.6 M-2.4 -7 Q0 -10 4.6 -10', '#a45a3c', 0.9)
            line('M2.8 -6.4 L6 -6.6', '#5f2c20', 1)
            shape('M-7.4 -9.4 Q-4 -12.6 -1.8 -12.6 L-3.4 -9 Q-5.6 -8.4 -6.4 -6.4Z', skin, 0.6)
            line('M4 1.4 Q5.4 1.8 6.2 1', '#a04a3c', 0.9)
        },
    },
    hair: {
        size: [24, 24],
        pivot: { x: 18, y: 5 },
        at: { x: -5, y: -7 },
        draw({ shape, line }) {
            shape(
                'M0 -2.6 Q-8 -4.4 -11.4 3 Q-13.4 9 -11.6 14.4 Q-6.4 12 -4.4 6 Q-2 3 1 2Z',
                '#5f2c20',
            )
            line('M-2 -0.6 Q-7 0 -9.4 7 M-3 1.6 Q-6.4 4 -8.6 10.4', '#a45a3c', 0.9)
        },
    },
    hairTip: {
        size: [16, 16],
        pivot: { x: 9, y: 2 },
        at: { x: -9.6, y: 12.6 },
        draw({ shape }) {
            shape('M-2.6 0 Q0.8 -1.6 3 -1 Q3.4 5 -3.4 10.4 Q-1.8 5 -2.6 0Z', '#5f2c20')
        },
    },
    torso: {
        size: [30, 38],
        pivot: { x: 18, y: 19 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-5 -2 L0.6 -1 L-4 8 L-11 13.4 L-12.6 10.4 Q-8.4 6 -5 -2Z',
                tube(ctx, shade(skin, -0.18), 8),
            )
            shape(
                'M-5.2 -13.2 Q0 -15.6 4.8 -13.2 Q6.6 -8 5 -3 L6 2 Q0 4 -6.4 2 L-5 -3 Q-6.6 -8 -5.2 -13.2Z',
                tube(ctx, skin, 7),
            )
            shape('M0.4 -14.6 L5 -13 L5.2 -8.4 L2.6 -6.6Z', F.ivory, 0.6)
            line('M2.2 -12 q1.4 1.4 0.4 3 M4 -12 q0.8 1.4 0 3', F.ivoryDark, 0.7)
            line('M-4 -11.4 L1.6 -5 L2 1.6', F.brassHi, 0.9)
            for (const y of [-4, -1.4, 1.2]) disc(3.6, y, 0.7, F.brass, 0)
            line('M-3.8 -10 Q-4.4 -6 -3.6 -3.4', shade(skin, 0.36), 0.9)
            line('M-5 -3 H5', shade(skin, -0.42), 1.2)
        },
    },
}

const timpanist: FortissimoLook = {
    girth: 1.06,
    dress: (skin) => evening(skin, skin),
    head: {
        size: [30, 32],
        pivot: { x: 14, y: 21 },
        draw(pen) {
            const { ctx, shape, line } = pen
            face(pen)
            shape('M-5.4 0 Q-7.4 -12 1 -12.6 Q8 -13 7.2 -8 Q1.4 -9.8 -2.4 -6.4 L-3 0Z', '#33232d')
            line('M-4.4 -7 Q-3 -10.8 2.4 -11', '#6d4e5a', 0.9)
            shape('M-4.4 0.6 Q0.6 -0.6 7 0.2 Q8 7.4 1.2 8.6 Q-5.4 7 -4.4 0.6Z', '#33232d')
            line('M-2 3.4 Q0 6.4 2.4 6.8 M2 2.4 Q3 5 4.8 5.4', '#6d4e5a', 0.9)
            line('M2.6 1.6 Q4.6 2.4 6.4 1.2', '#d98a72', 1.2)
            ctx.fillStyle = 'rgba(255,255,255,.5)'
            ctx.beginPath()
            ctx.arc(4, -4, 2.5, 0, Math.PI * 2)
            ctx.fill()
            line('M6.5 -4 A2.5 2.5 0 1 1 6.49 -4.2 M1.5 -4.4 L-4 -5.4', F.ink, 0.9)
            line('M3.2 -5 L4.4 -6', '#ffffff', 0.8)
        },
    },
    torso: {
        size: [30, 32],
        pivot: { x: 15, y: 20 },
        draw({ ctx, skin, shape, line, disc }) {
            shape(
                'M-6.4 -13.2 Q0 -16.4 6 -13.2 Q8.4 -6 7.4 4 Q0 6.4 -7.6 4 Q-8.6 -6 -6.4 -13.2Z',
                tube(ctx, skin, 8),
            )
            shape('M0.6 -14.8 L6 -13 L6.8 -7 L4 -5Z', F.ivory, 0.6)
            shape('M2.8 -13.8 L0.6 -15.8 V-12Z M2.8 -13.8 L6.2 -15.4 V-11.8Z', '#33232d', 0.5)
            line('M4 -5 L4.4 4', shade(skin, -0.45), 0.9)
            for (const y of [-3.4, -0.4, 2.6]) disc(5.4, y, 0.7, F.brass, 0)
            line('M-6 -12 L5.4 2.6', F.ink, 3)
            line('M-6 -12 L5.4 2.6', F.walnutHi, 1.7)
            line('M-5.4 -8 Q-6.2 -3 -5.6 2', shade(skin, 0.34), 0.9)
        },
    },
    gear: {
        size: [30, 30],
        pivot: { x: 17, y: 13 },
        at: { x: -8.4, y: -7.4 },
        draw({ ctx, skin, shape, line }) {
            shape(
                'M-10.6 -5 H7.4 Q8.4 6 0.6 10.6 H-4 Q-11.6 6 -10.6 -5Z',
                hGradient(ctx, -11, 8, [
                    [0, F.brassDark],
                    [0.45, F.brass],
                    [0.7, F.brassHi],
                    [1, F.brassDark],
                ]),
            )
            shape('M-11.4 -8.4 Q-1.6 -11.4 8.2 -8.4 V-5 Q-1.6 -2 -11.4 -5Z', F.ivory)
            line('M-11 -5 Q-1.6 -2 7.8 -5', skin, 1.7)
            line('M-8 -4 L-7 4 M-2 -3 V7 M4 -4 L3.4 4', F.walnutDark, 1)
        },
    },
}

export const FORTISSIMO_LOOKS = [
    resize(maestro, 0.86, 0.94),
    resize(diva, 0.84, 0.92),
    resize(soloist, 0.9, 0.96),
    resize(timpanist, 0.88, 0.94, 0.86),
]

function evening(sleeve: string, stripe: string): Dress {
    return {
        sleeve,
        cuff: F.ivory,
        hand: F.skin,
        cloth: '#3a2f42',
        stripe,
        shoe: '#241a26',
    }
}

function face({ shape, disc }: LookPen) {
    shape(
        'M-4.6 -4 Q-4.6 -10 1 -10 Q6.6 -10 6.4 -3.6 L8.2 -0.8 L6.4 0 Q6.2 5 1.2 5.2 Q-4.6 4 -4.6 -4Z',
        F.skin,
    )
    disc(4.6, -3.8, 0.95, F.ink, 0)
}

function braid({ shape }: LookPen) {
    for (const [y, side] of [
        [0, -1],
        [4, 1],
        [8, -1],
        [12, 1],
    ] as const)
        shape(
            `M${side * 0.4 - 3} ${y - 1} Q0 ${y - 3.2} ${side * 0.4 + 3} ${y - 1} Q3.6 ${y + 2.6} 0 ${y + 3.4} Q-3.6 ${y + 2.6} ${side * 0.4 - 3} ${y - 1}Z`,
            side > 0 ? '#efbd52' : '#ffd97c',
            0.6,
        )
}

function resize(look: FortissimoLook, head: number, torso: number, gear = 1): FortissimoLook {
    return {
        ...look,
        head: scale(look.head, head, head),
        hair: look.hair && scale(look.hair, head, head),
        hairTip: look.hairTip && scale(look.hairTip, head, head),
        torso: scale(look.torso, torso, 1),
        gear: look.gear && scale(look.gear, gear, gear),
    }
}

function scale({ size, pivot, at, draw }: PartDraw, x: number, y: number): PartDraw {
    return {
        size: [size[0] * x, size[1] * y],
        pivot: { x: pivot.x * x, y: pivot.y * y },
        at: at && { x: at.x * x, y: at.y * y },
        draw(pen) {
            pen.ctx.scale(x, y)
            draw(pen)
        },
    }
}
