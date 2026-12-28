import { createArt, disc, fill, rect, shade, vGradient } from '../canvas'
import { surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { BreezeArt, MapGrid } from '../types'
import { band, stroke, type Ctx } from './ornament'

type Random = () => number

export function masonry(c: Ctx, map: MapGrid, r: Random, density: number, breeze?: BreezeArt[]) {
    const { tileW: w, tileH: h, cols, rows } = map
    for (let row = 0; row < rows; row++) {
        for (let i = 0; i < cols; i++) {
            if (!map.solid(i, row)) continue
            const start = i * w
            while (i + 1 < cols && map.solid(i + 1, row)) i++
            const end = (i + 1) * w,
                y = row * h
            rect(c, '#241822', start, y, end - start, h)
            for (let j = 0; j < 2; j++) {
                let x = start
                while (x < end) {
                    const width = end - x < 26 ? end - x : Math.floor(10 + r() * 14)
                    stone(c, x, y + (j * h) / 2, width, h / 2, r)
                    x += width
                }
            }
        }
    }
    for (const { row, from, to } of surfaces(map).floors) {
        if (to - from < 1 || row + 2 >= rows) continue
        for (let i = from; i <= to; i++) {
            if (
                i === 0 ||
                i === cols - 1 ||
                !map.solid(i, row + 1) ||
                map.team(i, row) !== 'neutral' ||
                map.team(i, row + 1) !== 'neutral'
            )
                continue
            if (r() < 0.64) niche(c, (i + 0.5) * w, row * h + 4)
        }
    }
    for (const { row, from, to } of surfaces(map).supports) {
        const y = (row + 1) * h
        for (const s of [1, -1]) corbel(c, s === 1 ? from * w + 2 : (to + 1) * w - 2, y, s)
    }
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (
            row > 0 &&
            to > from &&
            r() < 0.52 &&
            !map.solid(from, row + 2) &&
            !map.reserved?.(from, row + 1)
        )
            creeper(c, (from + 0.38) * w, (row + 1) * h, r, density, breeze)
    }
    paintPlatforms(c, map, 'folklore', {
        madder: (ctx: Ctx, width: number, height: number) => band(ctx, width, height, '#743022'),
        malachite: (ctx: Ctx, width: number, height: number) => band(ctx, width, height, '#205052'),
        walnut: (ctx: Ctx, width: number, height: number) => band(ctx, width, height, '#673c22'),
    })
    for (const { row, from, to } of surfaces(map).floors) {
        const x = from * w,
            y = row * h,
            width = (to + 1 - from) * w
        rect(c, '#472922', x, y, width, 2)
        rect(c, '#ebc484', x, y, width, 1)
        rect(c, '#a46b3c', x, y + 1, width, 0.55)
        for (let a = x + 4; a < x + width - 4; a += 10 + r() * 34) {
            const size = 2 + r() * 6
            for (let j = -size; j < size; j += 0.65) {
                const base = a + j,
                    t = (1 - Math.abs(j / size)) * r()
                disc(c, r() < 0.5 ? '#5c5b32' : '#86803d', base, y + 0.4, t * 2 + 0.3)
                fill(
                    c,
                    r() < 0.5 ? '#a69849' : '#6d733c',
                    `M${base - 0.6} ${y}q0 ${-t * 3} ${j * 0.55} ${-t * 7}q0 ${t * 3} ${1 - j * 0.55} ${t * 7}`,
                )
            }
        }
    }
}

function stone(c: Ctx, x: number, y: number, w: number, h: number, r: Random) {
    const tone = shade(r() < 0.24 ? '#765449' : '#786456', r() * 0.23 - 0.13)
    c.save()
    c.translate(x, y)
    const cut = 0.8 + r() * 1.7
    const d = `M.4 2L${cut} .4 L${w - 2} .5 L${w - 0.5} 1.6 V${h - 2}L${w - cut} ${h - 0.5}H1.5L.4 ${h - cut}Z`
    c.fillStyle = vGradient(c, 0, h, [
        [0, shade(tone, 0.32)],
        [0.24, tone],
        [0.76, shade(tone, -0.12)],
        [1, '#38232a'],
    ])
    c.fill(new Path2D(d))
    stroke(c, `M.8 ${h - 2}V2L${cut} .8H${w - 2}`, '#f8ce8977', 0.65)
    for (let i = 0; i < w; i++) {
        const a = 1 + r() * (w - 3),
            b = 1 + r() * (h - 2)
        rect(c, r() < 0.5 ? '#f7d8a32e' : '#210f1c47', a, b, r() * 1.6 + 0.15, 0.25 + r() * 0.62)
    }
    if (r() < 0.2) stroke(c, `M${w * 0.62} .6 l-2 2 1 .8 -2 2`, '#39212899', 0.45)
    c.restore()
}

function corbel(c: Ctx, x: number, y: number, s: number) {
    c.save()
    c.translate(x, y)
    c.scale(s, 1)
    const d = 'M0 0H19Q5 3 4 14L0 16Z'
    fill(c, '#432525', d)
    stroke(c, d, '#ad7747', 0.85)
    stroke(c, 'M2 12Q1 3 12 1 M3 6C7 3 3 1 2 4', '#ce924e', 0.65)
    for (const [a, b] of [
        [14, 6],
        [16, 4],
        [19, 2],
    ] as const)
        rect(c, '#bf8649', 2 - b / 2, a, b, 1.2)
    c.restore()
}

function creeper(c: Ctx, x: number, y: number, r: Random, density: number, breeze?: BreezeArt[]) {
    const length = 11 + r() * 17
    const height = Math.ceil(length) + 7
    const layers = ['rowan', 'leaf', 'berries'] as const
    const underside = createArt(18, height, density)
    underside.ctx.translate(9, 0)
    let hasBerries = false
    const art = layers.map(() => createArt(18, height, density))
    for (const { ctx } of art) ctx.translate(9, 0)
    stroke(art[0].ctx, `M0 0q-4 ${length * 0.35} 1 ${length}`, '#877543', 0.8)
    for (let i = 0; i < length; i += 2 + r() * 2) {
        const side = r() < 0.5 ? 1 : -1
        const ctx = art[side === 1 ? 0 : 1].ctx
        ctx.save()
        ctx.translate(-1, i)
        ctx.scale(side, 1)
        fill(ctx, side === 1 ? '#667244' : '#536339', 'M0 0Q5 -1 6 6Q1 5 0 0')
        fill(ctx, '#ad984f', 'M0 0Q3 1 6 6Q2 4 0 0')
        stroke(ctx, 'M1 1L4 2 M2 2L2 4', '#c7aa58', 0.45)
        ctx.restore()
        if (side < 0) fill(underside.ctx, '#ffd680', `M-1 ${i}q-5 -1 -6 6q2 -2 6 -6`)
        if (r() < 0.22) {
            hasBerries = true
            const berries = art[2].ctx
            stroke(berries, `M-1 ${i}l-1 3`, '#947344')
            disc(berries, '#a34227', -2, i + 3, 1.55)
            disc(berries, '#e69049', -2.4, i + 2.6, 0.51)
        }
    }
    layers.forEach((kind, i) => {
        if (kind === 'berries' && !hasBerries) return
        const { canvas } = art[i]
        if (breeze)
            breeze.push({
                kind,
                x,
                y,
                pin: 0,
                canvas,
                density,
                gold: kind === 'leaf' ? underside.canvas : undefined,
            })
        else c.drawImage(canvas, x - 9, y, 18, height)
    })
}

function niche(c: Ctx, x: number, y: number) {
    c.save()
    c.translate(x, y)
    const arch = 'M-6 24V10Q-6 5 0 1Q6 5 6 10V24Z'
    fill(c, '#301d22', arch)
    stroke(c, arch, '#25151c', 2.4)
    stroke(c, arch, '#b18757', 1)
    stroke(c, 'M-8 9Q-8 4 0 0Q8 4 8 9M-8 24H8', '#d4ad71', 0.75)
    for (const i of [-4, 1]) {
        fill(c, '#935039', `M${i} 21v-11l1.5 -3 1.5 3v11Z`)
        stroke(c, `M${i + 1} 19v-8`, '#dda551', 1)
    }
    stroke(c, 'M-5 14H5 M-5 18H5', '#45232a', 1)
    disc(c, '#ce975b', 0, 5, 1.1)
    c.restore()
}
