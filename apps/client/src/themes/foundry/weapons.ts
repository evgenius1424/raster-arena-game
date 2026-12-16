import { hex, mix, PixelBuffer, type Rgba } from '@game/sprites'
import type { Point, WeaponArt } from '../types'
import { P } from './palette'

const DARK = hex('#1a1f2a')
const MID = hex('#343c4d')
const LIGHT = hex('#5b6880')
const HI = hex('#9fb0c9')
const ORANGE = hex('#ff7a2e')
const GREEN = hex('#7dff6a')
const GREEN_HOT = hex('#e6ffd9')
const PURPLE = hex('#b36bff')
const PURPLE_HOT = hex('#f0e0ff')

type Draw = (b: PixelBuffer) => { rear: Point; front: Point | null; muzzle: Point }

const WEAPONS: Record<number, { w: number; h: number; draw: Draw }> = {
    0: { w: 14, h: 12, draw: breaker },
    1: { w: 28, h: 13, draw: stinger },
    2: { w: 30, h: 13, draw: scatter },
    3: { w: 26, h: 15, draw: lobber },
    4: { w: 34, h: 15, draw: hornet },
    5: { w: 36, h: 13, draw: lance },
    6: { w: 28, h: 15, draw: ion },
    7: { w: 28, h: 15, draw: arc },
    8: { w: 34, h: 18, draw: nova },
}

const cache = new Map<number, WeaponArt>()

export function foundryWeapon(id: number): WeaponArt {
    const hit = cache.get(id)
    if (hit) return hit
    const spec = WEAPONS[id] ?? (WEAPONS[1] as (typeof WEAPONS)[number])
    const b = new PixelBuffer(spec.w, spec.h)
    const sockets = spec.draw(b)
    b.outline(P.ink)
    const art = {
        buffer: b,
        pivot: sockets.rear,
        rearGrip: sockets.rear,
        frontGrip: sockets.front,
        muzzle: sockets.muzzle,
    }
    cache.set(id, art)
    return art
}

function body(b: PixelBuffer, x: number, y: number, w: number, h: number) {
    b.rect(x, y, w, h, MID)
    b.hline(x, x + w - 1, y, LIGHT)
    b.hline(x, x + w - 1, y + h - 1, DARK)
}

function grip(b: PixelBuffer, x: number, y: number) {
    b.rect(x, y, 2, 3, DARK)
    b.set(x + 1, y + 3, DARK)
}

function glow(b: PixelBuffer, x: number, y: number, w: number, h: number, color: Rgba, hot: Rgba) {
    b.rect(x, y, w, h, color)
    if (w > 2 && h > 1) b.hline(x + 1, x + w - 2, y, hot)
}

function breaker(b: PixelBuffer) {
    b.rect(1, 2, 10, 8, MID)
    b.hline(1, 10, 2, LIGHT)
    for (let i = 0; i < 4; i++) b.rect(10, 3 + i * 2, 3, 1, HI)
    glow(b, 4, 5, 4, 2, P.amber, P.amberHot)
    b.rect(1, 9, 10, 1, DARK)
    return { rear: { x: 3, y: 6 }, front: null, muzzle: { x: 12, y: 6 } }
}

function stinger(b: PixelBuffer) {
    b.rect(1, 3, 5, 3, DARK)
    body(b, 5, 2, 13, 5)
    b.rect(18, 3, 8, 2, LIGHT)
    b.hline(18, 25, 3, HI)
    b.rect(24, 2, 2, 4, MID)
    b.rect(11, 7, 3, 3, DARK)
    grip(b, 7, 7)
    b.set(15, 3, P.cyan)
    b.set(16, 3, P.cyanHot)
    return { rear: { x: 8, y: 8 }, front: { x: 17, y: 6 }, muzzle: { x: 26, y: 4 } }
}

function scatter(b: PixelBuffer) {
    b.rect(1, 3, 6, 4, hex('#2b2320'))
    b.hline(1, 6, 3, hex('#4a3a30'))
    body(b, 6, 2, 9, 5)
    b.rect(15, 2, 14, 2, LIGHT)
    b.rect(15, 4, 14, 2, MID)
    b.hline(15, 28, 2, HI)
    b.rect(17, 6, 7, 2, DARK)
    b.hline(18, 22, 6, LIGHT)
    grip(b, 8, 7)
    b.set(12, 3, ORANGE)
    return { rear: { x: 9, y: 8 }, front: { x: 20, y: 7 }, muzzle: { x: 29, y: 4 } }
}

function lobber(b: PixelBuffer) {
    b.rect(1, 4, 4, 4, DARK)
    body(b, 4, 3, 10, 6)
    b.ellipse(10, 7, 4, 3, MID)
    b.ellipse(10, 7, 2, 1, DARK)
    b.rect(14, 2, 10, 7, LIGHT)
    b.rect(14, 3, 10, 5, MID)
    b.rect(22, 2, 2, 7, HI)
    glow(b, 16, 4, 4, 2, GREEN, GREEN_HOT)
    grip(b, 6, 9)
    return { rear: { x: 7, y: 10 }, front: { x: 17, y: 9 }, muzzle: { x: 24, y: 5 } }
}

function hornet(b: PixelBuffer) {
    b.rect(1, 3, 3, 6, DARK)
    b.rect(2, 4, 1, 4, ORANGE)
    b.rect(4, 2, 24, 7, MID)
    b.hline(4, 27, 2, LIGHT)
    b.hline(4, 27, 8, DARK)
    b.rect(10, 3, 2, 5, ORANGE)
    b.rect(13, 3, 1, 5, mix(ORANGE, DARK, 0.5))
    b.rect(28, 1, 4, 9, LIGHT)
    b.vline(31, 2, 8, HI)
    b.rect(19, 4, 4, 2, DARK)
    b.set(20, 4, P.amberHot)
    grip(b, 9, 9)
    grip(b, 18, 9)
    return { rear: { x: 10, y: 10 }, front: { x: 19, y: 10 }, muzzle: { x: 32, y: 5 } }
}

function lance(b: PixelBuffer) {
    b.rect(1, 3, 5, 3, DARK)
    body(b, 5, 2, 10, 5)
    b.rect(15, 3, 18, 2, LIGHT)
    b.hline(15, 32, 3, HI)
    for (let x = 17; x < 31; x += 3) b.rect(x, 2, 2, 4, P.cyan)
    for (let x = 17; x < 31; x += 3) b.set(x, 2, P.cyanHot)
    b.rect(32, 1, 2, 2, LIGHT)
    b.rect(32, 5, 2, 2, LIGHT)
    grip(b, 7, 7)
    return { rear: { x: 8, y: 8 }, front: { x: 17, y: 6 }, muzzle: { x: 34, y: 4 } }
}

function ion(b: PixelBuffer) {
    b.rect(1, 4, 4, 3, DARK)
    body(b, 4, 2, 14, 7)
    glow(b, 8, 4, 5, 3, P.cyan, P.cyanHot)
    b.rect(18, 3, 7, 4, MID)
    for (let x = 19; x < 25; x += 2) b.vline(x, 3, 6, LIGHT)
    b.rect(24, 4, 2, 2, P.cyan)
    grip(b, 6, 9)
    return { rear: { x: 7, y: 10 }, front: { x: 15, y: 9 }, muzzle: { x: 26, y: 5 } }
}

function arc(b: PixelBuffer) {
    b.rect(1, 4, 4, 3, DARK)
    body(b, 4, 2, 11, 7)
    b.rect(15, 3, 6, 5, LIGHT)
    for (let x = 15; x < 21; x += 2) b.vline(x, 3, 7, PURPLE)
    b.set(16, 3, PURPLE_HOT)
    b.rect(21, 1, 5, 2, MID)
    b.rect(21, 8, 5, 2, MID)
    b.set(25, 1, PURPLE_HOT)
    b.set(25, 9, PURPLE_HOT)
    b.rect(22, 4, 3, 3, PURPLE)
    b.set(23, 5, PURPLE_HOT)
    grip(b, 6, 9)
    return { rear: { x: 7, y: 10 }, front: { x: 14, y: 9 }, muzzle: { x: 26, y: 5 } }
}

function nova(b: PixelBuffer) {
    b.rect(1, 4, 5, 6, DARK)
    b.rect(5, 2, 22, 11, MID)
    b.hline(5, 26, 2, LIGHT)
    b.hline(5, 26, 12, DARK)
    b.ellipse(14, 7, 4, 4, DARK)
    b.ellipse(14, 7, 3, 3, GREEN)
    b.ellipse(14, 7, 1, 1, GREEN_HOT)
    b.rect(27, 3, 5, 9, LIGHT)
    b.rect(28, 5, 4, 5, DARK)
    b.rect(29, 6, 2, 3, GREEN)
    grip(b, 8, 12)
    return { rear: { x: 9, y: 13 }, front: { x: 21, y: 12 }, muzzle: { x: 32, y: 7 } }
}
