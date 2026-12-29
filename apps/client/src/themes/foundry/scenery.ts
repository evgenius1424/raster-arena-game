import type { Rng } from '../../core/random'
import { createArt, disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { clearSpot } from '../scenery'
import type { BreezeArt, MapGrid, Point } from '../types'
import { line, type Ctx } from './draw'

interface Range {
    breeze?: BreezeArt[]
    map?: MapGrid
    depth?: number
    color: string
    foot: string
    base: number
    size: number
    lights: number
}

type Building = (ctx: Ctx, size: number, range: Range, rng: Rng) => number

const HAZE = '#2d6f7b'
const MOLTEN = '#ff9a3d'
const WATERLINE = 0.87
const SHUTTERS = 7
const TEETH = 40

export const FREIGHTER = { width: 132, height: 44 }

export function paintSky(ctx: Ctx, map: MapGrid, rng: Rng, breeze?: BreezeArt[]) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#0a1828'],
        [0.3, '#10303f'],
        [0.62, '#235a66'],
        [0.8, '#34727a'],
        [1, '#1b4752'],
    ])
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < w / 8; i++)
        disc(
            ctx,
            rgba('#c8f4ff', 0.12 + rng() * 0.35),
            rng() * w,
            rng() * h * 0.36,
            0.3 + rng() * 0.4,
        )
    const spot = clearSpot(map, 0.64, 0.42)
    const glow = spot.r * 4.6
    ctx.fillStyle = radial(ctx, spot.x, spot.y, glow, [
        [0, rgba('#ff9d4c', 0.4)],
        [0.3, rgba('#f0803c', 0.18)],
        [0.65, rgba('#c76a45', 0.08)],
        [1, rgba('#c76a45', 0)],
    ])
    ctx.fillRect(0, 0, w, h)
    paintSmog(ctx, w, h, rng)
    skyline(
        ctx,
        w,
        {
            breeze,
            map,
            depth: 0.3,
            color: '#2b6470',
            foot: HAZE,
            base: h * 0.8,
            size: h * 0.3,
            lights: 0.1,
        },
        rng,
        spot,
        0.5,
    )
    skyline(
        ctx,
        w,
        {
            breeze,
            map,
            depth: 0.3,
            color: '#1f505d',
            foot: '#2a6671',
            base: h * 0.84,
            size: h * 0.27,
            lights: 0.3,
        },
        rng,
        spot,
        0.8,
    )
    paintCrucible(ctx, spot, h * WATERLINE)
    for (const [side, rise, reach] of [
        [-0.5, 0.42, 1.5],
        [0.45, -0.3, 1.2],
    ] as const)
        wisp(
            ctx,
            spot.x + spot.r * side,
            spot.y + spot.r * rise,
            spot.r * reach,
            spot.r * 0.05,
            '#7fb0ae',
            0.3,
        )
}

export function paintWorks(ctx: Ctx, map: MapGrid, rng: Rng, breeze?: BreezeArt[]) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const spot = clearSpot(map, 0.64, 0.42)
    skyline(
        ctx,
        w,
        {
            breeze,
            map,
            depth: 0.6,
            color: '#163e4b',
            foot: '#1d4f5b',
            base: h * 0.875,
            size: h * 0.21,
            lights: 0.55,
        },
        rng,
        spot,
        1.35,
    )
    paintCanal(ctx, w, h, spot, rng, map, breeze)
}

export function drawFreighter(ctx: Ctx) {
    ctx.fillStyle = radial(ctx, 66, 27, 17, [
        [0, rgba(MOLTEN, 0.4)],
        [1, rgba(MOLTEN, 0)],
    ])
    ctx.fillRect(49, 10, 34, 34)
    fill(ctx, '#0c2431', 'M6 14 L18 6 H92 L110 8 L126 15 L118 21 H22 L8 19Z')
    fill(ctx, '#143746', 'M18 6 H92 L110 8 L114 11 H12Z')
    fill(ctx, '#0c2431', 'M28 6 L31 1 H50 L53 6Z M4 5 H14 L20 14 H8Z')
    for (const x of [30, 78]) {
        rect(ctx, '#0a1c28', x, 20, 18, 6)
        rect(ctx, '#45c8d8', x + 2, 26, 14, 1)
    }
    line(ctx, '#0a1c28', 'M56 21V26 M76 21V26 M54 26H78', 1.2)
    fill(ctx, '#0a1c28', 'M55 26H77L74 35H58Z')
    rect(ctx, '#ffb45a', 58, 26.6, 16, 1.8)
    for (let x = 34; x < 90; x += 6) rect(ctx, x % 4 ? '#ffc777' : '#5fc6d4', x, 13, 2.6, 1.4)
    fill(ctx, '#7fe4ee', 'M106 11 L112 11.6 L116 14 H106Z')
    disc(ctx, '#ff5a66', 5.5, 5, 1.1)
}

function paintSmog(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < 16; i++) {
        const x = rng() * w
        const y = h * (0.1 + rng() * 0.6)
        const half = 60 + rng() * 130
        wisp(ctx, x, y, half, 2.5 + rng() * 5, i % 4 ? '#6fb4b8' : '#e8a878', 0.1)
    }
}

function wisp(
    ctx: Ctx,
    x: number,
    y: number,
    half: number,
    thick: number,
    color: string,
    alpha: number,
) {
    ctx.fillStyle = hGradient(ctx, x - half, x + half, [
        [0, rgba(color, 0)],
        [0.5, rgba(color, alpha)],
        [1, rgba(color, 0)],
    ])
    ctx.beginPath()
    ctx.ellipse(x, y, half, thick, 0, 0, Math.PI * 2)
    ctx.fill()
}

function skyline(
    ctx: Ctx,
    w: number,
    range: Range,
    rng: Rng,
    spot: Point & { r: number },
    dip: number,
) {
    const buildings: Building[] = [
        stacks,
        blastFurnace,
        sheds,
        coolingTower,
        tanks,
        crane,
        stacks,
        sheds,
    ]
    let last = -1
    for (let x = -20; x < w + 20;) {
        let pick = Math.floor(rng() * buildings.length)
        if (pick === last) pick = (pick + 1) % buildings.length
        last = pick
        const near = Math.max(0, 1 - Math.abs(x + 20 - spot.x) / (spot.r * 2.3))
        const size = range.size * (0.62 + rng() * 0.38) * (1 - Math.min(0.72, near * dip))
        ctx.save()
        ctx.translate(x, range.base)
        const width = buildings[pick]!(ctx, size, range, rng)
        ctx.restore()
        x += width * (0.86 + rng() * 0.2)
    }
    ctx.fillStyle = vGradient(ctx, range.base - range.size * 0.5, range.base, [
        [0, rgba(range.foot, 0)],
        [1, rgba(range.foot, 0.85)],
    ])
    ctx.fillRect(0, range.base - range.size * 0.5, w, range.size * 0.5)
    rect(ctx, range.foot, 0, range.base - 0.5, w, range.size)
}

function stacks(ctx: Ctx, size: number, range: Range, rng: Rng) {
    const count = 2 + Math.floor(rng() * 2)
    const pitch = size * 0.17
    for (let i = 0; i < count; i++) {
        const x = pitch * (i + 0.7)
        const top = -size * (0.78 + 0.22 * rng())
        const half = size * 0.03
        if (!stackSmoke(ctx, x, top, size, range)) plume(ctx, x, top, size * 0.4, range.color)
        fill(
            ctx,
            range.color,
            `M${x - half * 1.6} 0 L${x - half} ${top} H${x + half} L${x + half * 1.6} 0Z`,
        )
        rect(ctx, shade(range.color, 0.16), x - half, top, half * 0.6, -top)
        for (const at of [0.03, 0.2, 0.42])
            rect(ctx, shade(range.color, -0.2), x - half * 1.4, top * (1 - at), half * 2.8, 1.2)
        disc(ctx, rgba('#ff6a5e', 0.75), x, top - 1.4, 0.8)
    }
    const width = pitch * (count + 0.4)
    block(ctx, 0, -size * 0.24, width, size * 0.24, range, rng)
    line(ctx, range.color, `M0 ${-size * 0.4}H${width}M0 ${-size * 0.4 + 3}H${width}`, 0.9)
    return width
}

function blastFurnace(ctx: Ctx, size: number, range: Range, rng: Rng) {
    const u = size / 100
    const c = range.color
    plume(ctx, 30 * u, -98 * u, size * 0.3, c)
    fill(
        ctx,
        c,
        `M${16 * u} 0 V${-26 * u} L${11 * u} ${-40 * u} L${21 * u} ${-76 * u} V${-88 * u} H${39 * u} V${-76 * u} L${49 * u} ${-40 * u} L${44 * u} ${-26 * u} V0Z`,
    )
    fill(
        ctx,
        shade(c, 0.12),
        `M${19 * u} 0 V${-26 * u} L${14 * u} ${-40 * u} L${23 * u} ${-76 * u} H${27 * u} L${21 * u} ${-40 * u} L${25 * u} ${-26 * u} V0Z`,
    )
    for (const y of [28, 42, 58, 76]) {
        const half = 24 - Math.abs(y - 42) * 0.24
        rect(ctx, shade(c, -0.18), (30 - half) * u, -y * u, half * 2 * u, 1)
        line(ctx, c, `M${(30 - half) * u} ${-y * u - 3}H${(30 + half) * u}`, 0.5)
    }
    line(ctx, c, `M${24 * u} ${-86 * u}V${-98 * u}H${36 * u}V${-86 * u}`, 2 * u)
    line(ctx, c, `M${36 * u} ${-94 * u}Q${62 * u} ${-92 * u} ${62 * u} ${-62 * u}V0`, 4.4 * u)
    line(ctx, shade(c, 0.14), `M${61 * u} ${-62 * u}V0`, 0.8)
    line(ctx, c, `M${16 * u} ${-78 * u}L${-8 * u} 0M${19 * u} ${-80 * u}L${-4 * u} 0`, 1)
    for (let i = 0; i < 8; i++)
        line(ctx, c, `M${(13 - i * 2.7) * u} ${(-70 + i * 9) * u}h${4 * u}`, 0.6)
    for (const x of [24, 30, 36])
        rect(ctx, rgba(MOLTEN, 0.35 + range.lights * 0.8), x * u - 1, -17 * u, 2.2, 3.4)
    block(ctx, 52 * u, -20 * u, 26 * u, 20 * u, range, rng)
    return 80 * u
}

function sheds(ctx: Ctx, size: number, range: Range, rng: Rng) {
    const teeth = 3 + Math.floor(rng() * 2)
    const step = size * 0.2
    const wall = size * 0.32
    let roof = `M0 0V${-wall}`
    for (let i = 0; i < teeth; i++)
        roof += `L${i * step + step * 0.3} ${-wall - step * 0.55}L${(i + 1) * step} ${-wall}`
    fill(ctx, range.color, `${roof}V0Z`)
    for (let i = 0; i < teeth; i++)
        fill(
            ctx,
            rgba('#ffc06a', range.lights * 0.55),
            `M${i * step + 1.4} ${-wall}L${i * step + step * 0.3} ${-wall - step * 0.4}V${-wall}Z`,
        )
    windows(ctx, 2, -wall + 5, teeth * step - 4, wall - 6, range, rng)
    return teeth * step
}

function coolingTower(ctx: Ctx, size: number, range: Range) {
    const top = -size * 0.62
    const half = size * 0.2
    const x = half * 1.35
    const shape = `M${x - half * 1.3} 0Q${x - half * 0.62} ${top * 0.55} ${x - half * 0.86} ${top}H${x + half * 0.86}Q${x + half * 0.62} ${top * 0.55} ${x + half * 1.3} 0Z`
    plume(ctx, x, top, size * 0.5, range.color)
    ctx.fillStyle = hGradient(ctx, x - half * 1.3, x + half * 1.3, [
        [0, shade(range.color, 0.12)],
        [0.35, range.color],
        [1, shade(range.color, -0.14)],
    ])
    ctx.fill(new Path2D(shape))
    line(ctx, shade(range.color, 0.18), `M${x - half * 0.86} ${top}H${x + half * 0.86}`, 1)
    for (let i = -2; i <= 2; i++)
        disc(ctx, rgba('#ff6a5e', 0.55), x + i * half * 0.4, top + 2.4, 0.6)
    return half * 2.8
}

function tanks(ctx: Ctx, size: number, range: Range) {
    const r = size * 0.13
    for (const i of [0, 1]) {
        const x = r * (1.2 + i * 2.3)
        const y = -r * 1.9
        line(ctx, range.color, `M${x - r * 0.8} 0V${y}M${x + r * 0.8} 0V${y}M${x} 0V${y}`, 1.4)
        line(ctx, range.color, `M${x - r * 0.8} 0L${x} ${y}L${x + r * 0.8} 0`, 0.6)
        ctx.fillStyle = radial(ctx, x - r * 0.35, y - r * 0.4, r * 1.5, [
            [0, shade(range.color, 0.2)],
            [0.6, range.color],
            [1, shade(range.color, -0.12)],
        ])
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
        line(ctx, shade(range.color, -0.22), `M${x - r} ${y}H${x + r}`, 0.8)
        line(ctx, range.color, `M${x} ${y - r}v-4M${x - 3} ${y - r - 2}h6`, 0.8)
    }
    line(ctx, range.color, `M0 ${-r * 4}H${r * 4.7}M0 ${-r * 4.5}H${r * 4.7}`, 1)
    line(ctx, range.color, `M${r * 0.1} 0V${-r * 4.5}M${r * 4.5} 0V${-r * 4.5}`, 1.2)
    return r * 4.7
}

function crane(ctx: Ctx, size: number, range: Range) {
    const top = -size * 0.86
    const x = size * 0.3
    const mast = 3
    let lattice = ''
    for (let y = 0; y > top; y -= 7)
        lattice += `M${x - mast} ${y}L${x + mast} ${y - 7}M${x + mast} ${y}L${x - mast} ${y - 7}`
    const from = x - size * 0.2
    const to = x + size * 0.56
    for (let a = from; a < to; a += 8) lattice += `M${a} ${top}l4 -5l4 5`
    line(ctx, range.color, lattice, 0.6)
    line(
        ctx,
        range.color,
        `M${x - mast} 0V${top}M${x + mast} 0V${top}M${from} ${top}H${to}M${from} ${top - 5}H${to}`,
        1.1,
    )
    line(
        ctx,
        range.color,
        `M${x} ${top - 16}L${from} ${top - 5}M${x} ${top - 16}L${to - 8} ${top - 5}M${x} ${top}V${top - 16}`,
        0.7,
    )
    rect(ctx, range.color, from - 2, top - 3, 10, 9)
    line(ctx, range.color, `M${to - 14} ${top}V${top + size * 0.2}`, 0.6)
    rect(ctx, range.color, to - 18, top + size * 0.2, 8, 5)
    disc(ctx, rgba('#ff6a5e', 0.8), x, top - 17, 0.8)
    return size * 0.6
}

function block(ctx: Ctx, x: number, y: number, w: number, h: number, range: Range, rng: Rng) {
    rect(ctx, range.color, x, y, w, h)
    rect(ctx, shade(range.color, 0.14), x, y, w, 0.8)
    windows(ctx, x + 2, y + 4, w - 4, h - 4, range, rng)
}

function windows(ctx: Ctx, x: number, y: number, w: number, h: number, range: Range, rng: Rng) {
    for (let wy = y; wy < y + h - 3; wy += 5.5)
        for (let wx = x; wx < x + w - 2; wx += 4.4) {
            if (rng() > 0.36) continue
            ctx.fillStyle = rgba(
                rng() < 0.2 ? '#5fe0ea' : '#ffbe6e',
                range.lights * (0.45 + rng() * 0.5),
            )
            ctx.fillRect(wx, wy, 1.9, 2.3)
        }
}

// On a single baked canvas keep the entire sweep clear of steel.
function clear(map: MapGrid, left: number, top: number, right: number, bottom: number) {
    for (let row = Math.floor(top / map.tileH); row <= Math.floor(bottom / map.tileH); row++)
        for (let col = Math.floor(left / map.tileW); col <= Math.floor(right / map.tileW); col++)
            if (map.solid(col, row)) return false
    return true
}

function stackSmoke(
    ctx: Ctx,
    x: number,
    y: number,
    size: number,
    { map, breeze, depth, color }: Range,
) {
    if (!breeze || !map || size < 48) return false
    const { a: density, e, f } = ctx.getTransform()
    x += e / density
    y += f / density
    const height = Math.ceil(Math.min(56, size * 0.49))
    const width = Math.ceil(height * 0.32)
    if (!clear(map, x - width / 2, y - height * 1.16, x + width / 2 + height * 0.56, y))
        return false
    const art = createArt(width, height, density)
    const smoke = shade(color, 0.42)
    for (let i = 0; i < 13; i++) {
        const t = i / 13
        const r = height * (0.06 + 0.095 * t)
        const cx = width / 2 + Math.sin(i * 0.75 + x) * t * 2
        const cy = height * (1 - t)
        art.ctx.fillStyle = radial(art.ctx, cx, cy, r, [
            [0, rgba(smoke, 0.32 * (1 - t))],
            [1, rgba(smoke, 0)],
        ])
        art.ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
    }
    breeze.push({ kind: 'smoke', canvas: art.canvas, x, y, pin: height, density, depth })
    return true
}

function plume(ctx: Ctx, x: number, y: number, size: number, color: string) {
    const smoke = shade(color, 0.26)
    for (let i = 0; i < 9; i++) {
        const t = i / 8
        const px = x + t * t * size * 0.75
        const py = y - t * size
        const r = size * (0.05 + t * 0.17)
        ctx.fillStyle = radial(ctx, px, py, r, [
            [0, rgba(smoke, 0.34 * (1 - t))],
            [1, rgba(smoke, 0)],
        ])
        ctx.fillRect(px - r, py - r, r * 2, r * 2)
    }
}

function paintCrucible(ctx: Ctx, { x, y, r }: Point & { r: number }, ground: number) {
    const steel = '#1b4452'
    const lit = '#c9744a'
    ctx.save()
    ctx.translate(x, y)
    const foot = ground - y
    for (const s of [-1, 1]) {
        const near = s * r * 1.16
        const far = s * r * 1.72
        line(ctx, steel, `M${near} 0L${far} ${foot}M${near} 0L${s * r * 0.98} ${foot}`, 4)
        let lattice = ''
        for (let i = 1; i < 8; i++) {
            const a = near + ((far - near) * i) / 8
            const b = near + ((s * r * 0.98 - near) * (i + (i % 2 ? 1 : -1) * 0.5)) / 8
            lattice += `M${a} ${(foot * i) / 8}L${b} ${(foot * (i + (i % 2 ? 0.5 : -0.5))) / 8}`
        }
        line(ctx, steel, lattice, 1.4)
        line(ctx, rgba(lit, 0.6), `M${near - s * 1.6} 4L${s * r * 0.98 - s * 1.6} ${foot}`, 0.6)
    }
    let gear = ''
    for (let i = 0; i < TEETH; i++) {
        const at = (k: number, radius: number) => {
            const a = ((i + k) / TEETH) * Math.PI * 2
            return `${Math.cos(a) * r * radius} ${Math.sin(a) * r * radius}`
        }
        gear += `${i ? 'L' : 'M'}${at(0, 1.2)}L${at(0.12, 1.26)}L${at(0.48, 1.26)}L${at(0.6, 1.2)}`
    }
    fill(ctx, steel, `${gear}Z`)
    ring(ctx, '#2a5f6c', r * 1.17, 1)
    ring(ctx, '#143a47', r * 1.09, r * 0.07)
    for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2
        const on = i % 6 < 4
        disc(
            ctx,
            on ? '#5fe0ea' : '#2a6876',
            Math.cos(a) * r * 1.09,
            Math.sin(a) * r * 1.09,
            on ? 0.9 : 0.6,
        )
    }
    paintMelt(ctx, r)
    ring(ctx, lit, r * 0.99, 1.6)
    for (const s of [-1, 1]) {
        disc(ctx, '#0b2430', s * r * 1.22, 0, r * 0.14)
        disc(ctx, '#2a6271', s * r * 1.22, 0, r * 0.09)
        disc(ctx, '#0b2430', s * r * 1.22, 0, r * 0.035)
    }
    fill(ctx, steel, `M${-r * 0.2} ${r * 1.14}H${r * 0.2}L${r * 0.09} ${r * 1.4}H${-r * 0.09}Z`)
    const pour = r * 1.4
    for (const [half, alpha] of [
        [9, 0.1],
        [4.5, 0.2],
    ] as const) {
        ctx.fillStyle = hGradient(ctx, -half, half, [
            [0, rgba(MOLTEN, 0)],
            [0.5, rgba(MOLTEN, alpha * 2)],
            [1, rgba(MOLTEN, 0)],
        ])
        ctx.fillRect(-half, pour, half * 2, foot - pour)
    }
    fill(ctx, '#dc9450', `M-1.7 ${pour}H1.7L1 ${foot}H-1Z`)
    rect(ctx, '#f6cf92', -0.5, pour, 1, foot - pour)
    ctx.restore()
}

function paintMelt(ctx: Ctx, r: number) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = vGradient(ctx, -r, r, [
        [0, '#f3c98a'],
        [0.35, '#e9a159'],
        [0.68, '#cc7046'],
        [1, '#93483f'],
    ])
    ctx.fillRect(-r, -r, r * 2, r * 2)
    for (let i = 0; i < 9; i++) {
        const y = -r * 0.86 + i * r * 0.13
        const sway = r * 0.07 * (i % 2 ? 1 : -1)
        line(
            ctx,
            rgba(i % 3 ? '#fff0c4' : '#e8803c', 0.28),
            `M${-r} ${y}Q${-r * 0.5} ${y + sway} 0 ${y}T${r} ${y + sway * 0.4}`,
            r * (i % 3 ? 0.018 : 0.035),
        )
    }
    for (let i = 0; i < SHUTTERS; i++) {
        const y = r * (0.06 + i * 0.135)
        const thick = r * (0.018 + i * 0.0125)
        rect(ctx, '#1a3f4b', -r, y, r * 2, thick)
        rect(ctx, '#f0b878', -r, y - 0.5, r * 2, 0.5)
    }
    ctx.restore()
}

function paintCanal(
    ctx: Ctx,
    w: number,
    h: number,
    spot: Point,
    rng: Rng,
    map: MapGrid,
    breeze?: BreezeArt[],
) {
    const top = h * WATERLINE
    ctx.fillStyle = vGradient(ctx, top, h, [
        [0, '#286069'],
        [0.35, '#1a4855'],
        [1, '#0f2e3a'],
    ])
    ctx.fillRect(0, top, w, h - top)
    rect(ctx, '#0f303c', 0, top - 1.6, w, 2.2)
    ctx.fillStyle = radial(ctx, spot.x, top, 90, [
        [0, rgba(MOLTEN, 0.55)],
        [0.25, rgba(MOLTEN, 0.22)],
        [1, rgba(MOLTEN, 0)],
    ])
    ctx.fillRect(spot.x - 90, top, 180, Math.min(90, h - top))
    for (let i = 0; i < 46; i++) {
        const down = rng()
        const half = (4 + rng() * 14) * (0.5 + down)
        const x = spot.x + (rng() - 0.5) * (24 + down * 60)
        const y = top + 2 + down * (h - top)
        const color = rgba('#ffc27a', 0.5 * (1 - down * 0.7))
        if (breeze && clear(map, x - half - 4, y, x + half + 4, y + 1)) {
            const density = ctx.getTransform().a
            const art = createArt(half * 2, 1, density)
            rect(art.ctx, color, 0, 0, half * 2, 0.8)
            breeze.push({
                kind: 'ripple',
                canvas: art.canvas,
                x,
                y: y + 0.5,
                pin: 0.5,
                density,
                depth: 0.6,
            })
        } else rect(ctx, color, x - half, y, half * 2, 0.8)
    }
    for (let i = 0; i < w / 9; i++)
        rect(
            ctx,
            rgba('#7cc4c8', 0.08 + rng() * 0.12),
            rng() * w,
            top + 2 + rng() * (h - top),
            8 + rng() * 26,
            0.7,
        )
}

function ring(ctx: Ctx, color: string, r: number, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
}
