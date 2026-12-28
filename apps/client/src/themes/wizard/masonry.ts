import type { Rng } from '../../core/random'
import { createArt, disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { BreezeArt, LiveMap, MapGrid } from '../types'
import { flame, gem, leaf, line, type Ctx } from './draw'
import { W } from './palette'

const TONES = ['#7f8699', '#767d92', '#8a8c9c', '#6e7b8c', '#7b8a8e', '#8b8596']
const PANELS = [stainedWindow, potionShelf, runeStone, candleNiche]
const SPINES = ['#8c3b46', '#3c6b5a', '#3d5a94', '#a8763a', '#6a4a86', '#7d4a34', '#4b7b86']
const RUNES = [
    'M0 -3V3M0 -3L2 -1L0 1',
    'M-1.6 -3V3M1.6 -3V3M-1.6 -1L1.6 1',
    'M0 -3V3M-2 -1L0 -3L2 -1',
    'M-1.4 -3V3M-1.4 -2.6L1.8 -.8L-1.4 .8',
    'M-1.8 -3L1.8 3M1.8 -3L-1.8 3',
]
const FRAME = 24
const BAND = 13

export function paintMasonry(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const breeze = live ? (live.breeze = []) : undefined
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const start = col * w
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            const end = (col + 1) * w
            rect(ctx, W.mortar, start, row * h, end - start, h)
            for (const half of [0, h / 2])
                for (let x = start; x < end;) {
                    const width = end - x < 25 ? end - x : Math.floor(11 + rng() * 14)
                    stone(ctx, x, row * h + half, width, h / 2, rng)
                    x += width
                }
        }
    shadeMass(ctx, map)
    paintPanels(ctx, map, rng, density, breeze)
    paintArches(ctx, map)
    paintPlatforms(ctx, map, 'wizard', { root, moonsilver, books })
    paintTeams(ctx, map)
    paintMoss(ctx, map, rng, density, breeze)
    paintIvy(ctx, map, rng, density, breeze)
}

export function paintFrame(ctx: Ctx, w: number, h: number, density: number) {
    for (const [x, y, fw, fh] of [
        [0, 0, w, BAND],
        [0, h - BAND, w, BAND],
        [0, 0, FRAME, h],
        [w - FRAME, 0, FRAME, h],
    ] as const)
        rect(ctx, '#101c33', x, y, fw, fh)
    line(ctx, '#0a1224', `M${FRAME} ${BAND}H${w - FRAME}V${h - BAND}H${FRAME}Z`, 2)
    line(
        ctx,
        '#8fa9cc',
        `M${FRAME - 1.5} ${BAND - 1.5}H${w - FRAME + 1.5}V${h - BAND + 1.5}H${FRAME - 1.5}Z`,
        0.8,
    )
    line(ctx, '#5f7aa3', `M.8 .8H${w - 0.8}V${h - 0.8}H.8Z`, 1.2)
    for (const side of [0, 1]) {
        ctx.save()
        ctx.translate(side * w, 0)
        ctx.scale(side ? -1 : 1, 1)
        braid(ctx, h, 11.4, 6.6, 44, density)
        ctx.restore()
        ctx.save()
        ctx.translate(w, side * h)
        ctx.rotate(Math.PI / 2)
        if (side) ctx.scale(-1, 1)
        braid(ctx, w, 6.2, 3.2, 32, density)
        ctx.restore()
    }
    for (const sx of [0, 1])
        for (const sy of [0, 1]) {
            ctx.save()
            ctx.translate(sx * w, sy * h)
            ctx.scale(sx ? -1 : 1, sy ? -1 : 1)
            corner(ctx, density)
            ctx.restore()
        }
}

function stone(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng) {
    const tone = shade(TONES[Math.floor(rng() * TONES.length)]!, rng() * 0.16 - 0.14)
    ctx.save()
    ctx.translate(x, y)
    const cut = 0.8 + rng() * 1.6
    const shape = new Path2D(
        `M.4 ${cut}L${cut} .4H${w - 1.8}L${w - 0.5} 1.6V${h - 1.8}L${w - cut} ${h - 0.5}H1.4L.4 ${h - cut}Z`,
    )
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.28)],
        [0.25, tone],
        [0.75, shade(tone, -0.18)],
        [1, shade(tone, -0.48)],
    ])
    ctx.fill(shape)
    line(ctx, '#dfe9ff70', `M.9 ${h - 2}V${cut + 0.4}L${cut + 0.4} .9H${w - 2}`, 0.55)
    for (let i = 0; i < w * 0.7; i++)
        rect(
            ctx,
            rng() < 0.5 ? '#e4ecff24' : '#0c142b40',
            1 + rng() * (w - 3),
            1 + rng() * (h - 2.4),
            0.3 + rng() * 1.6,
            0.3 + rng() * 0.5,
        )
    if (rng() < 0.14) line(ctx, '#1a2340aa', `M${w * 0.6} .6l-1.8 2l1 1l-2 2.4`, 0.45)
    if (rng() < 0.12) disc(ctx, '#6f9a5c55', rng() * w, h - 1.4, 1.6)
    ctx.restore()
}

function shadeMass(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h, cols, rows } = map
    for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
            if (!map.solid(col, row)) continue
            let open = false
            for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++)
                for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++)
                    open ||= !map.solid(c, r)
            if (!open) rect(ctx, '#0c142a70', col * w, row * h, w, h)
        }
}

function paintPanels(ctx: Ctx, map: MapGrid, rng: Rng, density: number, breeze?: BreezeArt[]) {
    const { tileW: w, tileH: h, cols, rows } = map
    let next = Math.floor(rng() * PANELS.length)
    for (const { row, from, to } of surfaces(map).floors) {
        if (row + 2 >= rows) continue
        for (let col = Math.max(1, from); col <= Math.min(cols - 2, to); col++) {
            const plain = [0, 1].every(
                (r) => map.solid(col, row + r) && map.team(col, row + r) === 'neutral',
            )
            if (!plain || rng() > 0.46) continue
            ctx.save()
            const x = (col + 0.5) * w,
                y = (row + 1) * h + 1.6
            ctx.translate(x, y)
            PANELS[next++ % PANELS.length]!(ctx, density, breeze, x, y)
            ctx.restore()
            col++
        }
    }
}

function stainedWindow(ctx: Ctx) {
    const arch = 'M-8.4 11.6V-1Q-8 -8 0 -12Q8 -8 8.4 -1V11.6Z'
    fill(ctx, '#141d35', arch)
    ctx.save()
    ctx.clip(new Path2D(arch))
    ctx.fillStyle = vGradient(ctx, -12, 12, [
        [0, '#ffe7a6'],
        [0.5, '#f5b45a'],
        [1, '#b86238'],
    ])
    ctx.fillRect(-9, -12, 18, 24)
    fill(ctx, '#4f9c86', 'M-9 12V3Q-4 0 0 5Q4 0 9 3V12Z')
    fill(ctx, '#7a5bb0', 'M-9 -2L-3 -12H-9ZM9 -2L3 -12H9Z')
    disc(ctx, '#fff6d4', 0, -3, 2.9)
    line(ctx, '#2f6a5b', 'M0 11V1M0 4L-3.4 1M0 6L3.4 3', 1.1)
    line(ctx, '#141d35', 'M-4.2 12V-10M4.2 12V-10M-9 -.6H9M-9 5.6H9', 0.7)
    ctx.restore()
    line(ctx, '#1a2440', arch, 2.6)
    line(ctx, '#b3bfd6', arch, 1)
    line(ctx, '#d9e3f6', 'M-10 12.2H10', 1.4)
}

function potionShelf(ctx: Ctx) {
    fill(ctx, '#141b30', 'M-11 11V-8Q0 -14 11 -8V11Z')
    line(ctx, '#aab6cd', 'M-11 11V-8Q0 -14 11 -8V11Z', 0.9)
    for (const y of [-0.6, 10]) {
        rect(ctx, '#4c3325', -10.4, y, 20.8, 1.8)
        rect(ctx, '#a57649', -10.4, y, 20.8, 0.6)
    }
    for (const [x, y, color, wide] of [
        [-7, -0.6, '#e2657d', 2],
        [-1.6, -0.6, '#7fe0a8', 2.6],
        [4.4, -0.6, '#8fb9ff', 1.7],
        [8, -0.6, '#f0b65c', 1.5],
        [-7.4, 10, '#b48cf2', 2.4],
        [6.6, 10, '#6fd3e0', 2.6],
    ] as const) {
        disc(ctx, color, x, y - wide, wide)
        rect(ctx, shade(color, 0.3), x - 0.6, y - wide * 2 - 1.4, 1.2, 2)
        rect(ctx, '#8a6240', x - 0.8, y - wide * 2 - 2, 1.6, 0.9)
        disc(ctx, '#ffffffaa', x - wide * 0.35, y - wide * 1.3, wide * 0.24)
    }
    for (const [i, color] of ['#8c3b46', '#3c6b5a', '#a8763a'].entries())
        rect(ctx, color, -3.4 + i * 2.2, 4.4, 1.9, 5.6)
}

function runeStone(ctx: Ctx) {
    disc(ctx, '#1b2541', 0, 0, 11)
    ctx.fillStyle = radial(ctx, -3, -4, 15, [
        [0, '#a5b0c6'],
        [1, '#535d78'],
    ])
    ctx.beginPath()
    ctx.arc(0, 0, 10, 0, Math.PI * 2)
    ctx.fill()
    line(ctx, '#39435f', 'M7.4 0A7.4 7.4 0 1 1 -7.4 0A7.4 7.4 0 1 1 7.4 0Z', 0.8)
    ctx.fillStyle = radial(ctx, 0, 0, 8, [
        [0, '#9affd866'],
        [1, '#9affd800'],
    ])
    ctx.fillRect(-8, -8, 16, 16)
    line(ctx, '#a9ffe0', 'M0 5V-1M0 2L-3 -1M0 1L3 -2M0 -1Q-3.4 -3 0 -6Q3.4 -3 0 -1Z', 0.9)
    for (let i = 0; i < 8; i++) {
        ctx.save()
        ctx.rotate((i * Math.PI) / 4)
        ctx.translate(0, -8.7)
        ctx.scale(0.36, 0.36)
        line(ctx, '#d7e5ff', RUNES[i % RUNES.length]!, 1.4)
        ctx.restore()
    }
}

function candleNiche(
    ctx: Ctx,
    density: number,
    breeze: BreezeArt[] | undefined,
    cx: number,
    cy: number,
) {
    const arch = 'M-7.6 11V-3Q0 -14 7.6 -3V11Z'
    ctx.fillStyle = radial(ctx, 0, 2, 13, [
        [0, '#a8612f'],
        [0.6, '#4a2c33'],
        [1, '#1a1c33'],
    ])
    ctx.fill(new Path2D(arch))
    line(ctx, '#1a2440', arch, 2.2)
    line(ctx, '#aab6cd', arch, 0.9)
    if (breeze) {
        const warm = piece(breeze, 'warmth', cx, cy, 12, 12, density)
        warm.fillStyle = radial(warm, 6, 6, 6, [
            [0, '#ffb35a'],
            [1, '#ffb35a00'],
        ])
        warm.fillRect(0, 0, 12, 12)
    }
    for (const [x, tall] of [
        [-3.8, 6],
        [0.2, 9],
        [4, 4.6],
    ] as const) {
        rect(ctx, '#f3e6c6', x - 1.1, 11 - tall, 2.2, tall)
        rect(ctx, '#c7ad84', x + 0.3, 11 - tall, 0.8, tall)
        const wick = 10.8 - tall
        if (breeze)
            flame(piece(breeze, 'flame', cx + x, cy + wick, 16, 16, density), density, 8, 8, 3.6)
        else flame(ctx, density, x, wick, 3.6)
    }
}

function paintArches(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate((side === 1 ? from : to + 1) * w + side * 2, (row + 1) * h)
            ctx.scale(side, 1)
            fill(ctx, '#1d2946', 'M0 0H26Q8 3 5 18L2.6 22L0 18Z')
            line(ctx, '#b7c6de', 'M25 .8Q7 4 4.4 18', 1.3)
            line(ctx, '#7f92b4', 'M2 1Q12 3 9 8Q6 11 4 7Q4 4 7 5M1.6 3V18', 0.8)
            leaf(ctx, 13, 3.4, 4.6, 0.5, '#7fb08a')
            leaf(ctx, 4.4, 17, 5, 1.7, '#7fb08a')
            ctx.restore()
        }
}

function root(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#1d1a26', 0, 0, w, h)
    for (const [phase, y, thick, color] of [
        [0, 10.4, 5, '#5b4238'],
        [2.2, 6, 5.4, '#6f5141'],
        [4.1, 8.6, 4, '#86644d'],
    ] as const) {
        let path = `M-2 ${y}`
        for (let x = 0; x <= w + 4; x += 4) path += `L${x} ${y + 2.6 * Math.sin(x / 11 + phase)}`
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 1, w, h - 1.6)
        ctx.clip()
        line(ctx, '#251a1c', path, thick + 1.4)
        line(ctx, color, path, thick)
        ctx.translate(0, -thick * 0.26)
        line(ctx, shade(color, 0.32), path, 0.7)
        ctx.translate(0, thick * 0.5)
        line(ctx, shade(color, -0.3), path, 0.6)
        ctx.restore()
    }
    for (let x = 7; x < w - 4; x += 15) {
        leaf(ctx, x, h - 5, 5, 0.5 + ((x * 7) % 5) * 0.3, '#7fae5c')
        leaf(ctx, x + 3, 6, 4.4, 2.4 + ((x * 3) % 4) * 0.4, '#a3c96c')
    }
    for (let x = 14; x < w - 6; x += 30) {
        disc(ctx, '#ffe9a81f', x, 9.4, 5)
        disc(ctx, '#ffe6a0', x, 9.4, 1.2)
    }
}

function moonsilver(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#dfeaf8'],
        [0.35, '#9db2d0'],
        [1, '#4a5f86'],
    ])
    ctx.fillRect(0, 1, w, h - 1.6)
    rect(ctx, '#142545', 2, 4.2, w - 4, h - 7.4)
    const count = Math.max(1, Math.round(w / 32))
    for (let i = 0; i < count; i++) {
        ctx.save()
        ctx.translate(((i + 0.5) * w) / count, 8.6)
        for (const side of [-1, 1]) {
            ctx.save()
            ctx.scale(side, 1)
            line(ctx, '#bcd0ec', 'M3 0Q7 -5 11 -1Q13 3 9.4 2.6Q8 1 10 .2M3 0Q8 4.6 15.6 0', 0.8)
            fill(ctx, '#8fc8b4', 'M4 0Q6.6 -3.4 9 -2.4Q7 .2 4 0Z')
            ctx.restore()
        }
        fill(ctx, '#dbe8fb', 'M0 -4L3 0L0 4L-3 0Z')
        fill(ctx, '#58c9ae', 'M0 -2.6L1.9 0L0 2.6L-1.9 0Z')
        rect(ctx, '#dffff4', -0.7, -1, 0.9, 0.9)
        ctx.restore()
    }
}

function books(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#2a1c1c', 0, 0, w, h)
    rect(ctx, '#171120', 3, 3, w - 6, h - 5.6)
    let x = 3.4
    for (let i = 0; x < w - 5; i++) {
        const width = Math.min(w - 3.4 - x, 2.6 + ((i * 7) % 4) * 0.7)
        const color = SPINES[(i * 5 + (i >> 2)) % SPINES.length]!
        const drop = (i * 3) % 4 ? 0 : 1.4
        const tall = h - 6 - drop
        ctx.fillStyle = hGradient(ctx, x, x + width, [
            [0, shade(color, 0.22)],
            [0.5, color],
            [1, shade(color, -0.45)],
        ])
        ctx.fillRect(x, 3.4 + drop, width - 0.3, tall)
        rect(ctx, '#efd08a', x + 0.4, 5 + drop, width - 1.1, 0.6)
        rect(ctx, '#efd08a', x + 0.4, h - 5, width - 1.1, 0.6)
        x += width
    }
    for (const [y, tall] of [
        [1, 2.2],
        [h - 2.8, 2.2],
    ] as const) {
        rect(ctx, '#7c5238', 0, y, w, tall)
        rect(ctx, '#bb8657', 0, y, w, 0.7)
    }
    for (const at of [0, w - 3.4]) {
        rect(ctx, '#7c5238', at, 1, 3.4, h - 1.6)
        rect(ctx, '#bb8657', at + 0.4, 1, 0.7, h - 1.6)
    }
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            const team = map.solid(col, row) && map.team(col, row)
            if (team !== 'red' && team !== 'blue') continue
            const color = team === 'red' ? W.teamRed : W.teamBlue
            const [x, y] = [col * w, row * h]
            ctx.fillStyle = vGradient(ctx, y, y + h, [
                [0, shade(color, -0.1)],
                [1, shade(color, -0.55)],
            ])
            ctx.fillRect(x, y + 2, w, h - 3)
            line(ctx, shade(color, 0.5), `M${x + 1} ${y + 4.4}H${x + w - 1}`, 0.7)
            ctx.save()
            ctx.translate(x + w / 2, y + 9.6)
            line(ctx, shade(color, 0.65), RUNES[(col + row) % RUNES.length]!, 1.1)
            ctx.restore()
        }
}

function piece(
    list: BreezeArt[],
    kind: BreezeArt['kind'],
    x: number,
    y: number,
    width: number,
    height: number,
    density: number,
) {
    const { canvas, ctx } = createArt(width, height, density)
    const pin = kind === 'grass' || kind === 'blades' ? height - 1 : kind === 'ivy' ? 1 : height / 2
    list.push({ kind, x, y, canvas, density, pin })
    return ctx
}

function tuft(
    list: BreezeArt[],
    kind: 'grass' | 'blades',
    x: number,
    y: number,
    size: number,
    density: number,
) {
    const width = Math.ceil(size) + 6
    const ctx = piece(list, kind, x + size / 2, y + 0.8, width, 9, density)
    ctx.translate(width / 2 - x - size / 2, 7.2 - y)
    return ctx
}

function paintMoss(ctx: Ctx, map: MapGrid, rng: Rng, density: number, breeze?: BreezeArt[]) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const [x0, x1, y] = [from * w, (to + 1) * w, row * h]
        rect(ctx, '#0e172fb0', x0, y + 2.2, x1 - x0, 0.9)
        rect(ctx, '#a9bbd6', x0, y, x1 - x0, 2.2)
        rect(ctx, '#eef5ff', x0, y, x1 - x0, 0.9)
        for (let x = x0 + rng() * 14; x < x1 - 5; x += 14 + rng() * 34) {
            const size = Math.min(4 + rng() * 9, x1 - x)
            fill(
                ctx,
                '#3f6b45',
                `M${x} ${y + 1}Q${x + size * 0.5} ${y - 2.4} ${x + size} ${y + 1}Q${x + size * 0.8} ${y + 5} ${x + size * 0.6} ${y + 2.6}Q${x + size * 0.4} ${y + 6} ${x + size * 0.25} ${y + 2.6}Z`,
            )
            const [back, front] = breeze
                ? [
                      tuft(breeze, 'grass', x, y, size, density),
                      tuft(breeze, 'blades', x, y, size, density),
                  ]
                : [ctx, ctx]
            for (let a = x; a < x + size; a += 1) {
                const tall = 1.4 + rng() * 4.4
                const lit = rng() < 0.45
                line(
                    lit ? front : back,
                    lit ? '#a8d374' : '#6da455',
                    `M${a} ${y + 0.8}q.2 ${-tall * 0.6} ${(rng() - 0.5) * 2.4} ${-tall}`,
                    0.6,
                )
            }
            if (rng() < 0.3) moonflower(ctx, x + size * rng(), y, rng)
        }
    }
    for (const { row, from, to } of surfaces(map).ceilings) {
        const y = (row + 1) * h
        ctx.fillStyle = vGradient(ctx, y - 4, y, [
            [0, rgba(W.ink, 0)],
            [1, rgba(W.ink, 0.75)],
        ])
        ctx.fillRect(from * w, y - 4, (to - from + 1) * w, 4)
    }
}

function moonflower(ctx: Ctx, x: number, y: number, rng: Rng) {
    const tall = 4 + rng() * 2.4
    line(ctx, '#7fae5c', `M${x} ${y}q.8 ${-tall / 2} 0 ${-tall}`, 0.6)
    ctx.fillStyle = radial(ctx, x, y - tall, 6, [
        [0, '#c9f4ff66'],
        [1, '#c9f4ff00'],
    ])
    ctx.fillRect(x - 6, y - tall - 6, 12, 12)
    for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5
        disc(ctx, '#e6f6ff', x + Math.cos(angle) * 1.1, y - tall + Math.sin(angle) * 1.1, 0.75)
    }
    disc(ctx, '#ffe08a', x, y - tall, 0.6)
}

function paintIvy(ctx: Ctx, map: MapGrid, rng: Rng, density: number, breeze?: BreezeArt[]) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).ceilings) {
        if (row === 0 || to === from || rng() > 0.55) continue
        const col = rng() < 0.5 ? from : to
        if (map.solid(col, row + 2) || map.reserved?.(col, row + 1)) continue
        for (const offset of [0.24, 0.42, 0.66]) {
            const x = (col + offset) * w
            const y = (row + 1) * h
            const tall = 7 + rng() * 17
            const vine = breeze ? piece(breeze, 'ivy', x, y, 10, Math.ceil(tall) + 5, density) : ctx
            if (breeze) vine.translate(5 - x, 1 - y)
            line(vine, '#3f6b45', `M${x} ${y}q${rng() * 4 - 2} ${tall / 2} 0 ${tall}`, 0.8)
            for (let a = 1; a < tall; a += 2.6)
                leaf(
                    vine,
                    x,
                    y + a,
                    3.6,
                    a % 2 > 1 ? 0.5 : 2.5,
                    rng() < 0.4 ? '#97c46c' : '#5d9455',
                )
        }
    }
}

function braid(ctx: Ctx, length: number, middle: number, swing: number, wave: number, d: number) {
    const count = Math.round(length / wave)
    const step = length / count
    const strand = (from: number, dir: number) => {
        const bend = middle + dir * swing * 1.32
        return `M${middle} ${from}C${bend} ${from + step * 0.18} ${bend} ${from + step * 0.32} ${middle} ${from + step / 2}`
    }
    for (let i = 0; i < count; i++)
        for (const [half, over] of [
            [0, 1],
            [step / 2, -1],
        ] as const)
            for (const dir of [-over, over]) {
                const path = strand(i * step + half, dir)
                line(ctx, '#0b1428', path, swing * 0.62)
                line(ctx, dir > 0 ? '#8ba3c6' : '#64809f', path, swing * 0.4)
                line(ctx, dir > 0 ? '#e6f0ff' : '#a9bfdc', path, swing * 0.1)
            }
    for (let i = 0; i < count; i++) {
        const y = (i + 0.25) * step
        if (i % 2) gem(ctx, d, middle, y, swing * 0.3, '#4fd6b4', '#d7fff2', 2)
        else {
            leaf(ctx, middle, y + swing * 0.6, swing * 1.2, -Math.PI / 2, '#6fa878')
            leaf(ctx, middle, y + swing * 0.5, swing * 0.9, -0.5, '#8cc58f')
            leaf(ctx, middle, y + swing * 0.5, swing * 0.9, Math.PI + 0.5, '#8cc58f')
        }
    }
}

function corner(ctx: Ctx, density: number) {
    const plate = 'M0 0H56Q40 2 36 14H27V38Q24 44 0 60Z'
    fill(ctx, '#16243f', plate)
    line(ctx, '#0a1224', plate, 2.4)
    line(ctx, '#9db4d4', plate, 1)
    line(ctx, '#c9daf2', 'M50 3.4Q36 4 32 10Q29 15 24 13M3.4 50Q5 36 11 32Q16 28 14 24', 0.9)
    line(ctx, '#7f98bc', 'M44 3Q34 2 28 7M3 44Q2 34 7 28', 0.7)
    for (const [x, y, size, turn] of [
        [34, 7, 7, -0.3],
        [7, 34, 7, 1.87],
        [26, 9, 5, 0.7],
        [9, 26, 5, 0.9],
    ] as const)
        leaf(ctx, x, y, size, turn, '#7fb58a')
    ctx.save()
    ctx.translate(15, 15)
    for (let i = 0; i < 8; i++) {
        fill(ctx, i % 2 ? '#8ea6c8' : '#e3edfb', `M0 0L-1.7 -4L0 ${i % 2 ? -7.4 : -11}L1.7 -4Z`)
        ctx.rotate(Math.PI / 4)
    }
    ctx.restore()
    gem(ctx, density, 15, 15, 3.2, '#4fd6b4', '#d7fff2', 4)
}
