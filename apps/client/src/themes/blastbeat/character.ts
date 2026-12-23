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

function upperArm(ctx: Ctx, { tone, sleeve, robe }: Kit) {
    const color = sleeve ?? tone
    shape(
        ctx,
        tube(ctx, color, 3),
        robe ? 'M-3.2 -1Q0 -4.6 3.2 -1L3.6 8.4H-3.6Z' : 'M-2.8 -1Q0 -4 2.8 -1L2.5 8H-2.5Z',
    )
    line(ctx, shade(color, 0.3), 'M-1.4 .4Q-2 3 -1.2 6')
    if (!sleeve) line(ctx, '#4b5a78aa', 'M-.6 3.4q1.4 -1.4 2 .4t-1.6 2.200', 0.8)
}

function foreArm(ctx: Ctx, { tone, hand, sleeve, band, spikes, robe }: Kit) {
    const color = sleeve ?? tone
    shape(ctx, hand, 'M-2.3 5.6Q-2.9 9.8 .4 10Q3.4 9.6 2.6 5.6Z')
    shape(
        ctx,
        tube(ctx, color, 2.6),
        robe ? 'M-3 -1.6H3L4.4 6.4L-4.2 5.4Z' : 'M-2.5 -1.6H2.5L2.1 5.4H-2.1Z',
    )
    if (!band) return
    shape(ctx, band, 'M-2.8 1.8H2.8V5.4H-2.8Z', 0.8)
    if (!spikes) {
        line(ctx, shade(band, 0.45), 'M-1.8 2.8H1.6', 0.7)
        return
    }
    for (const y of [2.6, 4.6])
        for (const side of [-1, 1])
            shape(
                ctx,
                M.steelHi,
                `M${side * 2.6} ${y - 0.9}L${side * 5} ${y}L${side * 2.6} ${y + 0.9}Z`,
                0.5,
            )
}

function thigh(ctx: Ctx, { tone, cloth, seam, shorts, robe }: Kit) {
    if (robe) {
        shape(
            ctx,
            tube(ctx, cloth, 4),
            'M-3.8 -2H3.8L4.2 12L1.6 10.6L-.6 12.8L-2.4 10.8L-4.4 12.4Z',
        )
        line(ctx, seam, 'M.8 1L1 9')
        return
    }
    if (shorts) shape(ctx, tube(ctx, tone, 2.8), 'M-2.8 5H2.8L2.6 12.6H-2.6Z')
    shape(
        ctx,
        tube(ctx, cloth, 3.6),
        shorts ? 'M-3.6 -2H3.6L4.6 9.6Q0 10.8 -4.6 9.6Z' : 'M-3.2 -2H3.2L2.8 12.4H-2.8Z',
    )
    line(
        ctx,
        seam,
        shorts ? 'M-3.4 3.4H.4V7H-3.4M-4.2 8.6Q0 9.8 4.2 8.6' : 'M-1.5 0L-1.3 11.6',
        0.9,
    )
}

function shin(ctx: Ctx, { tone, cloth, seam, shorts, robe, shoe, sole, lace }: Kit) {
    const color = shorts || robe ? tone : cloth
    const half = robe ? 1.7 : 2.6
    shape(ctx, tube(ctx, color, half + 0.3), `M${-half} -2H${half}L${half - 0.2} 9H${-half + 0.2}Z`)
    if (shorts) {
        line(ctx, '#4b5a78', 'M-1 1.4l2 1.6l-2 1.4', 0.9)
        shape(ctx, '#e8e2d4', 'M-2.7 4.6H2.7V8.6H-2.7Z', 0.7)
    } else if (!robe) {
        line(ctx, seam, 'M-1.2 -1.4L-1.3 7', 0.8)
        line(ctx, shade(color, 0.36), 'M.2 1.600H1.800', 0.8)
    }
    shape(ctx, shoe, 'M-3.2 5.8Q0 7 2.4 5.8Q3.4 8.4 6.4 9Q8.8 9.6 8.6 12.3H-3.4Z')
    line(ctx, sole, 'M-2.900 11.6H8.1', 1.4)
    line(ctx, lace, 'M1.6 7.400l1.800 -.4M2.8 8.8l1.6 -.8', 0.8)
}
