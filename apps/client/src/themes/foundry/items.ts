import { createArt, radial, rgba, shade, vGradient } from '../canvas'
import type { Art, ItemId } from '../types'
import { C } from './palette'

const LINE = 0.6

type Ctx = CanvasRenderingContext2D

const ITEMS: Record<ItemId, { w: number; h: number; draw: (ctx: Ctx, d: number) => void }> = {
    health5: { w: 9, h: 13, draw: (ctx, d) => vial(ctx, d, '#7dff6a') },
    health25: { w: 13, h: 15, draw: (ctx, d) => canister(ctx, d, 13, 15, '#ffd34d') },
    health50: { w: 15, h: 17, draw: (ctx, d) => canister(ctx, d, 15, 17, '#ff8a3d') },
    health100: { w: 20, h: 20, draw: megaCore },
    armor50: { w: 16, h: 16, draw: (ctx, d) => plate(ctx, d, '#ffd34d', false) },
    armor100: { w: 18, h: 18, draw: (ctx, d) => plate(ctx, d, '#ff4d5e', true) },
    boost: { w: 20, h: 20, draw: overdrive },
}

const cache = new Map<string, Art>()

export function foundryItem(id: ItemId, density: number): Art {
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
    outline(ctx, () => ctx.roundRect(3, 0.6, 3, 2.4, 0.6), metalFill(ctx, 0.6, 2.4))
    glass(ctx, d, 1, 2.8, 7, 9.6, 2.6, color)
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.fillRect(2.2, 4, 0.9, 6)
}

function canister(ctx: Ctx, d: number, w: number, h: number, color: string) {
    const capH = h * 0.18
    outline(ctx, () => ctx.roundRect(1, 0.6, w - 2, capH, 1.2), metalFill(ctx, 0.6, capH))
    outline(
        ctx,
        () => ctx.roundRect(1, h - capH - 0.6, w - 2, capH, 1.2),
        metalFill(ctx, h - capH - 0.6, capH),
    )
    glass(ctx, d, 1.8, capH, w - 3.6, h - capH * 2 - 0.6, 1.2, color)
    cross(ctx, w / 2, h / 2, Math.min(w, h) * 0.34, C.ink, '#ffffff')
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.fillRect(3, capH + 1, 1, h - capH * 2 - 2.6)
}

function megaCore(ctx: Ctx, d: number) {
    const c = 10
    ctx.save()
    ctx.beginPath()
    ctx.arc(c, c, 7, 0, Math.PI * 2)
    ctx.fillStyle = radial(ctx, c - 2, c - 2.5, 9, [
        [0, '#ffffff'],
        [0.25, '#bff4ff'],
        [0.6, '#45c8ff'],
        [1, '#123c7a'],
    ])
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
    for (const a of [0, Math.PI / 2]) {
        ctx.save()
        ctx.translate(c, c)
        ctx.rotate(a + Math.PI / 4)
        ctx.beginPath()
        ctx.ellipse(0, 0, 9, 2.6, 0, 0, Math.PI * 2)
        ctx.strokeStyle = shade(C.edgeMid, 0.2)
        ctx.lineWidth = 1.4
        ctx.stroke()
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 0.4
        ctx.stroke()
        ctx.restore()
    }
    cross(ctx, c, c, 5, 'rgba(7,9,14,0.5)', '#ffffff')
}

function plate(ctx: Ctx, d: number, color: string, heavy: boolean) {
    const w = heavy ? 18 : 16
    const h = heavy ? 18 : 16
    const path = () => {
        ctx.moveTo(w / 2, 0.8)
        ctx.lineTo(w - 1, 2.6)
        ctx.lineTo(w - 1.6, h * 0.55)
        ctx.quadraticCurveTo(w - 3, h - 2.6, w / 2, h - 0.8)
        ctx.quadraticCurveTo(3, h - 2.6, 1.6, h * 0.55)
        ctx.lineTo(1, 2.6)
        ctx.closePath()
    }
    outline(
        ctx,
        path,
        vGradient(ctx, 0, h, [
            [0, shade(color, 0.5)],
            [0.35, color],
            [1, shade(color, -0.6)],
        ]),
    )
    ctx.save()
    ctx.beginPath()
    path()
    ctx.clip()
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(C.metalTop, 0.3)],
        [1, C.metalBottom],
    ])
    ctx.beginPath()
    ctx.roundRect(w / 2 - 2.4, 2, 4.8, h - 4, 1.2)
    ctx.fill()
    if (heavy) {
        ctx.fillRect(2, h * 0.36, w - 4, 1.4)
        ctx.fillRect(3, h * 0.58, w - 6, 1.4)
    }
    ctx.restore()
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = 3 * d
    ctx.fillStyle = shade(color, 0.7)
    ctx.beginPath()
    ctx.roundRect(w / 2 - 1, 3.4, 2, heavy ? 6 : 4.4, 1)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.beginPath()
    ctx.moveTo(2.2, 3.2)
    ctx.lineTo(w / 2 - 3, 1.8)
    ctx.lineTo(w / 2 - 3, 3)
    ctx.lineTo(2.6, 5)
    ctx.closePath()
    ctx.fill()
}

function overdrive(ctx: Ctx, d: number) {
    const c = 10
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        ctx.save()
        ctx.translate(c, c)
        ctx.rotate(a)
        outline(ctx, () => ctx.roundRect(5.4, -1.6, 4, 3.2, 0.8), metalFill(ctx, -1.6, 3.2))
        ctx.restore()
    }
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(c, c - 6.4)
    ctx.lineTo(c + 5.4, c)
    ctx.lineTo(c, c + 6.4)
    ctx.lineTo(c - 5.4, c)
    ctx.closePath()
    ctx.fillStyle = radial(ctx, c, c - 1, 7, [
        [0, '#ffffff'],
        [0.3, '#f3e6ff'],
        [0.7, '#b36bff'],
        [1, '#4b1d8f'],
    ])
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.beginPath()
    ctx.moveTo(c - 0.6, c - 4.6)
    ctx.lineTo(c - 3.4, c - 0.6)
    ctx.lineTo(c - 2.2, c - 0.6)
    ctx.closePath()
    ctx.fill()
}

function glass(
    ctx: Ctx,
    d: number,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = rgba(color, 0.18)
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.shadowColor = color
    ctx.shadowBlur = 4 * d
    ctx.fillStyle = vGradient(ctx, y, y + h, [
        [0, shade(color, 0.6)],
        [0.5, color],
        [1, shade(color, -0.35)],
    ])
    ctx.fillRect(x, y + h * 0.22, w, h)
    ctx.fillStyle = rgba('#ffffff', 0.6)
    ctx.fillRect(x, y + h * 0.22, w, 0.6)
    ctx.restore()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.stroke()
}

function cross(ctx: Ctx, x: number, y: number, size: number, edge: string, fill: string) {
    const t = size * 0.34
    ctx.beginPath()
    ctx.rect(x - t / 2, y - size / 2, t, size)
    ctx.rect(x - size / 2, y - t / 2, size, t)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = edge
    ctx.lineWidth = 0.5
    ctx.stroke()
    ctx.fillRect(x - t / 2 + 0.25, y - t / 2 + 0.25, t - 0.5, t - 0.5)
}

function metalFill(ctx: Ctx, y: number, h: number) {
    return vGradient(ctx, y, y + h, [
        [0, shade(C.metalTop, 0.45)],
        [0.4, C.metalMid],
        [1, C.metalBottom],
    ])
}

function outline(ctx: Ctx, path: () => void, fill: string | CanvasGradient) {
    ctx.beginPath()
    path()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
}
