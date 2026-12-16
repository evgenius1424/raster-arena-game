import { createArt, radial, shade, vGradient } from '../canvas'
import type { Art, ProjectileKind } from '../types'
import { C } from './palette'

const LINE = 0.5

type Ctx = CanvasRenderingContext2D

const PROJECTILES: Record<
    ProjectileKind,
    { w: number; h: number; draw: (ctx: Ctx, d: number) => void }
> = {
    rocket: { w: 16, h: 7, draw: missile },
    plasma: { w: 7, h: 7, draw: (ctx, d) => orb(ctx, d, 3.5, 2.4, '#45f3ff', '#e2feff') },
    grenade: { w: 8, h: 8, draw: canister },
    bfg: { w: 14, h: 14, draw: (ctx, d) => orb(ctx, d, 7, 5, '#7dff6a', '#eaffdf') },
}

const cache = new Map<string, Art>()

export function foundryProjectile(kind: ProjectileKind, density: number): Art {
    const key = `${kind}:${density}`
    const hit = cache.get(key)
    if (hit) return hit
    const spec = PROJECTILES[kind] ?? PROJECTILES.rocket
    const { canvas, ctx } = createArt(spec.w, spec.h, density)
    spec.draw(ctx, density)
    const art = { canvas, density, pivot: { x: spec.w / 2, y: spec.h / 2 } }
    cache.set(key, art)
    return art
}

function missile(ctx: Ctx, d: number) {
    const body = vGradient(ctx, 1.8, 5.2, [
        [0, '#d9e1ec'],
        [0.35, '#8e9bb0'],
        [1, '#3a4356'],
    ])
    fin(ctx, 1, 0.4, 4.6, 2)
    fin(ctx, 1, 6.6, 4.6, 5)
    ctx.beginPath()
    ctx.moveTo(2, 1.9)
    ctx.lineTo(11, 1.9)
    ctx.quadraticCurveTo(15.6, 2.4, 15.8, 3.5)
    ctx.quadraticCurveTo(15.6, 4.6, 11, 5.1)
    ctx.lineTo(2, 5.1)
    ctx.closePath()
    ctx.fillStyle = body
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
    ctx.fillStyle = '#ff7a2e'
    ctx.fillRect(9.6, 2, 1.4, 3)
    ctx.fillStyle = shade('#3a4356', -0.4)
    ctx.fillRect(0.6, 2.4, 1.6, 2.2)
    ctx.save()
    ctx.shadowColor = '#ff7a2e'
    ctx.shadowBlur = 2 * d
    ctx.fillStyle = '#ffd9b8'
    ctx.fillRect(12.4, 3, 1.2, 0.8)
    ctx.restore()
}

function fin(ctx: Ctx, x: number, tipY: number, w: number, baseY: number) {
    ctx.beginPath()
    ctx.moveTo(x, tipY)
    ctx.lineTo(x + w * 0.5, tipY)
    ctx.lineTo(x + w, baseY)
    ctx.lineTo(x + 0.6, baseY)
    ctx.closePath()
    ctx.fillStyle = '#4a5871'
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
}

function canister(ctx: Ctx, d: number) {
    ctx.beginPath()
    ctx.arc(4, 4, 3.4, 0, Math.PI * 2)
    ctx.fillStyle = radial(ctx, 2.8, 2.6, 4.6, [
        [0, '#aab6c9'],
        [0.5, '#4a5871'],
        [1, '#1b202b'],
    ])
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
    ctx.save()
    ctx.shadowColor = '#7dff6a'
    ctx.shadowBlur = 2.5 * d
    ctx.strokeStyle = '#7dff6a'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.arc(4, 4, 2, -0.4, Math.PI * 0.9)
    ctx.stroke()
    ctx.restore()
}

function orb(ctx: Ctx, d: number, c: number, r: number, color: string, hot: string) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(c, c, r, 0, Math.PI * 2)
    ctx.fillStyle = radial(ctx, c, c, r, [
        [0, '#ffffff'],
        [0.4, hot],
        [1, color],
    ])
    ctx.fill()
    ctx.restore()
}
