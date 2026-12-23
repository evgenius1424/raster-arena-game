import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import type { Ctx } from './draw'
import { METAL_LOOKS, type Kit } from './looks'
import { M } from './palette'

export const METAL_SIZES: CharacterSizes = {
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

const { shape, line } = inkPen(M.ink)

const COLORS: Record<string, string> = {
    b: '#3f8cff',
    r: '#ee3f4c',
    white: '#f6efe0',
    dk: '#a566f2',
    bn: '#ff932e',
    nuker: '#4cc262',
}

export function metalSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function metalCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { kit, ...parts } = (METAL_LOOKS[look] ?? METAL_LOOKS[0])!
    const out = drawLook(parts, limbs(kit(skin), density), skin, M.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, M.ink, darken)
    return out
}

function limbs(kit: Kit, density: number) {
    return {
        upperArm: limb(14, 16, density, (ctx) => upperArm(ctx, kit)),
        foreArm: limb(18, 18, density, (ctx) => foreArm(ctx, kit)),
        thigh: limb(16, 19, density, (ctx) => thigh(ctx, kit)),
        shin: limb(18, 20, density, (ctx) => shin(ctx, kit)),
    }
}

function upperArm(ctx: Ctx, { tone, sleeve, stripe }: Kit) {
    const color = sleeve ?? tone
    shape(ctx, tube(ctx, color, 3), 'M-2.8 -1Q0 -4 2.8 -1L2.5 8H-2.5Z')
    line(ctx, shade(color, 0.3), 'M-1.4 .4Q-2 3 -1.2 6')
    if (stripe) line(ctx, stripe, 'M-2.4 1.2H2.4M-2.3 4.2H2.3M-2.2 7H2.2', 1.4)
    if (!sleeve)
        line(ctx, '#6a3a52', 'M-.8 3q1.400 -1.800 2 0q.2 1.600 -1.800 2.600M-1 5.600l2.400 1', 0.9)
}

function foreArm(ctx: Ctx, { tone, hand, sleeve, stripe, band, spikes }: Kit) {
    const color = sleeve ?? tone
    shape(ctx, hand, 'M-2.3 5.6Q-2.9 9.8 .4 10Q3.4 9.6 2.6 5.6Z')
    line(ctx, M.ink, 'M-.6 9.800h.1M1 9.800h.1M2.200 9h.1', 0.9)
    shape(ctx, tube(ctx, color, 2.6), 'M-2.5 -1.6H2.5L2.3 5.8H-2.3Z')
    if (stripe) line(ctx, stripe, 'M-2.2 0H2.2M-2.2 2.6H2.2M-2.1 5H2.1', 1.4)
    if (!band) return
    shape(ctx, band, 'M-2.8 1.8H2.8V5.4H-2.8Z', 0.8)
    if (!spikes) {
        line(ctx, '#a89c92', 'M-2.2 2.800L2.200 4.200M-2.200 4.600L1 5', 0.6)
        return
    }
    for (const y of [2.6, 4.6])
        for (const side of [-1, 1])
            shape(
                ctx,
                M.steelHi,
                `M${side * 2.6} ${y - 0.9}L${side * 4.4} ${y}L${side * 2.6} ${y + 0.9}Z`,
                0.5,
            )
}

function thigh(ctx: Ctx, { cloth, seam, stripe }: Kit) {
    shape(ctx, tube(ctx, cloth, 3.6), 'M-3.2 -2H3.2L2.8 12.4H-2.8Z')
    line(ctx, seam, 'M-1.5 0L-1.3 11.6', 1)
    if (stripe && seam === cloth)
        line(ctx, stripe, 'M-2.7 4.4H2.7M-2.6 7.600H2.6M-2.5 10.800H2.5', 1.5)
}

function shin(ctx: Ctx, { cloth, seam, stripe, shoe, sole, lace }: Kit) {
    shape(ctx, tube(ctx, cloth, 2.9), 'M-2.6 -2H2.6L2.4 9H-2.4Z')
    if (stripe && seam === cloth) line(ctx, stripe, 'M-2.4 .6H2.4M-2.3 3.6H2.3', 1.5)
    else {
        line(ctx, seam, 'M-1.2 -1.4L-1.3 7', 0.9)
        shape(ctx, '#e9cfc6', 'M.2 -.6Q2 -1.200 2.200 .4Q1.600 1.600 .2 1Z', 0.4)
    }
    shape(ctx, shoe, 'M-3.2 5.8Q0 7 2.4 5.8Q3.4 8.4 6.4 9Q8.8 9.6 8.6 12.3H-3.4Z')
    line(ctx, sole, 'M-2.900 11.6H8.1', 1.4)
    line(ctx, lace, 'M1.6 7.400l1.800 -.4M2.8 8.8l1.6 -.8', 0.8)
}
