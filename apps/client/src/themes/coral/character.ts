import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { boot, dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import type { Ctx } from './draw'
import { CORAL_LOOKS, type Body } from './looks'
import { C } from './palette'

export const CORAL_SIZES: CharacterSizes = {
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
    b: '#3d6dff',
    r: '#f0384a',
    white: '#f8f2e6',
    dk: '#a45cf0',
    bn: '#ff9428',
    nuker: '#3fc65a',
}

const { shape, line } = inkPen(C.ink)

export function coralSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function coralCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { body, ...parts } = (CORAL_LOOKS[look] ?? CORAL_LOOKS[0])!
    const out = drawLook(parts, limbs(body(skin), density), skin, C.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, C.ink, darken)
    return out
}

function limbs(body: Body, density: number) {
    return {
        upperArm: limb(15, 16, density, (ctx) => upperArm(ctx, body)),
        foreArm: limb(17, 19, density, (ctx) => foreArm(ctx, body)),
        thigh: limb(16, 20, density, (ctx) => thigh(ctx, body)),
        shin: limb(16, 20, density, (ctx) => shin(ctx, body)),
        boot: foot(body, density),
    }
}

function upperArm(ctx: Ctx, { kind, tone, cloth, trim }: Body) {
    if (kind === 'crab') {
        shape(ctx, tube(ctx, tone, 3), 'M-2.6 -2Q0 -4 2.6 -2Q3.4 3 2 7.6H-2Q-3.4 3 -2.6 -2Z')
        line(ctx, shade(tone, 0.45), 'M-1.2 -.6Q-1.8 2 -1 5.4')
        return
    }
    shape(ctx, tube(ctx, tone, 2.7), 'M-2.8 -1Q0 -4 2.8 -1L2.5 8H-2.5Z')
    line(ctx, shade(tone, 0.35), 'M-1.5 .4Q-2 3 -1.3 6')
    if (kind === 'king') {
        shape(ctx, tube(ctx, C.gold, 3), 'M-2.9 2.6H2.9V5H-2.9Z', 0.7)
        line(ctx, C.goldHi, 'M-1.8 3.4H1.6', 0.7)
    } else if (kind === 'mermaid') {
        shape(
            ctx,
            tube(ctx, tone, 4),
            'M-3.1 -1.4Q0 -4.8 3.1 -1.4L3.6 1.4Q1.8 3 0 1.6Q-1.8 3 -3.6 1.4Z',
            0.8,
        )
        line(ctx, trim, 'M-3 1.2Q-1.6 2.4 0 1.2Q1.6 2.4 3 1.2', 0.6)
        line(ctx, shade(tone, 0.4), 'M-1.8 -1.6q.9 1.4 1.8 0q.9 1.4 1.8 0', 0.5)
    } else {
        shape(ctx, tube(ctx, cloth, 3.4), 'M-3.2 -1.2Q0 -4.8 3.2 -1.2L3.2 4H-3.2Z', 0.8)
        line(ctx, trim, 'M-3 3.4H3', 1)
    }
}

function foreArm(ctx: Ctx, { kind, tone, trim, hand }: Body) {
    if (kind === 'crab') {
        shape(ctx, tube(ctx, tone, 3), 'M-2 -1.6H2L2.8 4H-2.8Z')
        shape(
            ctx,
            tube(ctx, shade(tone, 0.1), 4),
            'M-3.2 3.6Q-5.4 7 -3.4 11.4Q-1.8 10 -.8 7.6Q1 10.4 3.6 11Q5.4 6.6 3 3.6Q0 2.2 -3.2 3.6Z',
        )
        line(ctx, shade(tone, 0.5), 'M-3 5.2Q-4 7.4 -3.2 9.2', 0.9)
        line(ctx, C.sandHi, 'M-3.2 10.4L-1.4 7.4M3 10.2L.6 7.6', 0.8)
        line(ctx, shade(tone, -0.4), 'M-3.4 8.2h.1M-1.8 5h.1M1.6 5.4h.1M3 7.4h.1', 0.9)
        return
    }
    if (kind === 'dolphin') shape(ctx, shade(tone, -0.22), 'M-2 -1.4L-7 -.4Q-4.4 2 -2 4.6Z')
    shape(ctx, tube(ctx, tone, 2.5), 'M-2.5 -1.6H2.5L2.2 5.6H-2.2Z')
    shape(ctx, hand, 'M-2.3 5.2Q-2.9 9.8 .4 10Q3.4 9.6 2.5 5.2Z')
    if (kind === 'king') {
        shape(ctx, tube(ctx, C.gold, 3), 'M-3 .4L0 -1L3 .4L2.5 5.6H-2.5Z')
        line(ctx, trim, 'M-1.6 3.8Q0 1.8 1.6 3.8', 1)
    } else if (kind === 'mermaid') {
        line(ctx, C.pearl, 'M-2.2 4.2H2.2', 1.5)
        line(ctx, C.pearlDark, 'M-1 4.2H-.8M.8 4.2H1', 1.5)
    } else line(ctx, shade(tone, -0.4), 'M-.4 8.2V9.6M1.4 8.2V9.3', 0.6)
}

function thigh(ctx: Ctx, { kind, tone, cloth, trim }: Body) {
    if (kind === 'crab') {
        shape(ctx, tube(ctx, tone, 2.8), 'M-2.6 -2H2.6Q3.6 5 2 12.4H-2Q-3.6 5 -2.6 -2Z')
        line(ctx, shade(tone, 0.45), 'M-1.2 0Q-2 4 -1.2 9')
        line(ctx, shade(tone, -0.45), 'M-2.8 9.4Q0 10.6 2.6 9.2M1.4 2h.1M.6 5h.1M1.8 7h.1', 0.7)
        return
    }
    if (kind === 'mermaid') {
        shape(ctx, tube(ctx, tone, 4), 'M-3.9 -2H3.9Q4.4 6 2.9 12.6H-2.9Q-4.4 6 -3.9 -2Z')
        scales(ctx, tone, 0, 11, 3.4)
        return
    }
    if (kind === 'king') {
        shape(ctx, tube(ctx, C.skin, 2.6), 'M-2.6 5H2.6L2.4 12.6H-2.4Z')
        shape(ctx, tube(ctx, cloth, 4.6), 'M-3.5 -2H3.5L5 8.6L2.6 7.6L.2 9.6L-2.4 7.8L-4.8 9Z')
        line(ctx, trim, 'M-4.4 7.8L-2.4 6.6L.2 8.4L2.6 6.4L4.6 7.4', 1)
        line(ctx, shade(cloth, -0.32), 'M-1.4 -1L-2 6M1.3 -1L2 6')
        return
    }
    shape(ctx, tube(ctx, tone, 3), 'M-3.2 3H3.2L2.7 12.6H-2.7Z')
    shape(ctx, tube(ctx, cloth, 4), 'M-3.7 -2H3.7L4.3 6.6L2.6 5.8L1.2 7.6L-.6 6L-2.2 7.8L-4.2 6.4Z')
    line(ctx, trim, 'M-3.7 .2H3.7', 1.3)
    line(ctx, shade(cloth, 0.3), 'M-2.2 2V5.6M0 2V5.8M2.2 2V5.4', 0.6)
    line(ctx, shade(tone, 0.35), 'M-1.4 8Q-1.8 10 -1.2 11.6', 0.6)
}

function shin(ctx: Ctx, { kind, tone, trim }: Body) {
    if (kind === 'crab') {
        shape(
            ctx,
            tube(ctx, tone, 3),
            'M-2.4 -2Q0 -3.2 2.4 -2L2.5 8.6Q0 10.6 -2.5 8.6Q-3 4 -2.4 -2Z',
        )
        line(ctx, shade(tone, 0.45), 'M-1 0Q-1.6 4 -1 8')
        shape(ctx, shade(tone, 0.12), 'M-3 -1.8L0 -3.8L3 -1.8L3.8 1.2L.6 .2L-3.4 1.6Z', 0.6)
        line(ctx, shade(tone, -0.45), 'M-1.8 5.4Q0 6.4 2.4 5M1.6 2.4h.1M.4 8.4h.1', 0.7)
        return
    }
    if (kind === 'mermaid') {
        shape(ctx, tube(ctx, tone, 3), 'M-2.9 -2H2.9Q2.8 4 1.9 7.6Q0 8.8 -1.9 7.6Q-2.8 4 -2.9 -2Z')
        scales(ctx, tone, 0, 6, 2.2)
        return
    }
    if (kind === 'king') {
        shape(ctx, tube(ctx, C.skin, 2.5), 'M-2.5 -2H2.5L2.2 9H-2.2Z')
        shape(ctx, tube(ctx, C.gold, 3), 'M-2.7 -1.4L0 -3L2.7 -1.4L2.3 5.4H-2.3Z')
        line(ctx, C.goldHi, 'M-1.2 -.8V4.6', 0.8)
        return
    }
    shape(ctx, tube(ctx, tone, 2.9), 'M-2.7 -2H2.7L2.7 8H-2.7Z')
    shape(ctx, tube(ctx, trim, 3.2), 'M-3 -1.6L0 -3.4L3 -1.6L2.8 5.6L0 7L-2.8 5.6Z', 0.7)
    line(ctx, C.goldHi, 'M-1.6 -.6V4.8', 0.6)
    line(ctx, C.goldDark, 'M-2.8 1H2.8M-2.6 3.6H2.6', 0.6)
}

function foot({ kind, tone, cloth, trim }: Body, density: number) {
    const paint = (ctx: Ctx) => {
        if (kind === 'crab') {
            shape(ctx, tube(ctx, tone, 4), 'M-2.6 8Q0 6.4 2.6 7.4Q5 9 7 12.3H-2.4Z')
            line(ctx, C.sandHi, 'M4.2 11.4L6 11.9', 0.9)
        } else if (kind === 'mermaid') {
            shape(
                ctx,
                tube(ctx, shade(tone, 0.18), 9),
                'M-1.6 6.4Q-6.6 6.4 -8.4 11.2Q-4.4 10.2 -2.4 12.3Q1 10.4 3.6 12.3Q6.6 11 10.6 12.3Q8.6 6.6 1.8 6.2Z',
            )
            line(ctx, trim, 'M-1.6 8Q-4 8.2 -6 9.8M0 8L.6 10.4M2 8Q5 8.4 8 10.6', 0.8)
        } else if (kind === 'king') {
            shape(ctx, C.skin, 'M-2.4 8H2.4Q6 9 8.2 10.6V11.6H-2.6Z', 0.8)
            line(ctx, C.goldDark, 'M-2.2 8.4H2M1.6 8.6L3.6 10.8M4.8 9.4L4 11', 1)
            line(ctx, C.woodDark, 'M-2.8 11.9H8.4', 1.3)
        } else {
            shape(ctx, tube(ctx, cloth, 8), 'M-3 6.6H2.6Q7 8 11.4 11L9.4 12.3H-3.2Z')
            line(ctx, shade(cloth, 0.4), 'M1.4 8.2L7.8 11.2M-.6 8.6L3.4 11.2', 0.8)
        }
    }
    return boot(kind === 'mermaid' ? 9 : 4, 12, density, paint, kind !== 'king')
}

function scales(ctx: Ctx, tone: string, from: number, to: number, half: number) {
    for (let y = from, i = 0; y < to; y += 2.4, i++) {
        const width = half * (1 - (y / 30) * 0.8)
        for (let x = -width + (i % 2 ? 1.1 : 0); x < width - 0.8; x += 2.2)
            line(
                ctx,
                i % 2 ? shade(tone, 0.42) : shade(tone, -0.3),
                `M${x} ${y}q1.1 1.9 2.2 0`,
                0.6,
            )
    }
}
