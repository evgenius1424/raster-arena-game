import { hashString } from '../../core/random'
import { createArt, hGradient, rgba, shade, vGradient } from '../canvas'
import type { Art, CharacterArt, CharacterSizes } from '../types'
import { drawLook } from '../looks'
import { FOUNDRY_LOOKS } from './looks'
import { C } from './palette'

export const FOUNDRY_SIZES: CharacterSizes = {
    thigh: 11,
    shin: 11,
    torso: 13.5,
    upperArm: 7.5,
    foreArm: 7,
    neck: 1.5,
    hipY: 2,
    hipSpread: 1.6,
    shoulderSpread: 2.2,
    stride: 9,
    stepLift: 6.5,
    ankleHeight: 1.8,
}

const SKINS: Record<string, string> = {
    b: '#3d8bff',
    r: '#ff4d5e',
    white: '#e8eef8',
    dk: '#9a7cff',
    bn: '#ffa53d',
    nuker: '#4dffa0',
}

const SUIT = '#3a4458'
const PLATE = '#798aa6'
const BOOT = '#161a23'
const LINE = 0.7

type Ctx = CanvasRenderingContext2D

export function foundrySkinColor(skinId: string): string {
    return SKINS[skinId] ?? `hsl(${hashString(skinId) % 360} 80% 62%)`
}

export function foundryCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const variant = FOUNDRY_LOOKS[look]
    const parts = { gear, head, torso, upperArm, foreArm, thigh, shin, boot }
    const color = skin.startsWith('#') ? skin : '#8899aa'
    const standard = {} as Record<keyof typeof parts, Art>
    for (const [name, draw] of Object.entries(parts))
        standard[name as keyof typeof parts] = draw(color, density)
    const out = variant ? drawLook(variant, standard, color, C.ink, density) : standard
    if (darken > 0) for (const art of Object.values(out)) dim(art, darken)
    return out
}

function head(skin: string, d: number): Art {
    const { canvas, ctx } = createArt(14, 14, d)
    ctx.translate(7, 12.5)
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.moveTo(-4.6, 0)
            ctx.lineTo(-4.8, -6)
            ctx.quadraticCurveTo(-4.6, -10.2, 0, -10.4)
            ctx.quadraticCurveTo(4.8, -10.2, 5.2, -5.6)
            ctx.lineTo(5.4, -2.2)
            ctx.lineTo(3.6, 0)
            ctx.closePath()
        },
        metal(ctx, -5, 5.5),
    )
    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.moveTo(-3.6, -9.4)
    ctx.quadraticCurveTo(0, -10.9, 2.4, -9.8)
    ctx.lineTo(1.8, -8.4)
    ctx.quadraticCurveTo(-1, -9.2, -3.4, -8.2)
    ctx.closePath()
    ctx.fill()
    ctx.save()
    ctx.shadowColor = C.cyan
    ctx.shadowBlur = 4 * d
    ctx.fillStyle = hGradient(ctx, 0, 5.4, [
        [0, '#1aa7c4'],
        [0.6, C.cyan],
        [1, C.cyanHot],
    ])
    ctx.beginPath()
    ctx.roundRect(0.6, -7, 4.8, 3, [0.6, 1.4, 1.4, 0.6])
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fillRect(2.4, -6.6, 2, 0.5)
    ctx.fillStyle = shade(PLATE, -0.45)
    ctx.fillRect(-4.4, -2.2, 8, 1.6)
    return { canvas, density: d, pivot: { x: 7, y: 12.5 } }
}

function torso(skin: string, d: number): Art {
    const { canvas, ctx } = createArt(18, 19, d)
    ctx.translate(9, 17)
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.moveTo(-4, 0.5)
            ctx.lineTo(4, 0.5)
            ctx.lineTo(4.4, -5)
            ctx.lineTo(5.8, -12)
            ctx.quadraticCurveTo(5.4, -14.6, 2, -14.8)
            ctx.lineTo(-3, -14.8)
            ctx.quadraticCurveTo(-5.8, -14.4, -5.6, -11.5)
            ctx.lineTo(-4.4, -5)
            ctx.closePath()
        },
        hGradient(ctx, -6, 6, [
            [0, shade(SUIT, 0.25)],
            [1, shade(SUIT, -0.35)],
        ]),
    )
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.moveTo(-4.4, -13.6)
            ctx.lineTo(4.6, -13.6)
            ctx.quadraticCurveTo(5.6, -9, 4.2, -6.2)
            ctx.lineTo(-3.6, -6.2)
            ctx.quadraticCurveTo(-5.2, -9.4, -4.4, -13.6)
            ctx.closePath()
        },
        metal(ctx, -14, -6),
    )
    ctx.save()
    ctx.beginPath()
    ctx.rect(-5, -14, 10.5, 8)
    ctx.clip()
    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.moveTo(-2.2, -6.2)
    ctx.lineTo(4.8, -12.4)
    ctx.lineTo(5.4, -10.6)
    ctx.lineTo(0.2, -6.2)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.roundRect(-4.6, -3.2, 9.2, 2.4, 0.6)
        },
        vGradient(ctx, -3.2, -0.8, [
            [0, '#3a3f4c'],
            [1, '#14171e'],
        ]),
    )
    ctx.save()
    ctx.shadowColor = C.amber
    ctx.shadowBlur = 3 * d
    ctx.fillStyle = C.amber
    ctx.fillRect(0.4, -2.6, 1.6, 1.2)
    ctx.restore()
    return { canvas, density: d, pivot: { x: 9, y: 17 } }
}

function upperArm(skin: string, d: number): Art {
    const { canvas, ctx } = createArt(10, 12, d)
    ctx.translate(5, 2.2)
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.roundRect(-1.9, -0.5, 3.8, 8.4, 1.6)
        },
        hGradient(ctx, -2, 2, [
            [0, shade(SUIT, 0.2)],
            [1, shade(SUIT, -0.3)],
        ]),
    )
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.moveTo(-3.2, 2.6)
            ctx.quadraticCurveTo(-3.4, -1.8, 0, -1.9)
            ctx.quadraticCurveTo(3.4, -1.8, 3.2, 2.6)
            ctx.quadraticCurveTo(0, 3.6, -3.2, 2.6)
            ctx.closePath()
        },
        vGradient(ctx, -2, 3, [
            [0, shade(skin, 0.35)],
            [0.5, skin],
            [1, shade(skin, -0.45)],
        ]),
    )
    return { canvas, density: d, pivot: { x: 5, y: 2.2 } }
}

function foreArm(_skin: string, d: number): Art {
    const { canvas, ctx } = createArt(8, 12, d)
    ctx.translate(4, 1.8)
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.roundRect(-1.7, -1, 3.4, 6.6, 1.4)
        },
        metal(ctx, -1, 6),
    )
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.roundRect(-2, 5, 4, 3.6, 1.4)
        },
        vGradient(ctx, 5, 8.6, [
            [0, '#2c3240'],
            [1, '#11141b'],
        ]),
    )
    return { canvas, density: d, pivot: { x: 4, y: 1.8 } }
}

function thigh(_skin: string, d: number): Art {
    const { canvas, ctx } = createArt(10, 15, d)
    ctx.translate(5, 2)
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.moveTo(-3, -1.4)
            ctx.lineTo(3.2, -1.4)
            ctx.lineTo(2.6, 11.4)
            ctx.lineTo(-2.4, 11.4)
            ctx.closePath()
        },
        hGradient(ctx, -3, 3, [
            [0, shade(SUIT, 0.22)],
            [1, shade(SUIT, -0.35)],
        ]),
    )
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.roundRect(0.2, 0.4, 2.8, 8.4, 1.2)
        },
        metal(ctx, 0, 9),
    )
    return { canvas, density: d, pivot: { x: 5, y: 2 } }
}

function shin(_skin: string, d: number): Art {
    const { canvas, ctx } = createArt(10, 13, d)
    ctx.translate(5, 2)
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.moveTo(-2.4, -1)
            ctx.lineTo(2.6, -1)
            ctx.lineTo(2.2, 9)
            ctx.lineTo(-2, 9)
            ctx.closePath()
        },
        hGradient(ctx, -2.5, 2.5, [
            [0, shade(SUIT, 0.22)],
            [1, shade(SUIT, -0.35)],
        ]),
    )
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.roundRect(-2.6, -2, 5.6, 3.6, 1.6)
        },
        metal(ctx, -2, 1.6),
    )
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.roundRect(0.4, 1.4, 2.4, 6, 1)
        },
        metal(ctx, 1, 7),
    )
    return { canvas, density: d, pivot: { x: 5, y: 2 } }
}

function boot(_skin: string, d: number): Art {
    const { canvas, ctx } = createArt(12, 7, d)
    ctx.translate(4, 3)
    outlined(
        ctx,
        () => {
            ctx.beginPath()
            ctx.moveTo(-2.6, -1.8)
            ctx.lineTo(2.4, -1.8)
            ctx.quadraticCurveTo(6.2, -0.8, 6.6, 2)
            ctx.lineTo(6.4, 3)
            ctx.lineTo(-2.8, 3)
            ctx.closePath()
        },
        vGradient(ctx, -1.8, 3, [
            [0, '#353b49'],
            [0.5, BOOT],
            [1, '#07080c'],
        ]),
    )
    return { canvas, density: d, pivot: { x: 4, y: 3 } }
}

function metal(ctx: Ctx, y0: number, y1: number) {
    return vGradient(ctx, y0, y1, [
        [0, shade(PLATE, 0.45)],
        [0.25, PLATE],
        [1, shade(PLATE, -0.45)],
    ])
}

function outlined(ctx: Ctx, path: () => void, fill: string | CanvasGradient) {
    path()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
}

function dim(art: Art, amount: number) {
    const ctx = art.canvas.getContext('2d') as Ctx
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = rgba('#05060a', amount)
    ctx.fillRect(0, 0, art.canvas.width, art.canvas.height)
    ctx.restore()
}

function gear(_skin: string, d: number): Art {
    const { canvas, ctx } = createArt(8, 19, d)
    ctx.fillStyle = C.ink
    ctx.fillRect(2, 1, 1, 14)
    ctx.fillStyle = PLATE
    ctx.fillRect(1, 1, 2, 2)
    ctx.fillStyle = C.ink
    ctx.fillRect(1, 10, 7, 8)
    ctx.fillStyle = SUIT
    ctx.fillRect(2, 11, 5, 6)
    ctx.fillStyle = PLATE
    ctx.fillRect(2, 11, 5, 2)
    ctx.fillRect(4, 14, 1, 1)
    return { canvas, density: d, pivot: { x: 6, y: 12 } }
}
