import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import { WEDDING_LOOKS, type Outfit } from './looks'
import { W } from './palette'

type Ctx = CanvasRenderingContext2D

export const WEDDING_SIZES: CharacterSizes = {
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

const { shape, line } = inkPen(W.ink)

const COLORS: Record<string, string> = {
    b: '#3f86ff',
    r: '#f23b4a',
    white: '#fbf6ec',
    dk: '#a566f2',
    bn: '#ff932e',
    nuker: '#2cc274',
}

export function weddingSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function weddingCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { outfit, ...parts } = (WEDDING_LOOKS[look] ?? WEDDING_LOOKS[0])!
    const out = drawLook(parts, limbs(outfit(skin), density), skin, W.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, W.ink, darken)
    return out
}

function limbs(o: Outfit, density: number) {
    return {
        upperArm: limb(14, 16, density, (ctx) => upperArm(ctx, o)),
        foreArm: limb(16, 18, density, (ctx) => foreArm(ctx, o)),
        thigh: limb(16, 19, density, (ctx) => thigh(ctx, o)),
        shin: limb(18, 20, density, (ctx) => shin(ctx, o)),
    }
}

function upperArm(ctx: Ctx, { sleeve }: Outfit) {
    shape(ctx, tube(ctx, sleeve, 3.1), 'M-3.2 -1 Q0 -4.4 3.2 -1 L3 8 L-3 8Z')
    line(ctx, shade(sleeve, 0.34), 'M-1.8 0 L-1.6 6.6')
}

function foreArm(ctx: Ctx, { sleeve, cuff, hand }: Outfit) {
    shape(ctx, tube(ctx, sleeve, 2.9), 'M-2.9 -1.6 L2.9 -1.6 L2.7 4.4 L-2.7 4.4Z')
    shape(ctx, cuff, 'M-2.8 3.6 H2.8 V5.6 H-2.8Z', 0.7)
    shape(ctx, hand, 'M-2.3 5.4 Q-2.9 9.8 0.4 10 Q3.4 9.6 2.6 5.4Z')
}

function thigh(ctx: Ctx, { cloth, seam, width, skirt }: Outfit) {
    shape(
        ctx,
        tube(ctx, cloth, width),
        skirt
            ? 'M-3.8 -2 H3.8 L4.6 9.4 Q0 11.4 -5 9.8Z'
            : `M-3.4 -2 H3.4 L${width} 12.4 H${-width}Z`,
    )
    line(ctx, seam, skirt ? 'M-1.6 0 L-2.2 8.6 M1.8 1 L2.2 8.4' : 'M-1.4 0 L-1.4 11.6', 0.8)
}

function shin(ctx: Ctx, { cloth, seam, shoe, sole, width, skirt }: Outfit) {
    if (skirt) shape(ctx, skirt, 'M-2.3 -2 H2.3 L2 9.4 H-2Z')
    else {
        shape(
            ctx,
            tube(ctx, cloth, width),
            `M${-width} -2 H${width} L${width + 0.3} 9.2 H${-width - 0.3}Z`,
        )
        line(ctx, seam, 'M-1.4 -1.4 L-1.5 8.4', 0.8)
    }
    shape(ctx, shoe, 'M-3.4 7.8 L2 7.8 Q3.6 9 6.6 9.4 Q8.6 10.2 8.4 12.4 H-3.6Z')
    line(ctx, shade(shoe, -0.36), 'M1.6 8.8 L2.6 10 M3.2 9.2 L4 10.2', 0.7)
    shape(ctx, sole, 'M-3.8 11 H8.6 V13 H-3.8Z', 0.7)
}
