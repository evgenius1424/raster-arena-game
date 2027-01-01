import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { boot, dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import type { Ctx } from './draw'
import { PIZZA_LOOKS, type Body } from './looks'
import { C } from './palette'

export const PIZZA_SIZES: CharacterSizes = {
    thigh: 11,
    shin: 11,
    torso: 13,
    upperArm: 7.5,
    foreArm: 7,
    neck: 1.3,
    hipY: 2,
    hipSpread: 2.2,
    shoulderSpread: 2.4,
    stride: 8.5,
    stepLift: 5.5,
}

const COLORS: Record<string, string> = {
    b: '#3f74ff',
    r: '#ff4242',
    white: '#fbf4e6',
    dk: '#a862f4',
    bn: '#ff9a2e',
    nuker: '#45c862',
}

const { shape, line } = inkPen(C.ink)

export function pizzaSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function pizzaCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { body, ...parts } = (PIZZA_LOOKS[look] ?? PIZZA_LOOKS[0])!
    const out = drawLook(parts, limbs(body(skin), density), skin, C.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, C.ink, darken)
    return out
}

function limbs(body: Body, density: number) {
    return {
        upperArm: limb(16, 17, density, (ctx) => upperArm(ctx, body)),
        foreArm: limb(15, 18, density, (ctx) => foreArm(ctx, body)),
        thigh: limb(16, 20, density, (ctx) => thigh(ctx, body)),
        shin: limb(16, 20, density, (ctx) => shin(ctx, body)),
        boot: foot(body, density),
    }
}

function upperArm(ctx: Ctx, { kind, cloth, trim }: Body) {
    shape(ctx, tube(ctx, cloth, 3.3), 'M-3 -1.4Q0 -4.4 3 -1.4L2.9 8H-2.7Z')
    line(ctx, shade(cloth, 0.42), 'M-1.7 .2Q-2.2 3 -1.7 6')
    if (kind === 'chef') {
        shape(
            ctx,
            tube(ctx, shade(cloth, -0.24), 3.6),
            'M-3.2 4.6Q0 3.8 3.4 4.6L3.4 7.8Q0 8.6 -3.2 7.8Z',
            0.7,
        )
        line(ctx, shade(cloth, -0.36), 'M.4 -.6Q1.4 1.6 .6 3.6', 0.6)
    } else if (kind === 'courier') {
        line(ctx, '#fff7dc', 'M-2.8 3.4L2.9 3', 1.8)
        line(ctx, '#b9c3c4', 'M-2.8 4L2.9 3.6', 0.6)
    } else if (kind === 'nonna') {
        for (const [x, y] of [
            [-1, 0.6],
            [1.4, 2.4],
            [-0.8, 4.4],
            [1.2, 6.4],
        ] as const)
            line(ctx, trim, `M${x} ${y}h.1`, 1.1)
    } else {
        line(ctx, shade(cloth, -0.36), 'M2 -.4Q2.6 3 1.8 6.8', 0.7)
    }
}

function foreArm(ctx: Ctx, { kind, cloth, trim, hand }: Body) {
    const bare = kind === 'chef' || kind === 'nonna'
    shape(ctx, tube(ctx, bare ? hand : cloth, 2.5), 'M-2.5 -1.6H2.5L2.2 5.6H-2.2Z')
    if (kind === 'chef') {
        line(ctx, C.flour, 'M-1.4 1.2h.1M.6 3h.1M-.8 4h.1M1.2 .8h.1', 0.9)
    } else if (kind === 'nonna') {
        shape(ctx, tube(ctx, cloth, 3), 'M-2.9 -1.8H2.9L2.7 1.4Q0 2.2 -2.7 1.4Z', 0.7)
        line(ctx, C.brass, 'M-2.2 4.4H2.2', 1.1)
    } else line(ctx, shade(cloth, 0.4), 'M-1.4 -.4V4')
    if (kind === 'slice') {
        shape(ctx, C.linen, 'M-3.2 3.4H3.2L2.8 6H-2.8Z', 0.8)
        shape(ctx, C.linen, 'M-2.6 5.4Q-3.4 10 .4 10.4Q3.8 10 2.8 5.4Z')
        line(ctx, C.linenDark, 'M-.6 8.2V9.8M1.2 8.2V9.6', 0.6)
        return
    }
    const glove = kind === 'courier' ? C.ink : hand
    shape(ctx, kind === 'courier' ? '#3a3238' : glove, 'M-2.3 5.2Q-2.9 9.8 .4 10Q3.4 9.6 2.5 5.2Z')
    if (kind === 'courier') line(ctx, trim, 'M-2.3 5.4H2.4', 1.3)
    else line(ctx, shade(hand, -0.36), 'M-.4 8.2V9.6M1.4 8.2V9.3', 0.6)
}

function thigh(ctx: Ctx, { kind, legs, cloth }: Body) {
    if (kind === 'nonna') {
        shape(ctx, tube(ctx, C.linenDark, 2.7), 'M-2.6 3H2.6L2.4 12.6H-2.4Z')
        shape(ctx, tube(ctx, legs, 5), 'M-3.8 -2H3.8Q5.4 4 5 9.6Q0 11.4 -5 9.6Q-5.2 4 -3.8 -2Z')
        for (const [x, y] of [
            [-2, 1],
            [2, 3],
            [-2.6, 5.4],
            [1.4, 7.4],
        ] as const) {
            line(ctx, '#f0b8a0', `M${x} ${y}h.1`, 1.7)
            line(ctx, C.brassHi, `M${x} ${y}h.1`, 0.6)
        }
        return
    }
    shape(ctx, tube(ctx, legs, 3.8), 'M-3.5 -2H3.5L2.9 12.6H-2.9Z')
    if (kind === 'chef') {
        for (let y = 0; y < 12; y += 2.4)
            line(
                ctx,
                '#2b2226',
                `M${-2.6 + ((y / 2.4) % 2) * 1.2} ${y}h.2M${0 + ((y / 2.4) % 2) * 1.2} ${y}h.2M${2.2 - ((y / 2.4) % 2) * 0.8} ${y}h.1`,
                1,
            )
    } else if (kind === 'courier') {
        shape(ctx, shade(legs, 0.14), 'M-1.6 3.4H3V8.4H-1.6Z', 0.7)
        line(ctx, shade(legs, 0.4), 'M-1 4.8H2.6', 0.7)
    } else {
        line(ctx, shade(legs, 0.36), 'M-1.8 0Q-2.2 5 -1.6 10')
        shape(
            ctx,
            tube(ctx, C.crust, 4),
            'M-3.8 -2H3.8L4 1.4Q2.8 4 1.8 1.8Q.6 4.8 -.8 1.8Q-2.4 3.6 -4 1.2Z',
            0.7,
        )
    }
    if (kind === 'chef') line(ctx, shade(cloth, -0.2), 'M-3.2 -1.4H3.2', 0.6)
}

function shin(ctx: Ctx, { kind, legs, trim }: Body) {
    if (kind === 'nonna') {
        shape(ctx, tube(ctx, C.linenDark, 2.5), 'M-2.3 -2H2.3L2 9H-2Z')
        line(ctx, '#8f7a66', 'M-1.8 3.4Q0 4.4 1.8 3.2M-1.8 5Q0 6 1.8 4.8', 0.6)
        return
    }
    shape(ctx, tube(ctx, legs, 3), 'M-2.8 -2H2.8L2.7 8.4H-2.7Z')
    if (kind === 'chef')
        for (let y = 0; y < 8; y += 2.4)
            line(
                ctx,
                '#2b2226',
                `M${-1.8 + ((y / 2.4) % 2) * 1.2} ${y}h.2M${0.6 + ((y / 2.4) % 2) * 1.2} ${y}h.2`,
                1,
            )
    else if (kind === 'courier') {
        shape(ctx, tube(ctx, '#4a4248', 3.2), 'M-3 -2.6Q0 -4 3.4 -2.6L3 2.4H-2.8Z', 0.7)
        line(ctx, '#8f8890', 'M-1 -1.8H2', 0.8)
        line(ctx, '#fff7dc', 'M-2.6 5.6H2.6', 1.3)
    } else {
        shape(ctx, tube(ctx, trim, 3.4), 'M-3.2 2.4L0 1L3.2 2.4L2.9 8.6H-2.9Z', 0.8)
        line(ctx, shade(trim, 0.5), 'M-1.8 3.4V7.6', 0.6)
    }
}

function foot({ kind, trim }: Body, density: number) {
    const paint = (ctx: Ctx) => {
        if (kind === 'chef') {
            shape(ctx, tube(ctx, '#584048', 8), 'M-3 7H2.8Q7.4 7.6 8.6 11V12.3H-3.2Z')
            line(ctx, '#a48a90', 'M2 8.4Q5.6 8.8 7 10.6', 0.8)
            line(ctx, '#c9a37a', 'M-3 12.2H8.4', 1.2)
        } else if (kind === 'courier') {
            shape(ctx, tube(ctx, '#f7efdf', 9), 'M-3 6.6H2.6L4 8Q8.6 8.6 9.2 11V12.3H-3.2Z')
            line(ctx, trim, 'M-.4 10.4L3 8.6M1.6 10.8L4.6 9', 1.1)
            line(ctx, '#3a3238', 'M-3 12.2H9', 1.2)
        } else if (kind === 'nonna') {
            shape(ctx, tube(ctx, trim, 8), 'M-2.6 8.6Q1 7.6 4 8.6Q7.6 9.4 7.8 12.3H-3.2Z')
            line(ctx, C.linen, 'M1.4 8.6Q3.4 7.2 4.8 9.2', 1.5)
        } else {
            shape(ctx, tube(ctx, trim, 9), 'M-3 6.6H3Q8.4 7.4 9.6 11V12.3H-3.2Z')
            line(ctx, shade(trim, 0.5), 'M3 8.2Q6.4 8.6 8 10.6', 0.8)
        }
    }
    return boot(4, 11, density, paint, kind !== 'nonna')
}
