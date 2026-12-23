import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import { OFFICE_LOOKS, type Outfit } from './looks'
import { O } from './palette'

type Ctx = CanvasRenderingContext2D

export const OFFICE_SIZES: CharacterSizes = {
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

const { shape, line } = inkPen(O.ink)

const COLORS: Record<string, string> = {
    b: '#3f86ff',
    r: '#f0444e',
    white: '#f6f0e4',
    dk: '#a26af0',
    bn: '#ff932e',
    nuker: '#2fbf78',
}

export function officeSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function officeCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { outfit, ...parts } = (OFFICE_LOOKS[look] ?? OFFICE_LOOKS[0])!
    const out = drawLook(parts, limbs(outfit(skin), density), skin, O.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, O.ink, darken)
    return out
}

function limbs(o: Outfit, density: number) {
    return {
        upperArm: limb(14, 16, density, (ctx) => upperArm(ctx, o)),
        foreArm: limb(16, 18, density, (ctx) => foreArm(ctx, o)),
        thigh: limb(14, 19, density, (ctx) => thigh(ctx, o)),
        shin: limb(18, 20, density, (ctx) => shin(ctx, o)),
    }
}

function upperArm(ctx: Ctx, { sleeve, hand, short }: Outfit) {
    if (short) shape(ctx, tube(ctx, hand, 2.4), 'M-2.3 2 L2.3 2 L2.2 8 L-2.2 8Z')
    const end = short ? 4.6 : 8
    shape(ctx, tube(ctx, sleeve, 3), `M-3.1 -1 Q0 -4.4 3.1 -1 L3 ${end} L-3 ${end}Z`)
    line(ctx, shade(sleeve, 0.36), `M-1.8 0 L-1.7 ${end - 1.6}`)
}

function foreArm(ctx: Ctx, { sleeve, cuff, hand, short, wrist }: Outfit) {
    if (short) shape(ctx, tube(ctx, hand, 2.4), 'M-2.3 -1.6 L2.3 -1.6 L2.1 6 L-2.1 6Z')
    else {
        shape(ctx, tube(ctx, sleeve, 2.8), 'M-2.8 -1.6 L2.8 -1.6 L2.6 4.2 L-2.6 4.2Z')
        shape(ctx, cuff, 'M-2.7 3.6 H2.7 V5.8 H-2.7Z', 0.7)
    }
    shape(ctx, hand, 'M-2.3 5.6 Q-2.9 9.8 0.4 10 Q3.4 9.6 2.6 5.6Z')
    if (wrist) shape(ctx, wrist, 'M-2.5 3.6 H2.5 V5.6 H-2.5Z', 0.6)
}

function thigh(ctx: Ctx, { trousers, crease }: Outfit) {
    shape(ctx, tube(ctx, trousers, 3.4), 'M-3.4 -2 L3.4 -2 L3.1 12.4 L-3.1 12.4Z')
    line(ctx, crease, 'M0.8 0 L0.7 11.6', 0.8)
}

function shin(ctx: Ctx, { trousers, crease, shoe, sole, sock }: Outfit) {
    shape(ctx, shoe, 'M-3 8.4 L2.2 8.2 Q8 8.8 8.4 11.6 L8.2 12.2 L-3.2 12.2Z')
    shape(ctx, sole, 'M-3.4 11.4 H8.6 V12.6 H-3.4Z', 0.6)
    line(ctx, shade(shoe, 0.5), 'M2.6 9.4 Q5 9.6 6.4 10.6', 0.8)
    shape(ctx, sock, 'M-2.2 6.6 H2.2 V9 H-2.2Z', 0.6)
    shape(ctx, tube(ctx, trousers, 3), 'M-3 -2 L3 -2 L3.2 7.6 L-3 7.6Z')
    line(ctx, crease, 'M0.7 -1.4 L0.9 7', 0.8)
}
