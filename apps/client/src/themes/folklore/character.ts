import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { boot, dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import { FOLKLORE_LOOKS, type Dress } from './looks'
import { P } from './palette'

type Ctx = CanvasRenderingContext2D

export const FOLKLORE_SIZES: CharacterSizes = {
    thigh: 11,
    shin: 11,
    torso: 13,
    upperArm: 7.5,
    foreArm: 7,
    neck: 1.5,
    hipY: 2,
    hipSpread: 2.2,
    shoulderSpread: 2.6,
    stride: 9,
    stepLift: 6,
}

const { shape, line } = inkPen(P.ink)

const COLORS: Record<string, string> = {
    b: '#3483ff',
    r: '#f2333f',
    white: '#fbf4e4',
    dk: '#a55df5',
    bn: '#ff8f1f',
    nuker: '#22c268',
}

export function folkloreSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function folkloreCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { dress, ...parts } = (FOLKLORE_LOOKS[look] ?? FOLKLORE_LOOKS[0])!
    const out = drawLook(parts, limbs(dress(skin), density), skin, P.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, P.ink, darken)
    return out
}

function limbs(d: Dress, density: number) {
    return {
        upperArm: limb(14, 16, density, (ctx) => upperArm(ctx, d)),
        foreArm: limb(16, 18, density, (ctx) => foreArm(ctx, d)),
        thigh: limb(14, 19, density, (ctx) => thigh(ctx, d)),
        shin: limb(18, 20, density, (ctx) => shin(ctx, d)),
        boot: boot(5, 10, density, (ctx) => foot(ctx, d), d.leg === 'skirt'),
    }
}

function upperArm(ctx: Ctx, { arm, sleeve, trim }: Dress) {
    if (arm === 'puff') {
        shape(
            ctx,
            tube(ctx, sleeve, 5),
            'M-2.6 -2.6 Q0 -5 2.6 -2.6 Q6.4 2 3.4 8 L-3.4 8 Q-6.4 2 -2.6 -2.6Z',
        )
        line(ctx, shade(sleeve, -0.22), 'M-1.4 0 Q-2.4 4 -1.2 7 M1.6 0 Q2.6 4 1.4 7')
        line(ctx, trim, 'M-3.6 -1.4 Q0 0.6 3.6 -1.4', 1.4)
        return
    }
    const half = arm === 'fur' ? 3.7 : 2.8
    shape(ctx, tube(ctx, sleeve, half), `M-3 -1 Q0 -4.2 3 -1 L${half} 8 L${-half} 8Z`)
    if (arm === 'mail') {
        line(ctx, P.steelHi, 'M-2 1 h.8 M0 1 h.8 M-1 3 h.8 M1 3 h.8 M-2 5 h.8 M0 5 h.8', 0.8)
        shape(ctx, tube(ctx, trim, 4.6), 'M-4.2 -3 Q0 -5 4.2 -3 L4.6 2.4 Q0 4.6 -4.6 2.4Z')
        line(ctx, P.gold, 'M-4.2 1.8 Q0 3.8 4.2 1.8', 1)
    } else line(ctx, shade(sleeve, 0.36), `M-1.9 0 L${-half + 1.2} 6.6`)
}

function foreArm(ctx: Ctx, { arm, sleeve, trim, hand }: Dress) {
    if (arm === 'fur') {
        shape(ctx, tube(ctx, hand, 3.6), 'M-3.4 -2 L3.4 -2 L3.6 5 Q5 9.8 1 10.6 Q-4 10.8 -3.8 5Z')
        line(ctx, trim, 'M-3 -1 H3', 1.8)
        line(ctx, P.cream, 'M0.4 10 l.4 1.6 M2.4 9.6 l.8 1.4 M-1.6 10 l0 1.6', 1.1)
        return
    }
    if (arm === 'puff') {
        shape(ctx, tube(ctx, sleeve, 3.6), 'M-3.4 -2 L3.4 -2 Q5 2 2.6 5.4 L-2.6 5.4 Q-5 2 -3.4 -2Z')
        line(ctx, trim, 'M-2.4 4.8 H2.4', 1.7)
    } else {
        shape(ctx, tube(ctx, sleeve, 2.7), 'M-2.6 -1.6 L2.6 -1.6 L2.4 5.4 L-2.4 5.4Z')
        if (arm === 'mail') {
            shape(ctx, P.gold, 'M-3 -0.4 L3 -0.4 L2.7 5.4 L-2.7 5.4Z')
            line(ctx, P.goldHi, 'M-1 0.6 V4.6', 0.9)
        } else line(ctx, trim, 'M-2.3 4.4 H2.3', 1.6)
    }
    shape(ctx, hand, 'M-2.3 5.4 Q-2.9 9.8 0.4 10 Q3.4 9.6 2.6 5.4Z')
}

function thigh(ctx: Ctx, { leg, cloth }: Dress) {
    const half = leg === 'skirt' ? 4.5 : leg === 'fur' ? 3.9 : 3
    shape(ctx, tube(ctx, cloth, half), `M-3.6 -2 L3.6 -2 L${half} 12.4 L${-half} 12.4Z`)
    if (leg === 'lapti') line(ctx, P.vermilion, 'M-1.2 0 L-1 11.6 M1.2 0 L1.2 11.6', 0.6)
    else line(ctx, shade(cloth, leg === 'skirt' ? -0.3 : 0.24), 'M-1.7 1 L-1.4 10')
}

function shin(ctx: Ctx, { leg, cloth, trim }: Dress) {
    if (leg === 'fur') {
        shape(ctx, tube(ctx, P.fur, 3.6), 'M-3.5 -2 L3.5 -2 L3.6 9 Q0 10.4 -3.6 9Z')
        return
    }
    if (leg === 'lapti') {
        shape(ctx, P.cream, 'M-2.7 -2 L2.7 -2 L2.7 9.6 L-2.7 9.6Z')
        line(
            ctx,
            '#8d6a3a',
            'M-2.6 0 L2.6 3 M2.6 0 L-2.6 3 M-2.6 3 L2.6 6 M2.6 3 L-2.6 6 M-2.6 6 L2.6 9 M2.6 6 L-2.6 9',
            0.8,
        )
        return
    }
    shape(ctx, tube(ctx, trim, 3), 'M-3 -1 L3 -1 L2.7 9.6 L-2.8 9.6Z')
    line(ctx, P.gold, 'M-2.4 0.4 H2.4', 1.4)
    if (leg !== 'skirt') return
    shape(ctx, tube(ctx, cloth, 5), 'M-4.5 -2 L4.5 -2 L5.6 5.6 Q0 7.6 -5.6 5.6Z')
    line(ctx, P.gold, 'M-5 4.4 Q0 6.2 5 4.4', 1.2)
}

function foot(ctx: Ctx, { leg, trim }: Dress) {
    if (leg === 'fur') {
        shape(ctx, tube(ctx, P.fur, 3.6), 'M-3.6 8 Q0 6 3.6 7.2 Q8.6 7.6 8.4 12.2 L-4 12.2Z')
        line(ctx, P.cream, 'M5 12 l.6 -1.6 M7.2 12 l.2 -1.4', 1)
        return
    }
    if (leg === 'lapti') {
        shape(ctx, P.bast, 'M-3.4 8 L2.6 8 Q8 8.6 8 12.3 L-3.4 12.3Z')
        line(
            ctx,
            P.bastDark,
            'M-2.6 9 L1 12 M0.6 8.6 L4.4 12 M3.6 9 L6.8 12 M0.6 8.8 L-2.6 12 M4 9.2 L1 12 M6.6 10 L4.6 12',
            0.7,
        )
        return
    }
    shape(ctx, tube(ctx, trim, 3), 'M-3 7.6 L2.7 7.6 Q7.4 7.8 8.6 10.4 L8 12.3 L-3.2 12.3Z')
    line(ctx, P.ink, 'M-3 11.4 H7.6', 0.8)
}
