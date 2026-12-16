import { createArt, radial, rgba, shade, vGradient } from '../canvas'
import type { Art, ProjectileKind } from '../types'
import { wood } from './draw'
import { W } from './palette'

type Ctx = CanvasRenderingContext2D

const PROJECTILES: Record<
    ProjectileKind,
    { w: number; h: number; draw: (ctx: Ctx, d: number) => void }
> = {
    rocket: { w: 18, h: 10, draw: fireball },
    plasma: { w: 8, h: 8, draw: (ctx) => orb(ctx, 4, 2.8, W.arcane, W.arcaneHot) },
    grenade: { w: 9, h: 11, draw: flask },
    bfg: { w: 16, h: 16, draw: curse },
}

const cache = new Map<string, Art>()

export function wizardProjectile(kind: ProjectileKind, density: number): Art {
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

function fireball(ctx: Ctx) {
    for (const [len, half, color] of [
        [17, 4.6, rgba(W.fireDeep, 0.85)],
        [15, 3.6, W.fire],
        [12.6, 2.4, W.fireHot],
    ] as [number, number, string][]) {
        ctx.beginPath()
        ctx.moveTo(17.6 - len, 5)
        ctx.quadraticCurveTo(17.6 - len * 0.45, 5 - half * 1.1, 17.6 - half, 5 - half)
        ctx.arc(17.6 - half, 5, half, -Math.PI / 2, Math.PI / 2)
        ctx.quadraticCurveTo(17.6 - len * 0.45, 5 + half * 1.1, 17.6 - len, 5)
        ctx.closePath()
        ctx.fillStyle = color
        ctx.fill()
    }
    ctx.beginPath()
    ctx.arc(14.4, 5, 1.8, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
}

function orb(ctx: Ctx, c: number, r: number, color: string, hot: string) {
    ctx.beginPath()
    ctx.arc(c, c, r, 0, Math.PI * 2)
    ctx.fillStyle = radial(ctx, c, c, r, [
        [0, '#ffffff'],
        [0.4, hot],
        [1, color],
    ])
    ctx.fill()
}

function flask(ctx: Ctx, d: number) {
    ctx.beginPath()
    ctx.roundRect(3.4, 0.6, 2.2, 2.2, 0.4)
    ctx.fillStyle = wood(ctx, 0.6, 2.2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(3.6, 2.6)
    ctx.lineTo(5.4, 2.6)
    ctx.lineTo(5.4, 4)
    ctx.arc(4.5, 7, 3.6, -Math.PI / 2 + 0.25, Math.PI * 1.5 - 0.25)
    ctx.closePath()
    ctx.save()
    ctx.shadowColor = W.venom
    ctx.shadowBlur = 1.5 * d
    ctx.fillStyle = vGradient(ctx, 3.4, 10.6, [
        [0, W.venomHot],
        [0.4, W.venom],
        [1, shade(W.venom, -0.45)],
    ])
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 0.5
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillRect(2.6, 5.6, 0.8, 2.4)
}

function curse(ctx: Ctx, d: number) {
    const c = 8
    ctx.save()
    ctx.shadowColor = W.curse
    ctx.shadowBlur = 2.5 * d
    ctx.beginPath()
    ctx.arc(c, c, 6, 0, Math.PI * 2)
    ctx.fillStyle = radial(ctx, c, c, 6, [
        [0, '#020805'],
        [0.5, '#0c2a18'],
        [0.85, W.curse],
        [1, W.venomHot],
    ])
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = W.venomHot
    ctx.lineWidth = 0.5
    ctx.beginPath()
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2
        ctx.moveTo(c + Math.cos(a) * 1.4, c + Math.sin(a) * 1.4)
        ctx.quadraticCurveTo(
            c + Math.cos(a + 0.9) * 3.6,
            c + Math.sin(a + 0.9) * 3.6,
            c + Math.cos(a + 1.6) * 5.2,
            c + Math.sin(a + 1.6) * 5.2,
        )
    }
    ctx.stroke()
}
