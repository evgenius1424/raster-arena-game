import { blankCanvas, disc, radial, rgba } from '../canvas'
import type { Rng } from '../../core/random'
import type { Point } from '../types'
import { fbm, smooth } from './noise'
import type { Ctx } from './draw'

const TOP = [24, 24, 52] as const
const MIDDLE = [66, 40, 74] as const
const LOW = [156, 84, 74] as const

export interface Moon extends Point {
    r: number
}

export function paintSky(
    ctx: Ctx,
    w: number,
    h: number,
    moon: Moon,
    crater: Point & { size: number },
    rng: Rng,
) {
    const sharp = Math.min(1, Math.sqrt(260000 / (w * h)))
    const [cols, rows] = [Math.round(w * sharp), Math.round(h * sharp)]
    const canvas = blankCanvas(cols, rows)
    const c = canvas.getContext('2d')!
    const image = c.createImageData(cols, rows)
    const drift = rng() * 90
    for (let row = 0, at = 0; row < rows; row++)
        for (let col = 0; col < cols; col++, at += 4) {
            const [x, y] = [col / sharp, row / sharp]
            const t = y / h
            const near = Math.hypot(x - moon.x, y - moon.y) / moon.r
            const halo = 0.5 / (1 + near * near * 0.32)
            const cloud = clouds(x, y, t, drift)
            const [smoke, heat] = plume(x, y, crater)
            const warm = Math.exp(
                -(Math.hypot(x - crater.x, (y - crater.y) * 1.15) / (crater.size * 0.36)),
            )
            for (let i = 0; i < 3; i++) {
                const base =
                    t < 0.55
                        ? TOP[i]! + (MIDDLE[i]! - TOP[i]!) * smooth(0, 0.55, t)
                        : MIDDLE[i]! + (LOW[i]! - MIDDLE[i]!) * smooth(0.55, 1, t)
                const pale = [214, 190, 176][i]!
                const air = base + pale * halo * 0.4 + [190, 78, 34][i]! * warm * 0.62
                const lit = [92, 66, 82][i]! * (0.62 + t * 0.4) + pale * halo * 0.9
                const sky = air + (lit - air) * cloud
                const soot = [70, 48, 62][i]! + [240, 112, 46][i]! * heat + pale * halo * 0.3
                image.data[at + i] = sky + (soot - sky) * smoke
            }
            image.data[at + 3] = 255
        }
    c.putImageData(image, 0, 0)
    stars(ctx, canvas, w, h, moon, rng)
    paintMoon(ctx, moon)
}

function clouds(x: number, y: number, t: number, drift: number) {
    const [u, v] = [x / 170 + drift, (y / 34) * (1 + t * 0.9)]
    const wisp = fbm(u + fbm(u * 1.7, v * 0.6, 2) * 0.8, v, 5)
    return smooth(0.52, 0.8, wisp) * (0.35 + smooth(0.1, 0.8, t) * 0.4)
}

function plume(x: number, y: number, { x: cx, y: cy, size }: Point & { size: number }) {
    const up = (cy + size * 0.01 - y) / size
    if (up < 0 || up > 0.72) return [0, 0] as const
    const lean = up ** 1.45 * 0.62 + Math.sin(up * 9) * 0.014
    const across = (x - cx) / size - lean
    const wide = 0.026 + up * 0.2
    if (Math.abs(across) > wide * 1.9) return [0, 0] as const
    const [u, v] = [(x / size) * 9 - up * 4, up * 11]
    const puff = fbm(u + fbm(u * 1.6, v * 1.6, 3) * 1.5, v, 5)
    const body = 1 - Math.abs(across) / wide
    const smoke = smooth(0.1, 0.72, body * 0.75 + (puff - 0.5) * 1.7) * smooth(0.72, 0.2, up)
    return [smoke * 0.88, Math.exp(-up * 15) * (0.5 + puff * 0.6)] as const
}

function stars(ctx: Ctx, sky: HTMLCanvasElement, w: number, h: number, moon: Moon, rng: Rng) {
    ctx.save()
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(sky, 0, 0, w, h)
    for (let i = 0; i < w / 4.6; i++) {
        const [x, y] = [rng() * w, rng() ** 1.7 * h * 0.62]
        const clear = Math.min(1, Math.hypot(x - moon.x, y - moon.y) / (moon.r * 5))
        const big = rng() < 0.05
        const tone = ['#fff4dc', '#dfe6ff', '#ffdcb8'][i % 3]!
        disc(
            ctx,
            rgba(tone, (big ? 0.8 : 0.16 + rng() * 0.4) * clear),
            x,
            y,
            big ? 0.7 : 0.24 + rng() * 0.3,
        )
    }
    ctx.restore()
}

function paintMoon(ctx: Ctx, { x, y, r }: Moon) {
    ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.34, r * 1.5, [
        [0, '#fff6dd'],
        [0.55, '#f0dcb4'],
        [1, '#b98f74'],
    ])
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (const [px, py, size, deep] of [
        [-0.38, -0.3, 0.27, 0.2],
        [0.2, -0.46, 0.2, 0.17],
        [0.44, -0.04, 0.24, 0.2],
        [-0.12, 0.16, 0.2, 0.14],
        [-0.52, 0.34, 0.17, 0.13],
        [0.24, 0.5, 0.22, 0.18],
        [0.02, -0.14, 0.09, 0.12],
    ] as const) {
        const [cx, cy, reach] = [x + px * r, y + py * r, size * r * 1.3]
        ctx.fillStyle = radial(ctx, cx, cy, reach, [
            [0, rgba('#8d5e50', deep * 1.5)],
            [0.66, rgba('#8d5e50', deep * 1.2)],
            [1, rgba('#8d5e50', 0)],
        ])
        ctx.fillRect(cx - reach, cy - reach, reach * 2, reach * 2)
    }
    ctx.restore()
}
