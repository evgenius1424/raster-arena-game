import { createArt, radial, rgba, shade, vGradient } from '../canvas'
import type { Art, ItemId } from '../types'
import { gem, gold, outlined, wood } from './draw'
import { W } from './palette'

type Ctx = CanvasRenderingContext2D

const ITEMS: Record<ItemId, { w: number; h: number; draw: (ctx: Ctx, d: number) => void }> = {
    health5: { w: 9, h: 14, draw: (ctx, d) => vial(ctx, d, '#ff5a7a') },
    health25: { w: 13, h: 16, draw: (ctx, d) => flask(ctx, d, 13, 16, '#ff4f6a') },
    health50: { w: 15, h: 18, draw: (ctx, d) => flask(ctx, d, 15, 18, '#ff8a3d') },
    health100: { w: 20, h: 20, draw: phoenixHeart },
    armor50: { w: 16, h: 17, draw: (ctx, d) => ward(ctx, d, 16, 17, W.frost, false) },
    armor100: { w: 18, h: 19, draw: (ctx, d) => ward(ctx, d, 18, 19, W.gold, true) },
    boost: { w: 28, h: 30, draw: crystalBall },
}

const cache = new Map<string, Art>()

export function wizardItem(id: ItemId, density: number): Art {
    const key = `${id}:${density}`
    const hit = cache.get(key)
    if (hit) return hit
    const spec = ITEMS[id] ?? ITEMS.health25
    const { canvas, ctx } = createArt(spec.w, spec.h, density)
    spec.draw(ctx, density)
    const art = { canvas, density, pivot: { x: spec.w / 2, y: spec.h / 2 } }
    cache.set(key, art)
    return art
}

function vial(ctx: Ctx, d: number, color: string) {
    outlined(ctx, () => ctx.roundRect(3, 0.6, 3, 2.4, 0.6), wood(ctx, 0.6, 2.4), 0.5)
    liquid(ctx, d, () => ctx.roundRect(1.4, 3, 6.2, 10.2, 2.8), 3, 13.2, color, 0.3)
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.fillRect(2.6, 4.4, 0.8, 5.6)
}

function flask(ctx: Ctx, d: number, w: number, h: number, color: string) {
    const r = w / 2 - 1
    const cy = h - r - 0.8
    const neck = w * 0.24
    outlined(
        ctx,
        () => ctx.roundRect(w / 2 - neck / 2 - 0.5, 0.6, neck + 1, 2.4, 0.6),
        wood(ctx, 0.6, 2.4),
        0.5,
    )
    liquid(
        ctx,
        d,
        () => {
            ctx.moveTo(w / 2 - neck / 2, 3)
            ctx.lineTo(w / 2 + neck / 2, 3)
            ctx.lineTo(w / 2 + neck / 2, cy - r * 0.8)
            ctx.arc(w / 2, cy, r, -Math.PI / 2 + 0.6, Math.PI * 1.5 - 0.6)
            ctx.closePath()
        },
        3,
        h - 0.8,
        color,
        0.42,
    )
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.beginPath()
    ctx.ellipse(w / 2 - r * 0.45, cy - r * 0.3, r * 0.18, r * 0.42, 0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = W.gold
    ctx.lineWidth = 0.7
    ctx.beginPath()
    ctx.moveTo(w / 2 - neck / 2, 4.4)
    ctx.lineTo(w / 2 + neck / 2, 4.4)
    ctx.stroke()
}

function phoenixHeart(ctx: Ctx, d: number) {
    const c = 10
    ctx.save()
    ctx.translate(c, c)
    for (const side of [-1, 1]) {
        outlined(
            ctx,
            () => {
                ctx.moveTo(side * 2, 1)
                ctx.quadraticCurveTo(side * 8, -6, side * 9.6, -1)
                ctx.quadraticCurveTo(side * 7, -1.6, side * 8.4, 2.6)
                ctx.quadraticCurveTo(side * 5.4, 1, side * 5.6, 5)
                ctx.quadraticCurveTo(side * 3.4, 3, side * 2, 1)
                ctx.closePath()
            },
            vGradient(ctx, -6, 5, [
                [0, W.fireHot],
                [0.5, W.fire],
                [1, W.fireDeep],
            ]),
            0.5,
        )
    }
    ctx.shadowColor = W.fire
    ctx.shadowBlur = 3 * d
    ctx.beginPath()
    ctx.moveTo(0, 7)
    ctx.bezierCurveTo(-7, 1, -4.6, -6, 0, -3)
    ctx.bezierCurveTo(4.6, -6, 7, 1, 0, 7)
    ctx.fillStyle = radial(ctx, -1.2, -2, 8, [
        [0, '#ffffff'],
        [0.25, W.fireHot],
        [0.6, '#ff5a3a'],
        [1, '#8a1a2a'],
    ])
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.moveTo(c, c + 7)
    ctx.bezierCurveTo(c - 7, c + 1, c - 4.6, c - 6, c, c - 3)
    ctx.bezierCurveTo(c + 4.6, c - 6, c + 7, c + 1, c, c + 7)
    ctx.stroke()
}

function ward(ctx: Ctx, d: number, w: number, h: number, color: string, heavy: boolean) {
    const path = () => {
        ctx.moveTo(w / 2, 0.8)
        ctx.quadraticCurveTo(w * 0.75, 2.6, w - 1, 2.2)
        ctx.lineTo(w - 1.4, h * 0.5)
        ctx.quadraticCurveTo(w - 2.6, h - 3, w / 2, h - 0.8)
        ctx.quadraticCurveTo(2.6, h - 3, 1.4, h * 0.5)
        ctx.lineTo(1, 2.2)
        ctx.quadraticCurveTo(w * 0.25, 2.6, w / 2, 0.8)
        ctx.closePath()
    }
    outlined(
        ctx,
        path,
        heavy
            ? gold(ctx, 0, h)
            : vGradient(ctx, 0, h, [
                  [0, '#c9d3e6'],
                  [1, '#4a5570'],
              ]),
    )
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(w / 2, 3)
    ctx.quadraticCurveTo(w * 0.72, 4.2, w - 3, 4)
    ctx.lineTo(w - 3.2, h * 0.5)
    ctx.quadraticCurveTo(w - 4.2, h - 4.4, w / 2, h - 2.8)
    ctx.quadraticCurveTo(4.2, h - 4.4, 3.2, h * 0.5)
    ctx.lineTo(3, 4)
    ctx.quadraticCurveTo(w * 0.28, 4.2, w / 2, 3)
    ctx.closePath()
    ctx.fillStyle = vGradient(ctx, 3, h - 3, [
        [0, heavy ? '#7a2340' : '#2a3a7a'],
        [1, heavy ? '#3a0f20' : '#141c40'],
    ])
    ctx.fill()
    ctx.restore()
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = 4 * d
    ctx.strokeStyle = shade(color, 0.4)
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.moveTo(w / 2, 5)
    ctx.lineTo(w / 2, h - 5)
    ctx.moveTo(w / 2 - 3, 7.4)
    ctx.lineTo(w / 2, 9.6)
    ctx.lineTo(w / 2 + 3, 7.4)
    if (heavy) {
        ctx.moveTo(w / 2 - 3, 11.6)
        ctx.lineTo(w / 2, 13.6)
        ctx.lineTo(w / 2 + 3, 11.6)
    }
    ctx.stroke()
    ctx.restore()
}

function crystalBall(ctx: Ctx, d: number) {
    ctx.translate(4, 4)
    outlined(
        ctx,
        () => {
            ctx.moveTo(3, 21)
            ctx.quadraticCurveTo(4.4, 17.4, 5.4, 14)
            ctx.lineTo(14.6, 14)
            ctx.quadraticCurveTo(15.6, 17.4, 17, 21)
            ctx.quadraticCurveTo(10, 18.6, 3, 21)
            ctx.closePath()
        },
        gold(ctx, 14, 7),
        0.7,
    )
    gem(ctx, d, 10, 9, 7.6, W.arcane, W.arcaneHot, 4)
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.fill(new Path2D('M10 4.4L11.2 7.8L14.6 9L11.2 10.2L10 13.6L8.8 10.2L5.4 9L8.8 7.8Z'))
}

function liquid(
    ctx: Ctx,
    d: number,
    path: () => void,
    top: number,
    bottom: number,
    color: string,
    fill: number,
) {
    ctx.beginPath()
    path()
    ctx.fillStyle = rgba(color, 0.2)
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.shadowColor = color
    ctx.shadowBlur = 4 * d
    const level = top + (bottom - top) * fill
    ctx.fillStyle = vGradient(ctx, level, bottom, [
        [0, shade(color, 0.5)],
        [0.5, color],
        [1, shade(color, -0.4)],
    ])
    ctx.fillRect(0, level, 40, bottom - level)
    ctx.fillStyle = rgba('#ffffff', 0.55)
    ctx.fillRect(0, level, 40, 0.5)
    ctx.restore()
    ctx.beginPath()
    path()
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 0.6
    ctx.stroke()
}
