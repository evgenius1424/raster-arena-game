import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import { HOSPITAL_LOOKS, type Dress } from './looks'
import { H } from './palette'

type Ctx = CanvasRenderingContext2D

export const HOSPITAL_SIZES: CharacterSizes = {
    thigh: 11,
    shin: 11,
    torso: 13,
    upperArm: 7.5,
    foreArm: 7,
    neck: 1.5,
    hipY: 2,
    hipSpread: 2.1,
    shoulderSpread: 2.6,
    stride: 9,
    stepLift: 6,
}

const { shape, line } = inkPen(H.ink)

const COLORS: Record<string, string> = {
    b: '#3f86ff',
    r: '#f23b4a',
    white: '#f7f3e6',
    dk: '#a566f2',
    bn: '#ff932e',
    nuker: '#2cc274',
}

export function hospitalSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function hospitalCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { dress, ...parts } = (HOSPITAL_LOOKS[look] ?? HOSPITAL_LOOKS[0])!
    const out = drawLook(parts, limbs(dress(skin), density), skin, H.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, H.ink, darken)
    return out
}

function limbs(d: Dress, density: number) {
    return {
        upperArm: limb(14, 16, density, (ctx) => upperArm(ctx, d)),
        foreArm: limb(16, 18, density, (ctx) => foreArm(ctx, d)),
        thigh: limb(14, 19, density, (ctx) => thigh(ctx, d)),
        shin: limb(18, 20, density, (ctx) => shin(ctx, d)),
    }
}

function upperArm(ctx: Ctx, { sleeve, arm, short }: Dress) {
    if (short) {
        shape(ctx, tube(ctx, arm, 2.6), 'M-2.5 0 L2.5 0 L2.4 8 L-2.4 8Z')
        shape(ctx, tube(ctx, sleeve, 3.6), 'M-3.2 -1.6 Q0 -4.6 3.2 -1.6 L4 4.8 L-3.8 4.8Z')
        line(ctx, shade(sleeve, -0.34), 'M-3.6 3.6 L3.8 3.6')
        line(ctx, shade(sleeve, 0.34), 'M-2 -0.6 L-2.2 2.6')
        return
    }
    shape(ctx, tube(ctx, sleeve, 2.9), 'M-3 -1 Q0 -4.2 3 -1 L2.8 8 L-2.8 8Z')
    line(ctx, shade(sleeve, 0.34), 'M-1.8 0 L-1.6 6.6')
}

function foreArm(ctx: Ctx, { arm, cuff, hand, watch }: Dress) {
    shape(ctx, tube(ctx, arm, 2.7), 'M-2.6 -1.6 L2.6 -1.6 L2.4 5.2 L-2.4 5.2Z')
    if (cuff) shape(ctx, cuff, 'M-2.7 3 H2.7 V5.6 H-2.7Z', 0.7)
    shape(ctx, hand, 'M-2.3 5.6 Q-2.9 9.8 0.4 10 Q3.4 9.6 2.6 5.6Z')
    if (watch) line(ctx, watch, 'M-2.2 4.2 H2.2', 1.6)
}

function thigh(ctx: Ctx, { cloth, bare }: Dress) {
    shape(ctx, tube(ctx, cloth, 3.2), 'M-3.4 -2 L3.4 -2 L3.1 12.4 L-3.1 12.4Z')
    if (bare) return
    line(ctx, shade(cloth, -0.34), 'M1.4 0 L1.2 11.4', 0.7)
    line(ctx, shade(cloth, 0.24), 'M-1.6 0 L-1.5 11', 0.7)
}

function shin(ctx: Ctx, { cloth, bare, shoe, sole, fluffy }: Dress) {
    shape(ctx, tube(ctx, cloth, 2.9), 'M-2.8 -2 L2.8 -2 L2.7 9.4 L-2.7 9.4Z')
    if (bare) line(ctx, shade(cloth, -0.4), 'M-1 2 l1 .6 M0.6 4 l.9 .5 M-0.8 6 l1 .5', 0.5)
    else line(ctx, shade(cloth, -0.34), 'M1.2 -1 L1.4 8.4', 0.7)
    if (fluffy) {
        shape(ctx, shoe, 'M-3.6 12.4 Q-5 8.4 -1.6 8 Q1.6 6.6 4.4 7.8 Q9.6 8.6 9 12.4Z')
        line(
            ctx,
            shade(shoe, 0.5),
            'M-1.6 9.6 q1 -.8 1.8 0 M2.4 9 q1 -.8 2 0 M5.4 10.4 q1 -.8 1.8 0',
            0.8,
        )
        shape(ctx, shoe, 'M3.6 8.2 Q1.6 3.6 3.6 3.4 Q5.4 4 5.4 8Z', 0.7)
        line(ctx, H.ink, 'M7 10.4 h.1', 1.2)
        return
    }
    shape(ctx, shoe, 'M-3 8.6 L2.4 8.6 Q8.2 8.8 8.4 12.3 L-3.2 12.3Z')
    line(ctx, sole, 'M-2.6 11.7 H7.8', 1.3)
    line(ctx, shade(shoe, 0.5), 'M2 9.4 l1.6 1 M3.8 9.2 l1.4 1', 0.7)
}
