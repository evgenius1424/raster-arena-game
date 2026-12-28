import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { boot, dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import type { Ctx } from './draw'
import { BUZZER_LOOKS, type Kit } from './looks'
import { B } from './palette'

export const BUZZER_SIZES: CharacterSizes = {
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

const { shape, line } = inkPen(B.ink)

const COLORS: Record<string, string> = {
    b: '#3f8cff',
    r: '#f23b4a',
    white: '#fbf4e4',
    dk: '#a566f2',
    bn: '#ff932e',
    nuker: '#2cc274',
}

export function buzzerSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function buzzerCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { kit, ...parts } = (BUZZER_LOOKS[look] ?? BUZZER_LOOKS[0])!
    const out = drawLook(parts, limbs(kit(skin), density), skin, B.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, B.ink, darken)
    return out
}

function limbs(kit: Kit, density: number) {
    return {
        upperArm: limb(14, 16, density, (ctx) => upperArm(ctx, kit)),
        foreArm: limb(16, 18, density, (ctx) => foreArm(ctx, kit)),
        thigh: limb(16, 19, density, (ctx) => thigh(ctx, kit)),
        shin: limb(18, 20, density, (ctx) => shin(ctx, kit)),
        boot: boot(5, 10, density, (ctx) => sneaker(ctx, kit)),
    }
}

function upperArm(ctx: Ctx, { tone, sleeve }: Kit) {
    shape(ctx, tube(ctx, tone, 2.7), 'M-2.8 -1 Q0 -4 2.8 -1 L2.5 8 L-2.5 8Z')
    if (!sleeve) {
        line(ctx, shade(tone, 0.24), 'M-1.4 .4 Q-2 3 -1.2 6')
        return
    }
    shape(ctx, tube(ctx, B.cream, 3.4), 'M-3.2 -1 Q0 -4.6 3.2 -1 L3.6 5.4 H-3.6Z')
    line(ctx, sleeve, 'M-1.8 -2.2 L-2 4.8 M1.2 -2.4 L1.4 4.8', 1.4)
}

function foreArm(ctx: Ctx, { tone, hand, band }: Kit) {
    shape(ctx, tube(ctx, tone, 2.4), 'M-2.5 -1.6 L2.5 -1.6 L2.1 5.4 L-2.1 5.4Z')
    shape(ctx, hand, 'M-2.3 5.6 Q-2.9 9.8 0.4 10 Q3.4 9.6 2.6 5.6Z')
    if (!band) return
    shape(ctx, band, 'M-2.7 2.8 H2.7 V5.8 H-2.7Z', 0.8)
    line(ctx, shade(band, 0.5), 'M-1.8 3.7 H1.4', 0.7)
}

function thigh(ctx: Ctx, { tone, cloth, trim, trousers }: Kit) {
    if (trousers) {
        shape(ctx, tube(ctx, cloth, 3), 'M-3.3 -2 L3.3 -2 L3 12.4 L-3 12.4Z')
        line(ctx, trim, 'M-1.4 0 L-1.2 11.6', 0.9)
        return
    }
    shape(ctx, tube(ctx, tone, 2.6), 'M-2.6 5 H2.6 L2.4 12.6 H-2.4Z')
    shape(ctx, tube(ctx, cloth, 4.6), 'M-3.5 -2 L3.5 -2 L4.9 8.8 Q0 10.2 -4.9 8.8Z')
    line(ctx, trim, 'M-1.7 -1 L-2.6 8.8', 1.5)
    line(ctx, shade(cloth, -0.34), 'M1.2 1 L2 8.6')
    line(ctx, trim, 'M-4.4 7.6 Q0 9 4.4 7.6', 0.9)
}

function shin(ctx: Ctx, { tone, cloth, trim, trousers, accent }: Kit) {
    if (trousers) {
        shape(ctx, tube(ctx, cloth, 2.9), 'M-2.8 -2 L2.8 -2 L3.1 9.4 L-3.1 9.4Z')
        line(ctx, trim, 'M-1.2 -1.4 L-1.4 8.6', 0.9)
    } else {
        shape(ctx, tube(ctx, tone, 2.4), 'M-2.4 -2 L2.4 -2 L2.2 8 L-2.2 8Z')
        shape(ctx, B.cream, 'M-2.5 3.4 H2.5 L2.4 8.6 H-2.4Z', 0.8)
        line(ctx, accent, 'M-2.2 4.7 H2.2', 1)
    }
}

function sneaker(ctx: Ctx, { trousers, shoe, accent }: Kit) {
    shape(ctx, shoe, 'M-3.2 6.8 Q0 8.2 2.4 6.8 Q3.6 8.6 6.4 9 Q8.8 9.6 8.6 12.3 L-3.4 12.3Z')
    line(ctx, trousers ? '#6d7690' : '#ffffff', 'M-3 11.6 H8.2', 1.3)
    line(ctx, accent, 'M-2.2 10.2 Q1.4 11 4.2 9.2', 1.2)
    line(ctx, B.ink, 'M2.4 8.6 l1 -1 M3.9 9.2 l.9 -1', 0.6)
}
