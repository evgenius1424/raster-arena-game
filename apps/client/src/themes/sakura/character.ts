import { hashString } from '../../core/random'
import { createArt, hGradient, hueColor, rgba, shade } from '../canvas'
import { boot, drawLook } from '../looks'
import type { Art, CharacterArt, CharacterSizes } from '../types'
import { NINJA, SAKURA_LOOKS, type Dress } from './looks'
import { S } from './palette'

type Ctx = CanvasRenderingContext2D

export const SAKURA_SIZES: CharacterSizes = {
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

const COLORS: Record<string, string> = {
    b: '#2f78f0',
    r: '#ec3242',
    white: '#f8f4ea',
    dk: '#9a50ea',
    bn: '#f98a1c',
    nuker: '#1db565',
}

export function sakuraSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function deathPowder(look: number) {
    return look === NINJA ? 0xd9d3e8 : undefined
}

export function sakuraCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { dress, ...parts } = (SAKURA_LOOKS[look] ?? SAKURA_LOOKS[0])!
    const out = drawLook(parts, limbs(dress(skin), density), skin, S.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, darken)
    return out
}

function limbs(d: Dress, density: number) {
    return {
        upperArm: limb(14, 16, density, (ctx) => upperArm(ctx, d)),
        foreArm: limb(16, 18, density, (ctx) => foreArm(ctx, d)),
        thigh: limb(14, 19, density, (ctx) => thigh(ctx, d)),
        shin: limb(18, 20, density, (ctx) => shin(ctx, d)),
        boot: boot(5, 9, density, (ctx) => sandal(ctx, d), true),
    }
}

function upperArm(ctx: Ctx, { arm, sleeve, trim }: Dress) {
    if (arm === 'plated') {
        shape(ctx, sleeve, 'M-2.6 -1 Q0 -4 2.6 -1 L2.4 8 L-2.4 8Z')
        shape(ctx, tube(ctx, trim, 5), 'M-4.6 -3.4 Q0 -5 4.6 -3.4 L5.2 5.4 L-5 5.4Z')
        line(ctx, rgba(S.ink, 0.6), 'M-4.7 -0.6 H4.7 M-4.8 2.4 H4.9')
        line(ctx, S.gold, 'M-4.4 -3 Q0 -4.4 4.4 -3 M-4.8 4.8 H5', 0.9)
        return
    }
    const half = arm === 'wide' ? 3.9 : 2.7
    shape(ctx, tube(ctx, sleeve, half), `M-3 -1 Q0 -4.2 3 -1 L${half} 8 L${-half} 8Z`)
    line(ctx, shade(sleeve, 0.42), `M-1.9 0 L${-half + 1.2} 6.6`)
}

function foreArm(ctx: Ctx, { arm, sleeve, trim, hand }: Dress) {
    if (arm === 'wide') {
        shape(ctx, hand, 'M-2 4.4 Q-2.8 9.8 0.4 10 Q3.4 9.6 2.4 4.4Z')
        shape(ctx, tube(ctx, sleeve, 4), 'M-3.8 -2 L3.6 -2 L4 5.4 Q-1 7.6 -6.4 6.2Z')
        line(ctx, trim, 'M3.8 4.6 Q-1 6.6 -5.8 5.2', 1.4)
        return
    }
    shape(ctx, tube(ctx, sleeve, 2.7), 'M-2.6 -1.6 L2.6 -1.6 L2.4 5.4 L-2.4 5.4Z')
    shape(ctx, hand, 'M-2.3 5 Q-2.9 9.8 0.4 10 Q3.4 9.6 2.6 5Z')
    if (arm === 'plated') {
        shape(ctx, S.cloth, 'M-3.2 -0.4 L3 -0.4 L2.9 5.6 L-3 5.6Z')
        line(ctx, S.gold, 'M-1.2 0.6 V4.8 M1.2 0.6 V4.8', 0.8)
    } else line(ctx, trim, 'M-2.3 1 L2.3 2 M-2.3 3 L2.3 4', 1)
}

function thigh(ctx: Ctx, { leg, cloth }: Dress) {
    const half = leg === 'hakama' ? 4.3 : 3
    shape(ctx, tube(ctx, cloth, half), `M-3.6 -2 L3.6 -2 L${half} 12.4 L${-half} 12.4Z`)
    if (leg === 'hakama') line(ctx, shade(cloth, -0.4), 'M-1.4 0 L-1.8 11.6 M1.4 0 L1.8 11.6')
    else line(ctx, shade(cloth, 0.3), 'M-1.7 1 L-1.4 9')
}

function shin(ctx: Ctx, { leg, cloth, trim }: Dress) {
    if (leg === 'hakama') {
        shape(ctx, tube(ctx, cloth, 4.6), 'M-4.3 -2 L4.3 -2 L5 6.6 L1.6 7.4 L-1.8 6.8 L-5.4 7.6Z')
        line(ctx, shade(cloth, -0.4), 'M-1.5 -1 L-1.8 6 M1.4 -1 L1.7 6.6')
        return
    }
    shape(ctx, tube(ctx, cloth, 2.6), 'M-2.6 -2 L2.6 -2 L2.4 8 L-2.4 8Z')
    if (leg === 'plated') {
        shape(ctx, S.cloth, 'M-1 -2.8 L3.6 -2.4 L3.4 7.4 L-1 7.8Z')
        line(ctx, S.gold, 'M0.4 -1.4 V6.6 M2.2 -1.4 V6.4', 0.8)
    } else line(ctx, trim, 'M-2.4 1 L2.4 2.2 M-2.4 3.4 L2.4 4.6 M-2.4 5.8 L2.4 7', 0.9)
}

function sandal(ctx: Ctx, { trim }: Dress) {
    shape(ctx, S.paper, 'M-2.2 6.6 L2.4 6.6 L2.8 8.2 Q7 8.4 7 11 L-2.6 11Z')
    shape(ctx, S.straw, 'M-3.2 10.6 L7.6 10.6 L7.4 12.4 L-3.2 12.4Z', 0.7)
    line(ctx, trim, 'M2.2 8 L4.4 10.6 M-1.6 9.4 L2.6 8.4', 0.9)
}

function limb(w: number, h: number, density: number, draw: (ctx: Ctx) => void): Art {
    const pivot = { x: w / 2 - (w > 16 ? 1.4 : 0), y: 6 }
    const { canvas, ctx } = createArt(w, h, density)
    ctx.translate(pivot.x, pivot.y)
    draw(ctx)
    return { canvas, pivot, density }
}

function tube(ctx: Ctx, color: string, half: number) {
    return hGradient(ctx, -half, half, [
        [0, shade(color, -0.42)],
        [0.55, color],
        [1, shade(color, 0.12)],
    ])
}

function shape(ctx: Ctx, fill: string | CanvasGradient, path: string, width = 1) {
    const p = new Path2D(path)
    ctx.fillStyle = fill
    ctx.fill(p)
    ctx.strokeStyle = S.ink
    ctx.lineWidth = width
    ctx.stroke(p)
}

function line(ctx: Ctx, color: string, path: string, width = 0.8) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}

function dim({ canvas }: Art, amount: number) {
    const ctx = canvas.getContext('2d') as Ctx
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = rgba(S.ink, amount)
    ctx.fillRect(0, 0, canvas.width, canvas.height)
}
