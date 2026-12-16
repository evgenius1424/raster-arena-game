import { createArt, radial, rgba, shade, vGradient } from '../canvas'
import type { Point, WeaponArt } from '../types'
import { crystal, flame, gem, gold, outlined, wood } from './draw'
import { W } from './palette'

type Ctx = CanvasRenderingContext2D
type Sockets = { rear: Point; front: Point | null; muzzle: Point }

const WEAPONS: Record<number, { w: number; h: number; draw: (ctx: Ctx, d: number) => Sockets }> = {
    0: { w: 20, h: 10, draw: cudgel },
    1: { w: 24, h: 10, draw: wand },
    2: { w: 34, h: 14, draw: shardStaff },
    3: { w: 30, h: 16, draw: flaskStaff },
    4: { w: 38, h: 18, draw: fireStaff },
    5: { w: 40, h: 16, draw: stormStaff },
    6: { w: 32, h: 18, draw: orbStaff },
    7: { w: 34, h: 18, draw: sunStaff },
    8: { w: 40, h: 20, draw: curseStaff },
}

const cache = new Map<string, WeaponArt>()

export function wizardWeapon(id: number, density: number): WeaponArt {
    const key = `${id}:${density}`
    const hit = cache.get(key)
    if (hit) return hit
    const spec = WEAPONS[id] ?? (WEAPONS[1] as (typeof WEAPONS)[number])
    const { canvas, ctx } = createArt(spec.w, spec.h, density)
    const s = spec.draw(ctx, density)
    const art = {
        canvas,
        density,
        pivot: s.rear,
        rearGrip: s.rear,
        frontGrip: s.front,
        muzzle: s.muzzle,
    }
    cache.set(key, art)
    return art
}

function cudgel(ctx: Ctx, d: number): Sockets {
    shaft(ctx, 1, 5, 13, 1.5)
    outlined(
        ctx,
        () => {
            ctx.moveTo(12, 3)
            ctx.quadraticCurveTo(19.4, 1.4, 19, 5)
            ctx.quadraticCurveTo(19.4, 8.6, 12, 7)
            ctx.closePath()
        },
        wood(ctx, 1.6, 7, W.woodHi),
    )
    band(ctx, 11.4, 5, 3.2)
    gem(ctx, d, 16.4, 5, 1.2, W.arcane, W.arcaneHot, 3)
    return { rear: { x: 4, y: 5 }, front: null, muzzle: { x: 19, y: 5 } }
}

function wand(ctx: Ctx, d: number): Sockets {
    outlined(
        ctx,
        () => {
            ctx.moveTo(1, 4)
            ctx.lineTo(20, 4.6)
            ctx.lineTo(20, 5.4)
            ctx.lineTo(1, 6.2)
            ctx.closePath()
        },
        wood(ctx, 4, 2.2, W.woodDark),
        0.5,
    )
    outlined(ctx, () => ctx.roundRect(0.6, 3.4, 6, 3.4, 1.4), wood(ctx, 3.4, 3.4, W.wood), 0.5)
    band(ctx, 6.4, 5.1, 2.8)
    sparkle(ctx, d, 21.2, 5, 2.4, W.gold, W.goldHi)
    return { rear: { x: 3.6, y: 5.1 }, front: null, muzzle: { x: 21.6, y: 5 } }
}

function shardStaff(ctx: Ctx, d: number): Sockets {
    shaft(ctx, 1, 7, 26, 1.4)
    band(ctx, 9.8, 7, 3.2)
    band(ctx, 24.4, 7, 4)
    crystal(ctx, d, 26, 7, 7.4, 2.6, W.frost, W.frostHot)
    crystal(ctx, d, 25, 5.4, 5.6, 1.4, W.frost, W.frostHot)
    crystal(ctx, d, 25, 8.8, 5.6, 1.4, W.frost, W.frostHot)
    return { rear: { x: 5, y: 7 }, front: { x: 17, y: 7 }, muzzle: { x: 33, y: 7 } }
}

function flaskStaff(ctx: Ctx, d: number): Sockets {
    shaft(ctx, 1, 8, 20, 1.4)
    band(ctx, 19.4, 8, 3.4)
    ctx.strokeStyle = W.goldDark
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(21, 6.4)
    ctx.quadraticCurveTo(25, 1.4, 28.6, 4.4)
    ctx.moveTo(21, 9.6)
    ctx.quadraticCurveTo(25, 14.6, 28.6, 11.6)
    ctx.stroke()
    potion(ctx, d, 25, 8, 4.2, W.venom, W.venomHot)
    ctx.strokeStyle = W.gold
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.moveTo(21.4, 6.6)
    ctx.quadraticCurveTo(25, 2.2, 28.2, 4.8)
    ctx.moveTo(21.4, 9.4)
    ctx.quadraticCurveTo(25, 13.8, 28.2, 11.2)
    ctx.stroke()
    return { rear: { x: 5, y: 8 }, front: { x: 15, y: 8 }, muzzle: { x: 29, y: 8 } }
}

function fireStaff(ctx: Ctx, d: number): Sockets {
    shaft(ctx, 1, 9, 27, 1.6)
    band(ctx, 10, 9, 3.4)
    outlined(
        ctx,
        () => {
            ctx.moveTo(26, 9)
            ctx.quadraticCurveTo(28, 3, 33.6, 2.8)
            ctx.quadraticCurveTo(29.6, 5, 30, 9)
            ctx.quadraticCurveTo(29.6, 13, 33.6, 15.2)
            ctx.quadraticCurveTo(28, 15, 26, 9)
            ctx.closePath()
        },
        gold(ctx, 2.8, 12.4),
        0.5,
    )
    ctx.save()
    ctx.translate(32.4, 9)
    ctx.rotate(Math.PI / 2)
    flame(ctx, d, 0, 0, 6.4)
    ctx.restore()
    gem(ctx, d, 31.4, 9, 2.4, W.fire, W.fireHot, 6)
    return { rear: { x: 5, y: 9 }, front: { x: 18, y: 9 }, muzzle: { x: 36.4, y: 9 } }
}

function stormStaff(ctx: Ctx, d: number): Sockets {
    shaft(ctx, 1, 8, 28, 1.4, '#4b3a5c')
    band(ctx, 10, 8, 3.2)
    band(ctx, 27.4, 8, 4.4)
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 1.6
    tines(ctx)
    ctx.strokeStyle = '#c9d3e6'
    ctx.lineWidth = 0.8
    tines(ctx)
    gem(ctx, d, 31, 8, 1.9, W.frost, W.frostHot, 6)
    ctx.save()
    ctx.shadowColor = W.frost
    ctx.shadowBlur = 4 * d
    ctx.strokeStyle = W.frostHot
    ctx.lineWidth = 0.5
    ctx.beginPath()
    ctx.moveTo(33, 8)
    ctx.lineTo(35, 6.6)
    ctx.lineTo(36, 8.6)
    ctx.lineTo(38.6, 7.4)
    ctx.stroke()
    ctx.restore()
    return { rear: { x: 5, y: 8 }, front: { x: 18, y: 8 }, muzzle: { x: 38.6, y: 8 } }
}

function orbStaff(ctx: Ctx, d: number): Sockets {
    shaft(ctx, 1, 9, 21, 1.4, '#3b2a4a')
    band(ctx, 9, 9, 3)
    outlined(
        ctx,
        () => {
            ctx.moveTo(21, 8)
            ctx.lineTo(24, 6.6)
            ctx.lineTo(24, 11.4)
            ctx.lineTo(21, 10)
            ctx.closePath()
        },
        gold(ctx, 6.6, 4.8),
        0.5,
    )
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.ellipse(27, 9, 3.2, 7.4, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = W.gold
    ctx.lineWidth = 0.7
    ctx.stroke()
    gem(ctx, d, 27, 9, 3.4, W.arcane, W.arcaneHot, 7)
    return { rear: { x: 4.6, y: 9 }, front: { x: 15, y: 9 }, muzzle: { x: 30.6, y: 9 } }
}

function sunStaff(ctx: Ctx, d: number): Sockets {
    shaft(ctx, 1, 9, 24, 1.4, '#e7dcc0')
    band(ctx, 9, 9, 3)
    band(ctx, 22.4, 9, 3.6)
    ctx.save()
    ctx.translate(28, 9)
    ctx.shadowColor = W.gold
    ctx.shadowBlur = 6 * d
    ctx.fillStyle = W.gold
    ctx.beginPath()
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2
        const r = i % 2 ? 4.2 : 6.6
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    gem(ctx, d, 28, 9, 3, W.gold, W.goldHi, 4)
    return { rear: { x: 4.6, y: 9 }, front: { x: 16, y: 9 }, muzzle: { x: 33.4, y: 9 } }
}

function curseStaff(ctx: Ctx, d: number): Sockets {
    outlined(
        ctx,
        () => {
            ctx.moveTo(1, 9.2)
            ctx.quadraticCurveTo(9, 8.2, 14, 10.4)
            ctx.quadraticCurveTo(20, 9, 28, 10)
            ctx.lineTo(28, 11.8)
            ctx.quadraticCurveTo(20, 11, 14, 12.4)
            ctx.quadraticCurveTo(9, 10.6, 1, 11.6)
            ctx.closePath()
        },
        wood(ctx, 8.4, 4, '#3a2a22'),
    )
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 1.2
    thorns(ctx)
    ctx.strokeStyle = '#4a3526'
    ctx.lineWidth = 0.6
    thorns(ctx)
    ctx.save()
    ctx.shadowColor = W.curse
    ctx.shadowBlur = 8 * d
    ctx.beginPath()
    ctx.ellipse(33, 10.6, 4.8, 3.4, 0, 0, Math.PI * 2)
    ctx.fillStyle = radial(ctx, 33, 10.6, 4.8, [
        [0, '#0a1a10'],
        [0.55, '#0f3a22'],
        [1, W.curse],
    ])
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 0.6
    ctx.beginPath()
    ctx.ellipse(33, 10.6, 4.8, 3.4, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = W.curse
    ctx.beginPath()
    ctx.ellipse(33.6, 10.6, 0.9, 2.4, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = W.venomHot
    ctx.fillRect(33.4, 9.2, 0.5, 0.8)
    return { rear: { x: 5, y: 10.4 }, front: { x: 18, y: 10.8 }, muzzle: { x: 38, y: 10.6 } }
}

function shaft(ctx: Ctx, x: number, y: number, len: number, half: number, base = W.wood) {
    outlined(
        ctx,
        () => ctx.roundRect(x, y - half, len, half * 2, half),
        wood(ctx, y - half, half * 2, base),
        0.5,
    )
    ctx.strokeStyle = rgba('#000000', 0.25)
    ctx.lineWidth = 0.3
    ctx.beginPath()
    for (let gx = x + 3; gx < x + len - 2; gx += 5.5) {
        ctx.moveTo(gx, y - half * 0.4)
        ctx.lineTo(gx + 2.4, y - half * 0.2)
    }
    ctx.stroke()
}

function band(ctx: Ctx, x: number, y: number, h: number) {
    outlined(ctx, () => ctx.roundRect(x, y - h / 2, 1.6, h, 0.5), gold(ctx, y - h / 2, h), 0.4)
}

function potion(ctx: Ctx, d: number, x: number, y: number, r: number, color: string, hot: string) {
    outlined(
        ctx,
        () => ctx.roundRect(x - 1.2, y - r - 2.4, 2.4, 2, 0.4),
        wood(ctx, y - r - 2.4, 2),
        0.4,
    )
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = rgba(color, 0.25)
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.shadowColor = color
    ctx.shadowBlur = 4 * d
    ctx.fillStyle = vGradient(ctx, y - r, y + r, [
        [0, hot],
        [0.5, color],
        [1, shade(color, -0.4)],
    ])
    ctx.fillRect(x - r, y - r * 0.2, r * 2, r * 2)
    ctx.restore()
    ctx.strokeStyle = W.ink
    ctx.lineWidth = 0.5
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.beginPath()
    ctx.ellipse(x - r * 0.4, y - r * 0.4, r * 0.25, r * 0.4, 0.6, 0, Math.PI * 2)
    ctx.fill()
}

function sparkle(ctx: Ctx, d: number, x: number, y: number, r: number, color: string, hot: string) {
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = 4 * d
    ctx.fillStyle = hot
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const rr = i % 2 ? r * 0.3 : r
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
}

function tines(ctx: Ctx) {
    ctx.beginPath()
    ctx.moveTo(29, 8)
    ctx.quadraticCurveTo(31, 2.4, 36, 2.6)
    ctx.moveTo(29, 8)
    ctx.quadraticCurveTo(31, 13.6, 36, 13.4)
    ctx.stroke()
}

function thorns(ctx: Ctx) {
    ctx.beginPath()
    for (const [x, up] of [
        [8, 1],
        [13, -1],
        [19, 1],
        [24, -1],
    ] as [number, number][]) {
        const y = up > 0 ? 9.6 : 11.8
        ctx.moveTo(x, y)
        ctx.lineTo(x + 1.6, y - up * 2.2)
    }
    ctx.moveTo(27.4, 10.4)
    ctx.quadraticCurveTo(29, 5.6, 33, 6.2)
    ctx.moveTo(27.4, 11.4)
    ctx.quadraticCurveTo(29, 16, 33, 15)
    ctx.stroke()
}
