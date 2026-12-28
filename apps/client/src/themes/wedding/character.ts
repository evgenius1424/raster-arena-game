import { hashString } from '../../core/random'
import { hueColor, shade } from '../canvas'
import { boot, dim, drawLook, inkPen, limb, tube } from '../looks'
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
        boot: boot(4, 10, density, (ctx) => paintShoe(ctx, o), !!o.flare && !o.stocking),
    }
}

function upperArm(ctx: Ctx, { sleeve, puff }: Outfit) {
    if (puff) {
        shape(ctx, W.skin, 'M-2 2 H2 V8 H-2Z')
        shape(
            ctx,
            tube(ctx, sleeve, 4),
            'M-2.4 -2.4 Q0 -4.6 2.4 -2.4 Q5.2 1 2.8 5.4 H-2.8 Q-5.2 1 -2.4 -2.4Z',
        )
        line(ctx, shade(sleeve, 0.4), 'M-1.8 -0.8 Q-2.6 1.6 -1.6 3.8')
        return
    }
    shape(ctx, tube(ctx, sleeve, 2.9), 'M-3 -1 Q0 -4.2 3 -1 L2.8 8 L-2.8 8Z')
    line(ctx, shade(sleeve, 0.34), 'M-1.8 0 L-1.6 6.6')
}

function foreArm(ctx: Ctx, { sleeve, cuff, glove }: Outfit) {
    shape(ctx, tube(ctx, sleeve, 2.7), 'M-2.7 -1.6 L2.7 -1.6 L2.5 4.4 L-2.5 4.4Z')
    shape(ctx, cuff, 'M-2.7 3.6 H2.7 V5.8 H-2.7Z', 0.7)
    shape(ctx, glove, 'M-2.3 5.6 Q-2.9 9.8 0.4 10 Q3.4 9.6 2.6 5.6Z')
}

function thigh(ctx: Ctx, { cloth, hem, flare }: Outfit) {
    const half = 3 + flare
    shape(ctx, tube(ctx, cloth, half), `M-3.4 -2 L3.4 -2 L${half} 12.4 L${-half} 12.4Z`)
    if (flare) line(ctx, shade(cloth, -0.24), 'M-2 0 L-2.8 11 M1.4 0 L2 11')
    else line(ctx, hem, 'M-1.4 0 L-1.2 11.6', 0.9)
}

function shin(ctx: Ctx, { cloth, hem, flare, stocking }: Outfit) {
    if (stocking) shape(ctx, stocking, 'M-2.2 -2 H2.2 L2 9.4 H-2Z')
    else if (!flare) {
        shape(ctx, tube(ctx, cloth, 2.9), 'M-2.8 -2 L2.8 -2 L3 9.4 L-3 9.4Z')
        line(ctx, hem, 'M-1.2 -1.4 L-1.4 8.6', 0.9)
    }
    if (!flare || stocking) return
    shape(ctx, tube(ctx, cloth, 4.7), 'M-4.3 -2 L4.3 -2 L5.7 7.4 Q0 9.8 -5.7 7.4Z')
    line(ctx, shade(cloth, -0.24), 'M-2.4 -1 L-3.2 7 M1.6 -1 L2.4 7.4')
    line(ctx, hem, 'M-5.1 6 Q0 8.2 5.1 6', 1.9)
}

function paintShoe(ctx: Ctx, { shoe }: Outfit) {
    shape(ctx, shoe, 'M-3 7.8 L2.4 7.8 Q8.2 8.4 8.4 12.3 L-3.2 12.3Z')
    line(ctx, shade(shoe, 0.5), 'M3 9.8 Q5.8 10 6.8 11', 0.8)
}
