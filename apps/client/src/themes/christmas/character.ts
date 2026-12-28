import { hashString } from '../../core/random'
import { createArt, hGradient, hueColor, rgba, shade } from '../canvas'
import { boot, drawLook } from '../looks'
import type { Art, CharacterArt, CharacterSizes } from '../types'
import { CHRISTMAS_LOOKS, SNOWMAN, type LimbColors } from './looks'
import { X } from './palette'

type Ctx = CanvasRenderingContext2D

export const CHRISTMAS_SIZES: CharacterSizes = {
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
    b: '#3c8cff',
    r: '#f23b46',
    white: '#f6f1e2',
    dk: '#a964f2',
    bn: '#ff9a2b',
    nuker: '#22c76c',
}

export function christmasSkinColor(id: string) {
    return COLORS[id] ?? hueColor(hashString(id) % 360)
}

export function deathPowder(look: number) {
    return look === SNOWMAN ? 0xf4faff : undefined
}

export function christmasCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const { colors, ...parts } = (CHRISTMAS_LOOKS[look] ?? CHRISTMAS_LOOKS[0])!
    const out = drawLook(parts, limbs(colors(skin), density), skin, X.ink, density)
    if (darken > 0) for (const art of Object.values(out)) dim(art, darken)
    return out
}

function limbs(c: LimbColors, density: number) {
    return {
        upperArm: limb(10, 14, density, (ctx) => {
            shape(ctx, tube(ctx, c.sleeve), 'M-3 -1 Q0 -4 3 -1 L2.6 8 L-2.6 8Z')
            line(ctx, shade(c.sleeve, 0.5), 'M-1.8 0 L-1.6 6')
        }),
        foreArm: limb(12, 17, density, (ctx) => {
            shape(ctx, tube(ctx, c.sleeve), 'M-2.6 -1.6 L2.6 -1.6 L2.4 4.4 L-2.4 4.4Z')
            shape(ctx, c.hand, 'M-2.4 5 Q-3 9.8 0.4 10 Q3.6 9.6 2.8 5Z')
            shape(ctx, c.cuff, 'M-3.4 3 Q0 2 3.4 3 Q4.2 4.6 3.4 6 Q0 6.8 -3.4 6 Q-4.2 4.6 -3.4 3Z')
        }),
        thigh: limb(12, 17, density, (ctx) => {
            shape(ctx, tube(ctx, c.leg), 'M-3.4 -2 L3.4 -2 L2.6 12 L-2.4 12Z')
            line(ctx, shade(c.leg, 0.35), 'M-1.8 1 L-1.4 9')
        }),
        shin: limb(16, 18, density, (ctx) => {
            shape(ctx, tube(ctx, c.leg), 'M-2.4 -2 L2.4 -2 L2.4 6 L-2.4 6Z')
            shape(ctx, c.boot, 'M-2.8 4 L2.8 4 L2.8 9.6 L-2.8 9.6Z')
            line(ctx, shade(c.boot, 0.4), 'M-1.8 6 L-1.8 7.4')
            shape(ctx, c.bootTrim, 'M-3.4 2.6 L3.4 2.6 L3.6 5.2 L-3.6 5.2Z', 0.7)
        }),
        boot: boot(4, 9, density, (ctx) => {
            shape(ctx, c.boot, 'M-2.8 7.6 L2.8 7.6 Q7.4 8 7.4 11 L7.4 12.2 L-3 12.2Z')
            line(ctx, shade(c.boot, 0.4), 'M-1.8 8.6 L-1.8 10.6')
        }),
    }
}

function limb(w: number, h: number, density: number, draw: (ctx: Ctx) => void): Art {
    const pivot = { x: w / 2 - (w > 14 ? 2 : 0), y: 5 }
    const { canvas, ctx } = createArt(w, h, density)
    ctx.translate(pivot.x, pivot.y)
    draw(ctx)
    return { canvas, pivot, density }
}

function tube(ctx: Ctx, color: string) {
    return hGradient(ctx, -3, 3, [
        [0, shade(color, -0.42)],
        [0.55, color],
        [1, shade(color, 0.1)],
    ])
}

function shape(ctx: Ctx, fill: string | CanvasGradient, path: string, width = 1) {
    const p = new Path2D(path)
    ctx.fillStyle = fill
    ctx.fill(p)
    ctx.strokeStyle = X.ink
    ctx.lineWidth = width
    ctx.stroke(p)
}

function line(ctx: Ctx, color: string, path: string) {
    ctx.strokeStyle = color
    ctx.lineWidth = 0.8
    ctx.stroke(new Path2D(path))
}

function dim({ canvas }: Art, amount: number) {
    const ctx = canvas.getContext('2d') as Ctx
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = rgba(X.ink, amount)
    ctx.fillRect(0, 0, canvas.width, canvas.height)
}
