import { createArt, hGradient, rgba, shade, vGradient } from '../canvas'
import type { Point, WeaponArt } from '../types'
import { C } from './palette'

const BODY = '#3a4356'
const DARK = '#1b202b'
const LIGHT = '#7c8aa3'
const ORANGE = '#ff7a2e'
const GREEN = '#7dff6a'
const GREEN_HOT = '#eaffdf'
const PURPLE = '#b36bff'
const PURPLE_HOT = '#f3e6ff'
const LINE = 0.6

type Ctx = CanvasRenderingContext2D
type Sockets = { rear: Point; front: Point | null; muzzle: Point }

const WEAPONS: Record<number, { w: number; h: number; draw: (ctx: Ctx, d: number) => Sockets }> = {
    0: { w: 16, h: 13, draw: breaker },
    1: { w: 30, h: 13, draw: stinger },
    2: { w: 32, h: 13, draw: scatter },
    3: { w: 28, h: 15, draw: lobber },
    4: { w: 36, h: 15, draw: hornet },
    5: { w: 38, h: 12, draw: lance },
    6: { w: 30, h: 15, draw: ion },
    7: { w: 30, h: 15, draw: arc },
    8: { w: 36, h: 18, draw: nova },
}

const cache = new Map<string, WeaponArt>()

export function foundryWeapon(id: number, density: number): WeaponArt {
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

function shape(
    ctx: Ctx,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number | number[],
    fill: string | CanvasGradient,
) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
}

function metal(ctx: Ctx, y: number, h: number, base = BODY) {
    return vGradient(ctx, y, y + h, [
        [0, shade(base, 0.55)],
        [0.3, base],
        [1, shade(base, -0.55)],
    ])
}

function glow(
    ctx: Ctx,
    d: number,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    hot: string,
) {
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = 4 * d
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, Math.min(w, h) / 2)
    ctx.fillStyle = hGradient(ctx, x, x + w, [
        [0, color],
        [0.5, hot],
        [1, color],
    ])
    ctx.fill()
    ctx.restore()
}

function grip(ctx: Ctx, x: number, y: number) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 2.6, y)
    ctx.lineTo(x + 2.2, y + 3.8)
    ctx.lineTo(x - 0.6, y + 3.6)
    ctx.closePath()
    ctx.fillStyle = hGradient(ctx, x, x + 2.6, [
        [0, '#2c3240'],
        [1, '#0e1117'],
    ])
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
}

function breaker(ctx: Ctx, d: number): Sockets {
    shape(ctx, 1, 2, 11, 9, 2.5, metal(ctx, 2, 9))
    for (let i = 0; i < 4; i++)
        shape(ctx, 11, 2.6 + i * 2.1, 3.6, 1.6, 0.8, metal(ctx, 2.6 + i * 2.1, 1.6, LIGHT))
    glow(ctx, d, 4, 5.4, 4.6, 2.2, C.amber, C.amberHot)
    return { rear: { x: 3.5, y: 6.5 }, front: null, muzzle: { x: 14.5, y: 6.5 } }
}

function stinger(ctx: Ctx, d: number): Sockets {
    shape(ctx, 1, 3.4, 6, 3.4, [1.5, 0, 0, 1.5], metal(ctx, 3.4, 3.4, '#2a303d'))
    grip(ctx, 7.6, 7.6)
    shape(ctx, 11.6, 7.4, 3.2, 3.8, 0.6, metal(ctx, 7.4, 3.8, '#232833'))
    shape(ctx, 5.6, 2.4, 13.6, 5.6, 1.4, metal(ctx, 2.4, 5.6))
    shape(ctx, 19, 3.4, 9.4, 2.4, 0.8, metal(ctx, 3.4, 2.4, LIGHT))
    shape(ctx, 25.6, 2.6, 2.6, 4, 0.6, metal(ctx, 2.6, 4))
    glow(ctx, d, 14.6, 3.2, 2.6, 1.2, C.cyan, C.cyanHot)
    return { rear: { x: 8.8, y: 8.4 }, front: { x: 18, y: 7 }, muzzle: { x: 28.6, y: 4.6 } }
}

function scatter(ctx: Ctx, d: number): Sockets {
    shape(
        ctx,
        1,
        3.4,
        7,
        4.4,
        [2, 0, 0, 2],
        hGradient(ctx, 1, 8, [
            [0, '#5a3f2e'],
            [1, '#2b1d15'],
        ]),
    )
    grip(ctx, 8.6, 7.8)
    shape(ctx, 6.8, 2.4, 10, 5.8, 1.4, metal(ctx, 2.4, 5.8))
    shape(ctx, 16.4, 2.2, 14.4, 2.4, 0.8, metal(ctx, 2.2, 2.4, LIGHT))
    shape(ctx, 16.4, 4.6, 14.4, 2.4, 0.8, metal(ctx, 4.6, 2.4, '#4a5469'))
    shape(ctx, 18.4, 7, 7.4, 2.4, 1, metal(ctx, 7, 2.4, '#2a303d'))
    glow(ctx, d, 12, 3.4, 1.6, 1.4, ORANGE, '#ffd0a8')
    return { rear: { x: 9.8, y: 8.6 }, front: { x: 21.6, y: 8 }, muzzle: { x: 30.8, y: 4.6 } }
}

function lobber(ctx: Ctx, d: number): Sockets {
    shape(ctx, 1, 4.6, 4.6, 4.4, [1.8, 0, 0, 1.8], metal(ctx, 4.6, 4.4, '#2a303d'))
    grip(ctx, 6.6, 9.6)
    shape(ctx, 4.6, 3.4, 11, 6.8, 1.8, metal(ctx, 3.4, 6.8))
    ctx.beginPath()
    ctx.arc(10.6, 8.2, 3.8, 0, Math.PI * 2)
    ctx.fillStyle = metal(ctx, 4.4, 7.6, '#4a5469')
    ctx.fill()
    ctx.strokeStyle = C.ink
    ctx.lineWidth = LINE
    ctx.stroke()
    shape(ctx, 15.4, 2.2, 11, 8, 1.4, metal(ctx, 2.2, 8, '#46506a'))
    shape(ctx, 24.2, 1.8, 2.6, 8.8, 0.8, metal(ctx, 1.8, 8.8, LIGHT))
    glow(ctx, d, 17.4, 4.6, 4.6, 2.2, GREEN, GREEN_HOT)
    return { rear: { x: 7.8, y: 10.4 }, front: { x: 18.6, y: 10 }, muzzle: { x: 26.8, y: 6.2 } }
}

function hornet(ctx: Ctx, d: number): Sockets {
    grip(ctx, 9.6, 10)
    grip(ctx, 19.4, 10)
    shape(ctx, 1, 3.6, 3.6, 6.4, 1, metal(ctx, 3.6, 6.4, '#2a303d'))
    glow(ctx, d, 1.6, 4.6, 1.6, 4.4, ORANGE, '#ffd9b8')
    shape(ctx, 4.2, 2.6, 25.6, 7.8, 3.2, metal(ctx, 2.6, 7.8))
    ctx.fillStyle = ORANGE
    ctx.fillRect(10.6, 3.2, 2.4, 6.6)
    ctx.fillStyle = shade(ORANGE, -0.45)
    ctx.fillRect(13.6, 3.2, 1, 6.6)
    shape(ctx, 29.4, 1.4, 5, 10.2, [1, 2.4, 2.4, 1], metal(ctx, 1.4, 10.2, LIGHT))
    shape(ctx, 20.2, 4.6, 4.6, 2.4, 0.8, '#151922')
    glow(ctx, d, 21.2, 5.2, 1.6, 1.2, C.amber, C.amberHot)
    return { rear: { x: 10.8, y: 10.8 }, front: { x: 20.6, y: 10.8 }, muzzle: { x: 34.4, y: 6.5 } }
}

function lance(ctx: Ctx, d: number): Sockets {
    shape(ctx, 1, 3.6, 5.4, 3.2, [1.4, 0, 0, 1.4], metal(ctx, 3.6, 3.2, '#2a303d'))
    grip(ctx, 7.6, 7.2)
    shape(ctx, 5.6, 2.6, 11, 5, 1.4, metal(ctx, 2.6, 5))
    shape(ctx, 16, 3.8, 19.6, 2.4, 0.8, metal(ctx, 3.8, 2.4, LIGHT))
    for (let x = 18; x < 33; x += 3.2) glow(ctx, d, x, 2.8, 1.8, 4.4, C.cyan, C.cyanHot)
    shape(ctx, 34.2, 1.6, 2.6, 2, 0.6, metal(ctx, 1.6, 2, LIGHT))
    shape(ctx, 34.2, 6.4, 2.6, 2, 0.6, metal(ctx, 6.4, 2, LIGHT))
    return { rear: { x: 8.8, y: 8 }, front: { x: 18.4, y: 7 }, muzzle: { x: 36.8, y: 5 } }
}

function ion(ctx: Ctx, d: number): Sockets {
    shape(ctx, 1, 4.6, 4.4, 3.8, [1.4, 0, 0, 1.4], metal(ctx, 4.6, 3.8, '#2a303d'))
    grip(ctx, 6.6, 10)
    shape(ctx, 4.4, 2.6, 15, 8.2, 2.4, metal(ctx, 2.6, 8.2))
    glow(ctx, d, 8.6, 4.6, 6, 3.6, C.cyan, C.cyanHot)
    shape(ctx, 19, 3.6, 8, 5, 1.2, metal(ctx, 3.6, 5, '#46506a'))
    ctx.strokeStyle = LIGHT
    ctx.lineWidth = 0.6
    for (let x = 20.4; x < 26.5; x += 2) {
        ctx.beginPath()
        ctx.moveTo(x, 3.8)
        ctx.lineTo(x, 8.4)
        ctx.stroke()
    }
    glow(ctx, d, 26, 4.8, 2.6, 2.6, C.cyan, C.cyanHot)
    return { rear: { x: 7.8, y: 10.8 }, front: { x: 16, y: 10.4 }, muzzle: { x: 28.6, y: 6.1 } }
}

function arc(ctx: Ctx, d: number): Sockets {
    shape(ctx, 1, 4.6, 4.4, 3.8, [1.4, 0, 0, 1.4], metal(ctx, 4.6, 3.8, '#2a303d'))
    grip(ctx, 6.6, 10)
    shape(ctx, 4.4, 2.6, 12, 8.2, 2, metal(ctx, 2.6, 8.2))
    shape(ctx, 16, 3.4, 6.6, 6, 1, metal(ctx, 3.4, 6, '#46506a'))
    for (let x = 16.8; x < 22; x += 1.8) glow(ctx, d, x, 3.6, 0.9, 5.6, PURPLE, PURPLE_HOT)
    shape(ctx, 22.4, 1.2, 6, 2.2, [0.6, 1.4, 1.4, 0.6], metal(ctx, 1.2, 2.2, LIGHT))
    shape(ctx, 22.4, 9.4, 6, 2.2, [0.6, 1.4, 1.4, 0.6], metal(ctx, 9.4, 2.2, LIGHT))
    glow(ctx, d, 23.4, 4.8, 3.4, 2.8, PURPLE, PURPLE_HOT)
    return { rear: { x: 7.8, y: 10.8 }, front: { x: 15, y: 10.4 }, muzzle: { x: 28.4, y: 6.2 } }
}

function nova(ctx: Ctx, d: number): Sockets {
    grip(ctx, 8.6, 13)
    shape(ctx, 1, 4.6, 5.6, 6.8, [2, 0, 0, 2], metal(ctx, 4.6, 6.8, '#2a303d'))
    shape(ctx, 5.4, 2.4, 23.4, 11.6, 3, metal(ctx, 2.4, 11.6))
    ctx.save()
    ctx.shadowColor = GREEN
    ctx.shadowBlur = 6 * d
    ctx.beginPath()
    ctx.arc(15.4, 8.2, 3.8, 0, Math.PI * 2)
    const g = ctx.createRadialGradient(15, 7.6, 0, 15.4, 8.2, 3.8)
    g.addColorStop(0, GREEN_HOT)
    g.addColorStop(0.45, GREEN)
    g.addColorStop(1, shade(GREEN, -0.5))
    ctx.fillStyle = g
    ctx.fill()
    ctx.restore()
    ctx.beginPath()
    ctx.arc(15.4, 8.2, 4.4, 0, Math.PI * 2)
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 1
    ctx.stroke()
    shape(ctx, 28.4, 3.2, 6, 10, [1, 2.6, 2.6, 1], metal(ctx, 3.2, 10, LIGHT))
    shape(ctx, 29.6, 5.6, 4.4, 5.2, 1, '#10141b')
    glow(ctx, d, 30.4, 6.6, 2.4, 3.2, GREEN, GREEN_HOT)
    ctx.fillStyle = rgba('#ffffff', 0.08)
    ctx.fillRect(6, 3, 22, 1.2)
    return { rear: { x: 9.8, y: 13.6 }, front: { x: 23, y: 13.4 }, muzzle: { x: 34.4, y: 8.2 } }
}
