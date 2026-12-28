import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { boot, dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import type { Ctx } from './draw'
import { WIZARD_LOOKS, type Dress } from './looks'
import { W } from './palette'

export const WIZARD_SIZES: CharacterSizes = {
    thigh: 11,
    shin: 11,
    torso: 13,
    upperArm: 7.5,
    foreArm: 7,
    neck: 1.2,
    hipY: 2,
    hipSpread: 2.2,
    shoulderSpread: 2.2,
    stride: 8,
    stepLift: 5,
}

const { shape, line } = inkPen(W.ink)

const COLORS: Record<string, string> = {
    b: '#3f8dff',
    r: '#ee3b45',
    white: '#f2eee4',
    dk: '#a462f2',
    bn: '#ff9a2e',
    nuker: '#2fc873',
}

export function wizardSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function wizardCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { dress, ...parts } = (WIZARD_LOOKS[look] ?? WIZARD_LOOKS[0])!
    const out = drawLook(parts, limbs(dress(skin), density), skin, W.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, W.ink, darken)
    return out
}

function limbs(d: Dress, density: number) {
    return {
        upperArm: limb(15, 16, density, (ctx) => upperArm(ctx, d)),
        foreArm: limb(17, 18, density, (ctx) => foreArm(ctx, d)),
        thigh: limb(16, 20, density, (ctx) => thigh(ctx, d)),
        shin: limb(20, 20, density, (ctx) => shin(ctx, d)),
        boot: boot(4, 11, density, (ctx) => foot(ctx, d), d.leg === 'robe' || d.leg === 'skirt'),
    }
}

function upperArm(ctx: Ctx, { arm, sleeve, trim }: Dress) {
    shape(ctx, tube(ctx, sleeve, 2.8), 'M-2.8 -1Q0 -4 2.8 -1L2.7 8H-2.7Z')
    line(ctx, shade(sleeve, 0.36), 'M-1.8 0L-1.5 6.6')
    if (arm === 'plate') {
        shape(ctx, tube(ctx, W.silver, 5), 'M-4.4 -2Q-1 -6 4 -3.6Q5.4 -.6 4.4 2.6L0 5.2L-4.4 2Z')
        line(ctx, W.silverHi, 'M-3.6 -1.4Q-.6 -4.6 3.4 -2.8M0 4.2V-3', 0.8)
        line(ctx, trim, 'M-4 1.6L0 4.4L4 2.2', 1)
    } else if (arm === 'puff') {
        shape(
            ctx,
            tube(ctx, sleeve, 4.4),
            'M-2.6 -2.6Q0 -5 2.6 -2.6Q5.6 .6 3 4.4H-3Q-5.6 .6 -2.6 -2.6Z',
        )
        line(ctx, trim, 'M-2.8 4.2H2.8', 1.2)
    } else if (arm === 'bracer') {
        shape(ctx, tube(ctx, trim, 4), 'M-3.6 -1.6Q0 -5 3.6 -1.6L2 3.4L0 1.6L-2 4Z')
    }
}

function foreArm(ctx: Ctx, { arm, sleeve, trim, hand }: Dress) {
    shape(ctx, hand, 'M-2.1 5.2Q-2.7 9.6 .4 9.8Q3.2 9.4 2.4 5.2Z')
    if (arm === 'bell') {
        shape(ctx, tube(ctx, sleeve, 4), 'M-2.6 -1.8H2.6L4.4 5.4Q1 7.4 -5.6 8.4Q-3.4 3 -2.6 -1.8Z')
        line(ctx, trim, 'M4 5Q1 6.6 -4.8 7.6', 1.5)
        line(ctx, shade(sleeve, -0.34), 'M-1 0L-2.8 6')
    } else {
        shape(ctx, tube(ctx, sleeve, 2.6), 'M-2.5 -1.6H2.5L2.3 5.6H-2.3Z')
        if (arm === 'puff') line(ctx, trim, 'M-2.2 4.8H2.2', 1.4)
        else {
            const cuff = arm === 'plate' ? W.silver : W.leather
            shape(ctx, tube(ctx, cuff, 3), 'M-3 -.6L0 -2L3 -.6L2.6 5.6H-2.6Z')
            line(ctx, trim, 'M0 -.6V4.6M-2 4.6H2', 0.9)
        }
    }
}

function thigh(ctx: Ctx, { leg, cloth, trim }: Dress) {
    if (leg === 'robe' || leg === 'skirt') {
        shape(ctx, tube(ctx, cloth, 4.4), 'M-3.4 -2H3.4L4.6 12.6Q0 13.6 -4.6 12.6Z')
        line(ctx, shade(cloth, -0.3), 'M-1.4 1L-1.8 11M1.4 1L2 11')
        return
    }
    shape(ctx, tube(ctx, cloth, 3), 'M-3.3 -2H3.3L2.8 12.4H-2.8Z')
    line(ctx, shade(cloth, 0.3), 'M-1.7 1L-1.4 10')
    if (leg !== 'greave') return
    shape(ctx, tube(ctx, W.silver, 4), 'M-3.2 7L0 5L3.2 7L2.8 12.4H-2.8Z')
    line(ctx, trim, 'M-2.8 7.6L0 5.8L2.8 7.6', 0.9)
}

function shin(ctx: Ctx, { leg, cloth, trim }: Dress) {
    if (leg === 'skirt') {
        shape(ctx, '#efe6da', 'M-2.4 -2H2.4L2 9H-2Z')
        for (let y = 0; y < 8; y += 3) line(ctx, cloth, `M-2.1 ${y}H2.1`, 1.5)
        shape(
            ctx,
            tube(ctx, cloth, 5),
            'M-4.6 -2H4.6L5.8 3.6L3.4 5.2L1 3.8L-1.4 5.4L-3.6 3.8L-5.8 4.6Z',
        )
        line(ctx, trim, 'M-5.2 3.4L-3.6 2.8L-1.4 4.4L1 2.8L3.4 4.2L5.2 2.8', 0.9)
        return
    }
    if (leg === 'robe') {
        shape(ctx, tube(ctx, cloth, 5), 'M-4.6 -2H4.6L5.6 8Q0 10.4 -6 8.6Z')
        line(ctx, trim, 'M-5.4 7.2Q0 9 5.2 6.8', 1.6)
        line(ctx, shade(cloth, -0.3), 'M-1.8 0L-2.4 6M1.6 0L2.2 6')
        return
    }
    const leather = leg === 'greave' ? W.silver : W.leather
    shape(ctx, tube(ctx, leather, 3), 'M-3.2 -1.6L0 -3L3.2 -1.6L2.6 9.6H-2.8Z')
    line(ctx, shade(leather, 0.4), 'M-1.6 0L-1.4 7', 0.8)
    line(ctx, trim, leg === 'greave' ? 'M0 -1.6V6.6' : 'M-3 1.4H3M-2.8 6.4H2.8', 1)
}

function foot(ctx: Ctx, { leg, trim }: Dress) {
    if (leg === 'skirt') {
        shape(ctx, W.boot, 'M-2.8 6H2.8Q5 9 9.4 9.4Q8.6 12.2 5 12.2H-2.8Z')
        line(ctx, trim, 'M-1 8.4H2.4', 1.2)
        return
    }
    if (leg === 'robe') {
        shape(ctx, W.boot, 'M-2.6 6H3Q5.6 8.6 9 7.6Q10.4 12.2 6 12.3H-2.6Z')
        return
    }
    const leather = leg === 'greave' ? W.silver : W.leather
    shape(ctx, tube(ctx, leather, 3), 'M-2.9 7.6H2.6Q7.4 8 9 11L8 12.3H-3.2Z')
    if (leg === 'greave') line(ctx, trim, 'M1.4 8L4.6 9.6', 1)
    line(ctx, W.ink, 'M-3 11.4H8', 0.7)
}
