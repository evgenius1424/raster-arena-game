import type { Rng } from '../../core/random'
import { createArt, disc, fill, radial, rect, rgba, shade, vGradient } from '../canvas'
import { clearSpot } from '../scenery'
import type { BreezeArt, MapGrid } from '../types'
import { circle, line, type Ctx } from './draw'

interface Hill {
    base: number
    peak: number
    from: number
    to: number
    color: string
    foot: string
    lights: number
    scale: number
}

type Slope = (at: number, t: number) => readonly [number, number]

const FINGERS = [
    [-0.93, 0.17, 0.07],
    [-0.76, 0.27, 0.08],
    [-0.57, 0.15, 0.07],
    [-0.38, 0.33, 0.08],
    [-0.2, 0.2, 0.07],
    [0, 0.44, 0.09],
    [0.2, 0.18, 0.07],
    [0.38, 0.28, 0.08],
    [0.57, 0.37, 0.08],
    [0.75, 0.16, 0.07],
    [0.92, 0.25, 0.07],
] as const
const SEA = 0.79
const HAZE = '#a9523a'

export function paintBay(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, breeze?: BreezeArt[]) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#2a0f1c'],
        [0.22, '#431523'],
        [0.46, '#6d2529'],
        [0.68, '#964031'],
        [SEA, '#b0593b'],
        [1, '#b0593b'],
    ])
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < w / 7; i++)
        disc(
            ctx,
            rgba('#ffe2b8', 0.1 + rng() * 0.32),
            rng() * w,
            rng() ** 1.6 * h * 0.42,
            0.25 + rng() * 0.5,
        )
    const moon = clearSpot(map, 0.72, 0.3)
    pizzaMoon(ctx, moon.x, moon.y, moon.r * 0.7)
    clouds(ctx, w, h, rng)
    vesuvius(ctx, map, rng, depth, breeze)
    sea(ctx, map, rng, moon.x)
}

export function paintTown(ctx: Ctx, map: MapGrid, rng: Rng) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const size = Math.min(h, 640)
    hill(
        ctx,
        {
            base: h * 0.9,
            peak: size * 0.22,
            from: -w * 0.12,
            to: w * 0.44,
            color: '#552a2f',
            foot: '#824438',
            lights: 0.09,
            scale: 0.8,
        },
        rng,
    )
    hill(
        ctx,
        {
            base: h * 0.93,
            peak: size * 0.17,
            from: w * 0.62,
            to: w * 1.14,
            color: '#4c252b',
            foot: '#743c34',
            lights: 0.1,
            scale: 0.85,
        },
        rng,
    )
    pine(ctx, w * 0.1, h * 0.955, size * 0.27, '#2b3a33')
    pine(ctx, w * 0.915, h * 0.95, size * 0.3, '#2b3a33')
    pine(ctx, w * 0.835, h * 0.96, size * 0.2, '#33423a')
}

function pizzaMoon(ctx: Ctx, x: number, y: number, r: number) {
    ctx.save()
    ctx.globalAlpha = 0.62
    ctx.fillStyle = radial(ctx, x, y, r * 3.6, [
        [0, rgba('#ffcf8a', 0.42)],
        [0.32, rgba('#f6a45e', 0.2)],
        [1, rgba('#f6a45e', 0)],
    ])
    ctx.fillRect(x - r * 3.6, y - r * 3.6, r * 7.2, r * 7.2)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.5)
    const slice = (reach: number) =>
        `M0 0L${Math.cos(0.12) * reach} ${Math.sin(0.12) * reach}A${reach} ${reach} 0 1 1 ${Math.cos(-0.62) * reach} ${Math.sin(-0.62) * reach}Z`
    const paint = (reach: number) => {
        ctx.fillStyle = radial(ctx, -r * 0.2, -r * 0.3, r * 1.3, [
            [0, '#ffe3ac'],
            [0.7, '#efbd7c'],
            [1, '#c98350'],
        ])
        ctx.fill(new Path2D(slice(reach)))
    }
    paint(r)
    line(ctx, '#c27a45', slice(r * 0.965), r * 0.07)
    line(ctx, '#f8d596', slice(r * 0.985), r * 0.035)
    ctx.save()
    ctx.clip(new Path2D(slice(r * 0.9)))
    line(ctx, '#d8955a70', circle(0, 0, r * 0.86), r * 0.09)
    for (const [a, reach, size] of [
        [1.0, 0.56, 0.17],
        [2.0, 0.6, 0.14],
        [2.9, 0.42, 0.18],
        [3.9, 0.62, 0.16],
        [4.8, 0.5, 0.14],
        [1.8, 0.2, 0.1],
    ] as const) {
        const [px, py] = [Math.cos(a) * r * reach, Math.sin(a) * r * reach]
        disc(ctx, '#d58a54', px, py, r * size)
        disc(ctx, '#df9c64', px - r * 0.02, py - r * 0.02, r * size * 0.8)
    }
    for (const a of [0.86, 1.6, 2.34, 3.08, 3.82, 4.56, 5.3])
        line(ctx, '#c47f4c80', `M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}`, r * 0.018)
    ctx.restore()
    ctx.save()
    ctx.rotate(-0.25)
    ctx.translate(r * 0.34, 0)
    ctx.fillStyle = '#efbd7c'
    const cut = `M0 0L${Math.cos(-0.35) * r} ${Math.sin(-0.35) * r}A${r} ${r} 0 0 1 ${Math.cos(0.35) * r} ${Math.sin(0.35) * r}Z`
    ctx.fill(new Path2D(cut))
    line(
        ctx,
        '#c27a45',
        `M${Math.cos(-0.35) * r * 0.97} ${Math.sin(-0.35) * r * 0.97}A${r * 0.97} ${r * 0.97} 0 0 1 ${Math.cos(0.35) * r * 0.97} ${Math.sin(0.35) * r * 0.97}`,
        r * 0.08,
    )
    disc(ctx, '#d58a54', r * 0.62, 0, r * 0.14)
    ctx.restore()
    for (const [a, b, sag] of [
        [0.3, 0.3, 0.05],
        [0.52, 0.5, 0.09],
        [0.72, 0.72, 0.04],
    ] as const) {
        const p = [Math.cos(0.12) * r * a, Math.sin(0.12) * r * a]
        const q = [
            Math.cos(0.1) * r * b + r * 0.33 * Math.cos(-0.25),
            Math.sin(0.1) * r * b - r * 0.08 + r * 0.02,
        ]
        line(
            ctx,
            '#f8dca4',
            `M${p[0]} ${p[1]}Q${(p[0]! + q[0]!) / 2} ${(p[1]! + q[1]!) / 2 + r * sag} ${q[0]} ${q[1]}`,
            r * 0.028,
        )
    }
    ctx.restore()
    ctx.restore()
}

function clouds(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < 15; i++) {
        const t = i / 15
        const y = h * (0.1 + t * 0.62) + rng() * 14
        const long = w * (0.08 + rng() * 0.16)
        const x = rng() * w
        const color = t > 0.55 ? '#e39a66' : '#a84c4a'
        for (let k = 0; k < 7; k++) {
            const reach = long * (0.35 + rng() * 0.4)
            ctx.save()
            ctx.translate(x + (rng() - 0.5) * long * 1.3, y + (rng() - 0.5) * 5)
            ctx.scale(1, 0.045 + rng() * 0.05)
            ctx.fillStyle = radial(ctx, 0, 0, reach, [
                [0, rgba(color, 0.2)],
                [0.6, rgba(color, 0.1)],
                [1, rgba(color, 0)],
            ])
            ctx.fillRect(-reach, -reach, reach * 2, reach * 2)
            ctx.restore()
        }
    }
}

function vesuvius(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, breeze?: BreezeArt[]) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const size = Math.min(h, 760)
    const foot = h * SEA + 2
    const x = w * 0.42
    const top = foot - size * 0.35
    const wide = Math.min(w * 0.58, size * 0.78)
    const lip = size * 0.042
    ctx.fillStyle = radial(ctx, x, top, size * 0.3, [
        [0, rgba('#ffa850', 0.5)],
        [0.3, rgba('#ee7a3c', 0.2)],
        [1, rgba('#ee7a3c', 0)],
    ])
    ctx.fillRect(x - size * 0.3, top - size * 0.3, size * 0.6, size * 0.6)
    plume(ctx, x, top, size, rng, depth, map, breeze)
    const ridge = `M${x} ${foot}C${x + wide * 0.16} ${foot - size * 0.2} ${x + wide * 0.24} ${foot - size * 0.25} ${x + wide * 0.36} ${foot - size * 0.215}C${x + wide * 0.62} ${foot - size * 0.15} ${x + wide * 0.86} ${foot - size * 0.035} ${x + wide * 1.3} ${foot}Z`
    ctx.fillStyle = vGradient(ctx, foot - size * 0.25, foot, [
        [0, '#672a2c'],
        [1, '#9b4b38'],
    ])
    ctx.fill(new Path2D(ridge))
    const slope = (at: number, t: number) => {
        const u = 1 - t
        const half =
            u ** 3 * lip + 3 * u * u * t * wide * 0.15 + 3 * u * t * t * wide * 0.42 + t ** 3 * wide
        const y =
            u ** 3 * top +
            3 * u * u * t * (top + size * 0.14) +
            3 * u * t * t * (foot - size * 0.05) +
            t ** 3 * foot
        return [x + at * half, y] as const
    }
    const flow = (at: number, from: number, to: number, wander: number, steps = 14) => {
        const phase = rng() * 6
        let path = ''
        for (let i = 0; i <= steps; i++) {
            const k = i / steps
            const [px, py] = slope(
                at + Math.sin(phase + k * 6) * wander * k,
                from + (to - from) * k,
            )
            path += `${i ? 'L' : 'M'}${px} ${py}`
        }
        return path
    }
    const cone = `${flow(-1, 0, 1, 0)}L${flow(1, 0, 1, 0).split('L').reverse().join('L').replace('M', '')}Z`
    ctx.fillStyle = vGradient(ctx, top, foot, [
        [0, '#3d141e'],
        [0.45, '#5b2428'],
        [1, '#96493a'],
    ])
    ctx.fill(new Path2D(cone))
    ctx.save()
    ctx.clip(new Path2D(cone))
    for (let i = 0; i < 46; i++) {
        const at = (rng() * 2 - 1) * 0.96
        const from = rng() * 0.3
        line(
            ctx,
            rgba(at > 0.1 ? '#c9704a' : i % 2 ? '#2c0e18' : '#a4503d', 0.2),
            flow(at, from, from + 0.2 + rng() * 0.45, 0.05),
            0.6 + rng() * 1.5,
        )
    }
    mantle(ctx, slope, size)
    ctx.restore()
    ctx.fillStyle = vGradient(ctx, foot - size * 0.15, foot, [
        [0, rgba(HAZE, 0)],
        [1, rgba('#b3603f', 0.8)],
    ])
    ctx.fillRect(0, foot - size * 0.15, w, size * 0.15)
}

function mantle(ctx: Ctx, slope: Slope, size: number) {
    const shape = (inset: number) => {
        const spots = FINGERS.flatMap(([at, reach, half]) => [
            [at - half * 1.5, 0.07 - inset],
            [at - half + inset, reach * 0.55],
            [at - half * 0.8 + inset, reach - inset * 2],
            [at, reach + 0.018 - inset * 2.4],
            [at + half * 0.8 - inset, reach - inset * 2],
            [at + half - inset, reach * 0.55],
        ])
        const points = spots.map(([at, t]) => slope(at!, t!))
        const [lx, ly] = slope(-1.2, 0)
        let path = `M${lx} ${ly - 3}`
        points.forEach(([x, y], i) => {
            const [nx, ny] = points[i + 1] ?? slope(1.2, 0.05)
            path += `Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}`
        })
        const [rx, ry] = slope(1.2, 0)
        return `${path}L${rx} ${ry - 3}Z`
    }
    ctx.save()
    ctx.translate(size * 0.004, size * 0.008)
    fill(ctx, '#2c0e1880', shape(0))
    ctx.restore()
    const [, top] = slope(0, 0)
    fill(ctx, '#7c3a28', shape(-0.004))
    ctx.fillStyle = vGradient(ctx, top, slope(0, 0.44)[1], [
        [0, '#e6ab68'],
        [0.4, '#cd8549'],
        [1, '#a85c38'],
    ])
    ctx.fill(new Path2D(shape(0.006)))
    for (const [at, reach, half] of FINGERS) {
        const [x0, y0] = slope(at - half * 0.35, reach * 0.4)
        const [x1, y1] = slope(at - half * 0.35, reach * 0.9)
        line(ctx, '#f0bd80a0', `M${x0} ${y0}L${x1} ${y1}`, size * 0.003)
    }
}

function plume(
    ctx: Ctx,
    x: number,
    top: number,
    size: number,
    rng: Rng,
    depth: number,
    map: MapGrid,
    breeze?: BreezeArt[],
) {
    for (let i = 0; i < 24; i++) {
        const t = i / 23
        const r = size * (0.018 + t * 0.075)
        const px = x - t ** 1.5 * size * 0.3 + (rng() - 0.5) * r * 0.9
        const py = top - t * size * 0.27 + (rng() - 0.5) * r * 0.6
        ctx.fillStyle = radial(ctx, px, py, r, [
            [0, rgba(t < 0.25 ? '#e9905a' : '#a3504a', 0.34 * (1 - t * 0.75))],
            [1, rgba('#a3504a', 0)],
        ])
        ctx.fillRect(px - r, py - r, r * 2, r * 2)
    }
    if (!breeze) return
    const { a: density } = ctx.getTransform()
    const [width, height] = [size * 0.075, size * 0.17]
    if (!isOpen(map, x - width, top - height, x + width, top)) return
    const art = createArt(width, height, density)
    for (let i = 0; i < 14; i++) {
        const t = i / 13
        const r = width * (0.16 + 0.3 * t)
        const [px, py] = [width / 2 + Math.sin(i * 1.3) * t * 3, height * (0.96 - t * 0.78)]
        art.ctx.fillStyle = radial(art.ctx, px, py, r, [
            [0, rgba('#f0b483', 0.3 * (1 - t))],
            [1, rgba('#d98a68', 0)],
        ])
        art.ctx.fillRect(px - r, py - r, r * 2, r * 2)
    }
    breeze.push({ kind: 'smoke', canvas: art.canvas, x, y: top, pin: height, density, depth })
}

function sea(ctx: Ctx, map: MapGrid, rng: Rng, glint: number) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const top = h * SEA
    ctx.fillStyle = vGradient(ctx, top, h, [
        [0, '#7d5047'],
        [0.12, '#4c4a49'],
        [0.5, '#283a3e'],
        [1, '#182a31'],
    ])
    ctx.fillRect(0, top, w, h - top)
    line(ctx, '#e59a68a0', `M0 ${top}H${w}`, 0.7)
    for (const [at, spread, color] of [
        [glint, 30, '#ffd59a'],
        [w * 0.4, 42, '#f2a35c'],
    ] as const)
        for (let i = 0; i < 26; i++) {
            const y = top + 1.5 + ((h * 0.13 * i) / 26) * (1 + rng() * 0.2)
            const wide = (4 + rng() * spread) * (0.4 + i / 30)
            rect(
                ctx,
                rgba(color, 0.36 * (1 - i / 30)),
                at - wide / 2 + rng() * 12 - 6,
                y,
                wide,
                0.7,
            )
        }
    for (let i = 0; i < w / 9; i++)
        rect(
            ctx,
            rgba('#d99a7a', 0.08 + rng() * 0.14),
            rng() * w,
            top + 3 + rng() * (h - top) * 0.6,
            4 + rng() * 16,
            0.6,
        )
    for (const [at, size] of [
        [0.17, 7],
        [0.55, 9],
        [0.71, 6],
    ] as const)
        boat(ctx, w * at, top + size * 0.6, size)
}

function boat(ctx: Ctx, x: number, y: number, size: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    fill(ctx, '#4c1d24', 'M-1.3 0H1.4Q1.1 .55 .7 .55H-.8Q-1.2 .4 -1.3 0Z')
    fill(ctx, '#e2a765', 'M-.9 -.18Q-.1 -1.5 0 -3.2Q.8 -1.7 1.2 -.18Q.1 -.4 -.9 -.18Z')
    fill(ctx, '#b9663c', 'M-.9 -.18Q.1 -.4 1.2 -.18L1.12 -.42Q.1 -.64 -.8 -.42Z')
    for (const [dx, dy] of [
        [0.05, -1.7],
        [0.5, -1],
        [-0.25, -0.95],
    ] as const)
        disc(ctx, '#b9543a', dx, dy, 0.2)
    ctx.restore()
}

function hill(ctx: Ctx, { base, peak, from, to, color, foot, lights, scale }: Hill, rng: Rng) {
    const width = to - from
    const rise = (x: number) => Math.max(0, Math.sin(((x - from) / width) * Math.PI)) ** 0.8 * peak
    const rows = 5
    for (let row = 0; row < rows; row++) {
        const t = row / (rows - 1)
        const tone = mix(color, foot, 0.5 - t * 0.5)
        for (let x = from + rng() * 8; x < to;) {
            const wide = (12 + rng() * 14) * scale
            const tall = (10 + rng() * 14) * scale
            const y = base - rise(x + wide / 2) * (1 - t * 0.86)
            house(
                ctx,
                x,
                y,
                wide,
                tall + peak * 0.25,
                shade(tone, rng() * 0.12 - 0.04),
                lights,
                rng,
            )
            x += wide * (0.86 + rng() * 0.3)
        }
        if (row === 1)
            church(
                ctx,
                from + width * 0.5,
                base - rise(from + width * 0.5) * 0.8,
                15 * scale,
                shade(tone, 0.07),
            )
    }
}

function house(
    ctx: Ctx,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    lights: number,
    rng: Rng,
) {
    const top = y - h * 0.4
    rect(ctx, color, x, top, w, h)
    rect(ctx, shade(color, -0.14), x + w * 0.7, top, w * 0.3, h)
    const roof = rng()
    if (roof < 0.55) {
        fill(
            ctx,
            '#7c3a2e',
            `M${x - 0.8} ${top}L${x + w * 0.24} ${top - w * 0.17}H${x + w * 0.76}L${x + w + 0.8} ${top}Z`,
        )
        line(ctx, '#a35a40', `M${x + w * 0.24} ${top - w * 0.17}H${x + w * 0.76}`, 0.5)
    } else {
        rect(ctx, shade(color, 0.14), x - 0.5, top - 0.8, w + 1, 1)
        if (roof > 0.8) rect(ctx, shade(color, -0.1), x + w * 0.2, top - 4, 4, 3.4)
    }
    for (let wy = top + 3; wy < top + h * 0.62; wy += 5.4)
        for (let wx = x + 2.4; wx < x + w - 2.4; wx += 4.6) {
            const lit = rng() < lights
            rect(ctx, lit ? '#e09a58' : shade(color, -0.2), wx, wy, 1.2, 2)
        }
}

function church(ctx: Ctx, x: number, y: number, r: number, color: string) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r, r)
    const dark = shade(color, -0.24)
    rect(ctx, color, -1, -1.5, 2, 2)
    rect(ctx, color, -0.72, -2.06, 1.44, 0.6)
    for (let i = 0; i < 5; i++) rect(ctx, dark, -0.56 + i * 0.26, -1.95, 0.11, 0.4)
    fill(ctx, '#7c5a3c', 'M-.76 -2.06Q-.74 -3 0 -3.08Q.74 -3 .76 -2.06Z')
    line(ctx, '#c08a54', 'M-.4 -2.1Q-.4 -2.8 0 -3.04M.4 -2.1Q.4 -2.8 0 -3.04M0 -2.1V-3', 0.06)
    rect(ctx, color, -0.13, -3.36, 0.26, 0.32)
    line(ctx, '#e2a765', 'M0 -3.4V-3.76M-.1 -3.62H.1', 0.06)
    rect(ctx, color, 1.15, -2.9, 0.5, 3)
    fill(ctx, '#8f3f2c', 'M1.06 -2.9L1.4 -3.5L1.74 -2.9Z')
    rect(ctx, '#eba55c', 1.29, -2.62, 0.22, 0.4)
    ctx.restore()
}

function pine(ctx: Ctx, x: number, y: number, size: number, color: string) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    line(
        ctx,
        '#2c1d20',
        'M0 .1Q.03 -.4 -.02 -.76M-.01 -.52Q-.1 -.64 -.27 -.76M0 -.56Q.1 -.66 .28 -.78M-.12 -.66Q-.16 -.74 -.14 -.82M.1 -.65Q.14 -.74 .12 -.82',
        0.03,
    )
    const puffs = 58
    for (let i = 0; i < puffs; i++) {
        const t = (i * 0.618) % 1
        const across = (t * 2 - 1) * 0.42
        const lift = (1 - (across / 0.46) ** 2) * 0.13
        const layer = i / puffs
        const r = 0.05 + ((i * 7) % 5) * 0.009
        ctx.fillStyle = layer < 0.45 ? shade(color, -0.3) : layer < 0.8 ? color : shade(color, 0.12)
        ctx.beginPath()
        ctx.ellipse(across, -0.78 - lift * (0.1 + layer), r * 1.25, r * 0.62, 0, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.restore()
}

function mix(a: string, b: string, t: number) {
    const [p, q] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)]
    const channel = (at: number) => Math.round(((p >> at) & 255) * (1 - t) + ((q >> at) & 255) * t)
    return `#${((1 << 24) | (channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).slice(1)}`
}

function isOpen({ solid, tileW, tileH }: MapGrid, x0: number, y0: number, x1: number, y1: number) {
    for (let row = Math.floor(y0 / tileH); row <= Math.floor(y1 / tileH); row++)
        for (let col = Math.floor(x0 / tileW); col <= Math.floor(x1 / tileW); col++)
            if (solid(col, row)) return false
    return true
}
