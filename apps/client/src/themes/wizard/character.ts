import { hashString } from '../../core/random'
import { createArt, radial, rgba, shade, vGradient } from '../canvas'
import type { Art, CharacterArt, CharacterSizes } from '../types'
import { drawLook } from '../looks'
import { cloth, outlined } from './draw'
import { WIZARD_LOOKS } from './looks'
import { W } from './palette'

export const WIZARD_SIZES: CharacterSizes = {
    thigh: 11,
    shin: 11,
    torso: 13,
    upperArm: 7.5,
    foreArm: 7,
    neck: 1.2,
    hipY: 2,
    hipSpread: 2.2,
    shoulderSpread: 2.2,
    stride: 8,
    stepLift: 5,
}

const SKINS: Record<string, string> = {
    b: '#3f6fe0',
    r: '#d8403f',
    white: '#d9d4e8',
    dk: '#7a4fd8',
    bn: '#d9862f',
    nuker: '#2fb878',
}

type Ctx = CanvasRenderingContext2D

export function wizardSkinColor(skinId: string): string {
    return SKINS[skinId] ?? `hsl(${hashString(skinId) % 360} 60% 50%)`
}

export function wizardCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const variant = WIZARD_LOOKS[look]
    const robe = toHex(skin)
    const parts = { gear, head, torso, upperArm, foreArm, thigh, shin }
    const standard = {} as Record<keyof typeof parts, Art>
    for (const [name, draw] of Object.entries(parts))
        standard[name as keyof typeof parts] = draw(robe, density)
    const out = variant ? drawLook(variant, standard, robe, W.ink, density) : standard
    if (darken > 0) for (const art of Object.values(out)) dim(art, darken)
    return out
}

function head(robe: string, d: number): Art {
    const { canvas, ctx } = createArt(22, 28, d)
    ctx.translate(10, 25)
    outlined(
        ctx,
        () => {
            ctx.moveTo(-3.8, -1.6)
            ctx.quadraticCurveTo(-4.6, -8.6, 0, -9)
            ctx.quadraticCurveTo(4.6, -8.8, 4.4, -4.6)
            ctx.lineTo(5.2, -3.4)
            ctx.lineTo(4.2, -2.6)
            ctx.quadraticCurveTo(3.6, 0, 0, 0)
            ctx.closePath()
        },
        radial(ctx, 1.6, -5.4, 7, [
            [0, shade(W.skin, 0.2)],
            [0.7, W.skin],
            [1, shade(W.skin, -0.3)],
        ]),
    )
    outlined(
        ctx,
        () => {
            ctx.moveTo(-3.4, -3.6)
            ctx.quadraticCurveTo(-1, -2.4, 1.4, -3.2)
            ctx.quadraticCurveTo(4.6, -3.8, 4.6, -2.4)
            ctx.quadraticCurveTo(4, 2.6, 1.6, 4.4)
            ctx.quadraticCurveTo(-0.4, 2.8, -1.8, 1.2)
            ctx.quadraticCurveTo(-3.6, -0.4, -3.4, -3.6)
            ctx.closePath()
        },
        vGradient(ctx, -4, 4.4, [
            [0, '#ffffff'],
            [0.5, W.beard],
            [1, shade(W.beard, -0.3)],
        ]),
        0.5,
    )
    ctx.fillStyle = W.ink
    ctx.beginPath()
    ctx.ellipse(2.4, -5.4, 0.6, 0.75, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = shade(W.beard, -0.1)
    ctx.fillRect(1.2, -6.9, 2.4, 0.7)

    outlined(
        ctx,
        () => {
            ctx.moveTo(-4.6, -7.4)
            ctx.quadraticCurveTo(-3.6, -13, -2.6, -16.4)
            ctx.quadraticCurveTo(-3.4, -20, -7.6, -22.4)
            ctx.quadraticCurveTo(-1.6, -21.6, 1.2, -17)
            ctx.quadraticCurveTo(3.4, -12.4, 4.8, -7.6)
            ctx.closePath()
        },
        vGradient(ctx, -22, -7, [
            [0, shade(robe, 0.25)],
            [0.6, robe],
            [1, shade(robe, -0.35)],
        ]),
    )
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(-4.6, -7.4)
    ctx.quadraticCurveTo(-3.6, -13, -2.6, -16.4)
    ctx.lineTo(1.2, -17)
    ctx.quadraticCurveTo(3.4, -12.4, 4.8, -7.6)
    ctx.closePath()
    ctx.clip()
    ctx.fillStyle = W.gold
    ctx.fillRect(-6, -10.4, 12, 1.6)
    ctx.fillStyle = W.goldHi
    ctx.beginPath()
    star(ctx, 0.6, -13.4, 1.4)
    ctx.fill()
    ctx.restore()
    outlined(
        ctx,
        () => ctx.ellipse(0.4, -7.6, 7.4, 1.7, -0.04, 0, Math.PI * 2),
        vGradient(ctx, -9.3, -5.9, [
            [0, shade(robe, 0.3)],
            [1, shade(robe, -0.45)],
        ]),
    )
    return { canvas, density: d, pivot: { x: 10, y: 25 } }
}

function torso(robe: string, d: number): Art {
    const { canvas, ctx } = createArt(20, 20, d)
    ctx.translate(10, 18)
    outlined(
        ctx,
        () => {
            ctx.moveTo(-5.2, 1)
            ctx.lineTo(5.4, 1)
            ctx.lineTo(4.4, -6)
            ctx.quadraticCurveTo(5.6, -12.6, 3.4, -14)
            ctx.lineTo(-3.4, -14)
            ctx.quadraticCurveTo(-5.6, -12.6, -4.4, -6)
            ctx.closePath()
        },
        cloth(ctx, -5.5, 5.5, robe),
    )
    ctx.fillStyle = W.gold
    ctx.beginPath()
    ctx.moveTo(1.6, 1)
    ctx.lineTo(2.8, 1)
    ctx.lineTo(1.6, -13.6)
    ctx.lineTo(0.6, -13.6)
    ctx.closePath()
    ctx.fill()
    outlined(
        ctx,
        () => {
            ctx.moveTo(-4.6, -13.4)
            ctx.quadraticCurveTo(0, -11, 4.8, -13.4)
            ctx.lineTo(5, -10.4)
            ctx.quadraticCurveTo(0, -8.4, -4.8, -10.4)
            ctx.closePath()
        },
        vGradient(ctx, -13.4, -9, [
            [0, shade(robe, -0.15)],
            [1, shade(robe, -0.5)],
        ]),
        0.5,
    )
    outlined(
        ctx,
        () => ctx.roundRect(-4.8, -4.6, 10, 1.8, 0.8),
        vGradient(ctx, -4.6, -2.8, [
            [0, shade(W.wood, 0.4)],
            [1, W.woodDark],
        ]),
        0.5,
    )
    ctx.save()
    ctx.shadowColor = W.gold
    ctx.shadowBlur = 2 * d
    ctx.fillStyle = W.gold
    ctx.beginPath()
    ctx.arc(1.8, -3.7, 1.1, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    return { canvas, density: d, pivot: { x: 10, y: 18 } }
}

function upperArm(robe: string, d: number): Art {
    const { canvas, ctx } = createArt(11, 12, d)
    ctx.translate(5.5, 2.2)
    outlined(
        ctx,
        () => {
            ctx.moveTo(-2.6, -1.4)
            ctx.quadraticCurveTo(0, -2.6, 2.6, -1.4)
            ctx.lineTo(2.6, 8.4)
            ctx.lineTo(-2.4, 8.4)
            ctx.closePath()
        },
        cloth(ctx, -2.6, 2.6, robe),
    )
    return { canvas, density: d, pivot: { x: 5.5, y: 2.2 } }
}

function foreArm(robe: string, d: number): Art {
    const { canvas, ctx } = createArt(12, 13, d)
    ctx.translate(6, 1.8)
    outlined(
        ctx,
        () => {
            ctx.arc(0.2, 7.2, 1.8, 0, Math.PI * 2)
        },
        radial(ctx, -0.3, 6.6, 2.6, [
            [0, shade(W.skin, 0.15)],
            [1, shade(W.skin, -0.3)],
        ]),
        0.5,
    )
    outlined(
        ctx,
        () => {
            ctx.moveTo(-2.2, -1)
            ctx.lineTo(2.2, -1)
            ctx.lineTo(3.6, 5.8)
            ctx.quadraticCurveTo(0, 6.8, -3.6, 5.8)
            ctx.closePath()
        },
        cloth(ctx, -3.6, 3.6, robe),
    )
    ctx.fillStyle = W.gold
    ctx.beginPath()
    ctx.moveTo(-3.5, 5.2)
    ctx.quadraticCurveTo(0, 6.2, 3.5, 5.2)
    ctx.lineTo(3.6, 5.9)
    ctx.quadraticCurveTo(0, 6.9, -3.6, 5.9)
    ctx.closePath()
    ctx.fill()
    return { canvas, density: d, pivot: { x: 6, y: 1.8 } }
}

function thigh(robe: string, d: number): Art {
    const { canvas, ctx } = createArt(12, 17, d)
    ctx.translate(6, 2)
    outlined(
        ctx,
        () => {
            ctx.moveTo(-3, -1.6)
            ctx.lineTo(3.2, -1.6)
            ctx.lineTo(4.2, 13)
            ctx.quadraticCurveTo(0, 14, -3.8, 13)
            ctx.closePath()
        },
        cloth(ctx, -4, 4.2, shade(robe, -0.12)),
    )
    ctx.fillStyle = W.gold
    ctx.beginPath()
    ctx.moveTo(-3.75, 12.2)
    ctx.quadraticCurveTo(0, 13.2, 4.15, 12.2)
    ctx.lineTo(4.2, 13)
    ctx.quadraticCurveTo(0, 14, -3.8, 13)
    ctx.closePath()
    ctx.fill()
    return { canvas, density: d, pivot: { x: 6, y: 2 } }
}

function shin(_robe: string, d: number): Art {
    const { canvas, ctx } = createArt(14, 17, d)
    ctx.translate(5, 2)
    outlined(
        ctx,
        () => {
            ctx.moveTo(-1.8, -1)
            ctx.lineTo(2, -1)
            ctx.lineTo(1.8, 8)
            ctx.lineTo(-1.6, 8)
            ctx.closePath()
        },
        cloth(ctx, -2, 2, '#3a3046'),
    )
    outlined(
        ctx,
        () => {
            ctx.moveTo(-2.4, 6.4)
            ctx.lineTo(2.4, 6.4)
            ctx.quadraticCurveTo(5.4, 8.4, 6.8, 9.6)
            ctx.quadraticCurveTo(8.2, 9.4, 8, 8)
            ctx.quadraticCurveTo(8.8, 10.6, 6.2, 12)
            ctx.lineTo(-2.6, 12)
            ctx.closePath()
        },
        vGradient(ctx, 6.4, 12, [
            [0, shade(W.wood, 0.25)],
            [0.6, W.wood],
            [1, W.woodDark],
        ]),
        0.5,
    )
    return { canvas, density: d, pivot: { x: 5, y: 2 } }
}

function star(ctx: Ctx, x: number, y: number, r: number) {
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2
        const rr = i % 2 ? r * 0.45 : r
        const px = x + Math.cos(a) * rr
        const py = y + Math.sin(a) * rr
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
    }
    ctx.closePath()
}

function toHex(color: string) {
    if (color.startsWith('#')) return color
    const probe = document.createElement('canvas').getContext('2d') as Ctx
    probe.fillStyle = color
    return probe.fillStyle.startsWith('#') ? probe.fillStyle : '#6a5acd'
}

function dim(art: Art, amount: number) {
    const ctx = art.canvas.getContext('2d') as Ctx
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = rgba('#05040a', amount)
    ctx.fillRect(0, 0, art.canvas.width, art.canvas.height)
    ctx.restore()
}

function gear(robe: string, d: number): Art {
    const { canvas, ctx } = createArt(15, 15, d)
    ctx.fillStyle = shade(robe, -0.32)
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(7, 1)
    ctx.quadraticCurveTo(6, 9, 1, 12)
    ctx.lineTo(7, 11)
    ctx.lineTo(9, 13)
    ctx.lineTo(14, 11)
    ctx.lineTo(12, 1)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = shade(robe, 0.32)
    ctx.beginPath()
    ctx.moveTo(5, 10)
    ctx.lineTo(8, 9)
    ctx.lineTo(10, 11)
    ctx.stroke()
    return { canvas, density: d, pivot: { x: 8, y: 2 } }
}
