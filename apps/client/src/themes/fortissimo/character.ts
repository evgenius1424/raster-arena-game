import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { boot, dim, drawLook, inkPen, limb, tube } from '../looks'
import type { CharacterArt, CharacterSizes } from '../types'
import { FORTISSIMO_LOOKS, type Dress } from './looks'
import { F } from './palette'

type Ctx = CanvasRenderingContext2D

export const FORTISSIMO_SIZES: CharacterSizes = {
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

const { shape, line } = inkPen(F.ink)

const COLORS: Record<string, string> = {
    b: '#3f86ff',
    r: '#f23b4a',
    white: '#fbf4e4',
    dk: '#a566f2',
    bn: '#ff932e',
    nuker: '#2cc274',
}

export function fortissimoSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function fortissimoCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { dress, ...parts } = (FORTISSIMO_LOOKS[look] ?? FORTISSIMO_LOOKS[0])!
    const out = drawLook(parts, limbs(dress(skin), density), skin, F.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, F.ink, darken)
    return out
}

function limbs(d: Dress, density: number) {
    return {
        upperArm: limb(14, 16, density, (ctx) => upperArm(ctx, d)),
        foreArm: limb(16, 18, density, (ctx) => foreArm(ctx, d)),
        thigh: limb(14, 19, density, (ctx) => thigh(ctx, d)),
        shin: limb(18, 20, density, (ctx) => shin(ctx, d)),
        boot: boot(4, 10, density, (ctx) => paintShoe(ctx, d), !!d.gown),
    }
}

function upperArm(ctx: Ctx, { sleeve, gown }: Dress) {
    if (gown) {
        shape(
            ctx,
            tube(ctx, sleeve, 4.6),
            'M-2.6 -2.6 Q0 -4.8 2.6 -2.6 Q5.6 1.4 3 8 L-3 8 Q-5.6 1.4 -2.6 -2.6Z',
        )
        line(ctx, shade(sleeve, -0.28), 'M-1.4 0 Q-2.2 4 -1.1 7 M1.6 0 Q2.4 4 1.3 7')
        return
    }
    shape(ctx, tube(ctx, sleeve, 2.9), 'M-3 -1 Q0 -4.2 3 -1 L2.8 8 L-2.8 8Z')
    line(ctx, shade(sleeve, 0.34), 'M-1.8 0 L-1.6 6.6')
}

function foreArm(ctx: Ctx, { sleeve, cuff, hand, gown }: Dress) {
    if (gown) {
        shape(ctx, tube(ctx, cuff, 2.6), 'M-2.6 -1.6 L2.6 -1.6 L2.3 5.4 L-2.3 5.4Z')
        line(ctx, F.brass, 'M-2.4 -0.6 H2.4', 1.3)
    } else {
        shape(ctx, tube(ctx, sleeve, 2.7), 'M-2.7 -1.6 L2.7 -1.6 L2.5 4.2 L-2.5 4.2Z')
        shape(ctx, cuff, 'M-2.7 3.4 H2.7 V5.8 H-2.7Z', 0.7)
        line(ctx, F.brass, 'M1.2 4.6 h.3', 1.2)
    }
    shape(ctx, hand, 'M-2.3 5.6 Q-2.9 9.8 0.4 10 Q3.4 9.6 2.6 5.6Z')
}

function thigh(ctx: Ctx, { cloth, gown, stripe }: Dress) {
    const half = gown ? 4.6 : 3
    shape(ctx, tube(ctx, cloth, half), `M-3.4 -2 L3.4 -2 L${half} 12.4 L${-half} 12.4Z`)
    if (gown) line(ctx, shade(cloth, -0.32), 'M-2 0 L-2.6 11 M1.4 0 L1.8 11')
    else line(ctx, stripe, 'M-1.4 0 L-1.2 11.6', 0.9)
}

function shin(ctx: Ctx, { cloth, gown, stripe }: Dress) {
    if (!gown) {
        shape(ctx, tube(ctx, cloth, 2.9), 'M-2.8 -2 L2.8 -2 L3 9.4 L-3 9.4Z')
        line(ctx, stripe, 'M-1.2 -1.4 L-1.4 8.6', 0.9)
    }
    if (!gown) return
    shape(ctx, tube(ctx, cloth, 5), 'M-4.6 -2 L4.6 -2 L5.8 7 Q0 9.4 -5.8 7Z')
    line(ctx, shade(cloth, -0.32), 'M-2.4 -1 L-3 6.6 M1.6 -1 L2.2 7')
    line(ctx, F.brass, 'M-5.4 5.8 Q0 8 5.4 5.8', 1.2)
}

function paintShoe(ctx: Ctx, { shoe }: Dress) {
    shape(ctx, shoe, 'M-3 7.8 L2.4 7.8 Q8.2 8.4 8.4 12.3 L-3.2 12.3Z')
    line(ctx, shade(shoe, 0.55), 'M3 9.8 Q5.8 10 6.8 11', 0.8)
}
