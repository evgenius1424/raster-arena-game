import type { Rng } from '../../core/random'
import { disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { surfaces } from '../grid'
import { paintPlatforms } from '../materials'
import type { MapGrid } from '../types'
import { branch, circle, line, type Ctx } from './draw'
import { C } from './palette'

const TONES = ['#e6e1bf', '#dbdebf', '#ede4c4', '#e3d6b8', '#d2ded0', '#e4e6d4']
const PANELS = [shield, lampNiche, tridentMosaic, amphoraNiche, waveMosaic]
const DEEP = '#0c3049'
const CARVINGS = [carvedWave, carvedShell, carvedFish, carvedTrident]

export function paintMasonry(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const start = col * w
            while (map.solid(col + 1, row) && col + 1 < map.cols) col++
            const end = (col + 1) * w
            rect(ctx, '#88998e', start, row * h, end - start, h)
            for (let x = start; x < end;) {
                const left = end - x
                const width = left < 40 ? left : Math.floor(17 + rng() * 21)
                block(ctx, x, row * h, width, h, rng)
                x += width
            }
        }
    shadeMass(ctx, map)
    paintPanels(ctx, map, rng)
    paintBrackets(ctx, map)
    paintPlatforms(ctx, map, 'coral', { nacre, timber, branches, mosaic })
    paintTeams(ctx, map)
    paintSand(ctx, map, rng)
    paintUnderside(ctx, map, rng)
}

export function fadeBorder(ctx: Ctx, map: MapGrid) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const veil: [number, string][] = [
        [0, DEEP],
        [0.3, rgba(DEEP, 0.86)],
        [1, rgba(DEEP, 0)],
    ]
    for (const flip of [0, 1]) {
        ctx.save()
        ctx.translate(flip * w, 0)
        ctx.scale(flip ? -1 : 1, 1)
        ctx.fillStyle = hGradient(ctx, 0, map.tileW * 0.68, veil)
        ctx.fillRect(0, 0, map.tileW, h)
        ctx.restore()
        ctx.save()
        ctx.translate(0, flip * h)
        ctx.scale(1, flip ? -1 : 1)
        ctx.fillStyle = vGradient(ctx, 0, map.tileH * 0.5, veil)
        ctx.fillRect(0, 0, w, map.tileH)
        ctx.restore()
    }
}

function block(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng) {
    const tone = shade(TONES[Math.floor(rng() * TONES.length)]!, rng() * 0.11 - 0.075)
    ctx.save()
    ctx.translate(x, y)
    const r = 1.6 + rng() * 1.6
    const shape = new Path2D(
        `M${r} .5H${w - r}Q${w - 0.5} .5 ${w - 0.5} ${r}V${h - r}Q${w - 0.5} ${h - 0.5} ${w - r} ${h - 0.5}H${r}Q.5 ${h - 0.5} .5 ${h - r}V${r}Q.5 .5 ${r} .5Z`,
    )
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(tone, 0.13)],
        [0.22, tone],
        [0.74, shade(tone, -0.1)],
        [1, shade(tone, -0.2)],
    ])
    ctx.fill(shape)
    line(ctx, '#b9ebd462', `M1.1 ${h - 3}V${r + 0.6}Q1.1 1.2 ${r + 0.6} 1.2H${w - 3}`, 0.6)
    for (let i = 0; i < w * 0.55; i++) {
        const [px, py] = [2 + rng() * (w - 4), 2.6 + rng() * (h - 5)]
        disc(ctx, rng() < 0.6 ? '#3a4c4c40' : '#f1f1dc3c', px, py, 0.25 + rng() * 0.65)
    }
    line(
        ctx,
        '#3f525240',
        `M2 ${h * 0.6}q${w * 0.25} ${rng() * 3 - 1.5} ${w * 0.5} 0t${w * 0.42} 0`,
        0.6,
    )
    if (w > 19 && rng() < 0.12) {
        ctx.translate(w / 2, h / 2 + 0.3)
        disc(ctx, '#aaf7db99', 1.8, 2.6, 0.65)
        CARVINGS[Math.floor(rng() * CARVINGS.length)]!(ctx)
    } else if (rng() < 0.07) ammonite(ctx, w * (0.3 + rng() * 0.4), h * 0.5, 3.4)
    ctx.restore()
}

function carve(ctx: Ctx, path: string, width = 1) {
    ctx.save()
    ctx.translate(0, 0.7)
    line(ctx, '#eef0dc90', path, width)
    ctx.restore()
    line(ctx, '#53625f', path, width)
}

function carvedWave(ctx: Ctx) {
    carve(
        ctx,
        'M-8.5 3Q-8 -3.6 -3.6 -3.4Q-.8 -3 -1.4 -.6Q-2.4 .8 -3.6 -.4M-.5 3Q0 -3.6 4.4 -3.4Q7.2 -3 6.6 -.6Q5.6 .8 4.4 -.4M-8.5 3.6H7.6',
    )
}

function carvedShell(ctx: Ctx) {
    carve(
        ctx,
        'M0 4.6L-5.6 -.4Q-5 -4.6 0 -5Q5 -4.6 5.6 -.4ZM0 4.4V-4.6M0 4.4L-3 -3.6M0 4.4L3 -3.6',
        0.9,
    )
}

function carvedFish(ctx: Ctx) {
    carve(ctx, 'M-4.6 0Q0 -5.4 6 0Q0 5.4 -4.6 0L-8 -3V3ZM1.6 -2.6Q.4 0 1.6 2.6M3.6 -.6h.2', 0.9)
}

function carvedTrident(ctx: Ctx) {
    carve(ctx, 'M-8 0H7.6M3 -3.8H6.6M3 3.8H6.6M3 -3.8Q-1 0 3 3.8', 1)
}

function ammonite(ctx: Ctx, x: number, y: number, r: number) {
    let path = ''
    for (let a = 0; a < Math.PI * 4.6; a += 0.4) {
        const reach = (a / (Math.PI * 4.6)) * r
        path += `${a ? 'L' : 'M'}${x + Math.cos(a) * reach} ${y + Math.sin(a) * reach}`
    }
    carve(ctx, path, 0.8)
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
            if (!open) rect(ctx, '#29526020', col * w, row * h, w, h)
        }
}

function paintPanels(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    let next = Math.floor(rng() * PANELS.length)
    for (const { row, from, to } of surfaces(map).floors) {
        if (row + 2 >= rows) continue
        for (let col = Math.max(1, from); col <= Math.min(cols - 2, to); col++) {
            const plain = [0, 1].every(
                (r) => map.solid(col, row + r) && map.team(col, row + r) === 'neutral',
            )
            if (!plain || rng() > 0.3) continue
            ctx.save()
            ctx.translate((col + 0.5) * w, (row + 1) * h + 1.4)
            ctx.scale(0.82, 0.82)
            PANELS[next++ % PANELS.length]!(ctx)
            ctx.restore()
            col++
        }
    }
}

function shield(ctx: Ctx) {
    ctx.fillStyle = radial(ctx, -4, -5, 19, [
        [0, '#c9b27a'],
        [0.4, '#8d8458'],
        [0.75, '#4f7a6c'],
        [1, '#234a4c'],
    ])
    ctx.fill(new Path2D(circle(0, 0, 11.8)))
    line(ctx, '#13262c', circle(0, 0, 11.8), 1)
    line(ctx, '#d9c68e', circle(0, 0, 10.4), 0.5)
    line(ctx, '#2a4646', circle(0, 0, 8.6), 0.7)
    for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8
        disc(ctx, '#e0cf9a', Math.cos(a) * 9.5, Math.sin(a) * 9.5, 0.45)
    }
    for (const [dx, color, width] of [
        [0.5, '#1f3a3c', 1.6],
        [0, '#dcc98f', 0.9],
    ] as const) {
        ctx.save()
        ctx.translate(dx, dx)
        for (const side of [-1, 1])
            line(
                ctx,
                color,
                `M${side} 0Q${side * 5} -1 ${side * 6} -4.4T${side * 3.4} -5.6M${side} 1Q${side * 4.6} 2 ${side * 6.6} .6M${side * 0.8} 1.6Q${side * 3} 5.6 ${side * 5.4} 4.6M${side * 0.4} 2Q${side} 6 ${side * 2.2} 7`,
                width,
            )
        fill(ctx, color, 'M-2.4 1.8Q-3.4 -5.4 0 -6Q3.4 -5.4 2.4 1.8Q0 3 -2.4 1.8Z')
        ctx.restore()
    }
    disc(ctx, '#1f3a3c', -1, -0.4, 0.5)
    disc(ctx, '#1f3a3c', 1, -0.4, 0.5)
}

function lampNiche(ctx: Ctx) {
    niche(ctx)
    ctx.fillStyle = radial(ctx, 0, -1, 13, [
        [0, '#ffe2a0c0'],
        [0.4, '#f2b56a50'],
        [1, '#f2b56a00'],
    ])
    ctx.fillRect(-9, -11, 18, 22)
    line(ctx, '#2b2320', 'M0 4V10M-3.6 11H3.6', 1.6)
    fill(ctx, '#5e4a30', 'M-5.6 2H5.6Q4.6 6 0 6.4Q-4.6 6 -5.6 2Z')
    line(ctx, C.gold, 'M-5.8 2H5.8M-2.6 10.4H2.6', 0.8)
    fill(ctx, '#ffcf7c', 'M0 -6.6Q3.6 -1.6 2.4 1.6H-2.4Q-3.6 -1 0 -6.6Z')
    fill(ctx, '#fff6d6', 'M0 -3Q1.8 -.4 1.1 1.6H-1.1Q-1.8 0 0 -3Z')
}

function amphoraNiche(ctx: Ctx) {
    niche(ctx)
    line(ctx, '#4a2a26', 'M-2 -6Q-7.4 -5 -4.6 0M2 -6Q7.4 -5 4.6 0', 1.4)
    ctx.fillStyle = hGradient(ctx, -6, 6, [
        [0, '#c27a55'],
        [0.45, '#a3573c'],
        [1, '#5e2f2a'],
    ])
    ctx.fill(
        new Path2D(
            'M-2.6 -8.6H2.6L1.8 -4.6Q6.8 -1 5.2 4Q4 8.6 2 11H-2Q-4 8.6 -5.2 4Q-6.8 -1 -1.8 -4.6Z',
        ),
    )
    rect(ctx, '#d09a75', -3.2, -9.4, 6.4, 1.5)
    line(ctx, '#1f1a22', 'M-5 1Q-3.8 -.8 -2.6 1T-.2 1T2.2 1T4.6 1M-4.8 4.4H4.8', 0.9)
}

function niche(ctx: Ctx) {
    const arch = 'M-9.6 11.4V-2Q-9 -11.4 0 -11.8Q9 -11.4 9.6 -2V11.4Z'
    ctx.fillStyle = vGradient(ctx, -12, 12, [
        [0, '#123b58'],
        [1, '#2a7490'],
    ])
    ctx.fill(new Path2D(arch))
    line(ctx, '#34454a', arch, 2.6)
    line(ctx, C.sandHi, arch, 1)
    line(ctx, C.sandHi, 'M-11 12H11', 1.5)
}

function tridentMosaic(ctx: Ctx) {
    medallion(ctx)
    for (const [color, width] of [
        ['#0c2a36', 2.4],
        [C.gold, 1.2],
    ] as const)
        line(ctx, color, 'M0 8V-7.6M-4.4 -6.4Q-4.6 -1 0 -.8Q4.6 -1 4.4 -6.4M-2 4H2', width)
}

function waveMosaic(ctx: Ctx) {
    medallion(ctx)
    for (const [color, width] of [
        ['#0c2a36', 2.2],
        ['#cfc9ac', 1],
    ] as const)
        for (const y of [-2.6, 3.4])
            line(
                ctx,
                color,
                `M-8 ${y + 2}Q-6 ${y - 3.4} -2.8 ${y - 2}Q-.8 ${y - 0.4} -2.8 ${y + 0.4}M-2 ${y + 2}Q0 ${y - 3.4} 3.2 ${y - 2}Q5.2 ${y - 0.4} 3.2 ${y + 0.4}M-8 ${y + 2}H7.6`,
                width,
            )
}

function medallion(ctx: Ctx) {
    fill(ctx, '#34454a', circle(0, 0, 12))
    fill(ctx, C.sandHi, circle(0, 0, 11.2))
    fill(ctx, '#123f50', circle(0, 0, 10))
    for (let ring = 0; ring < 3; ring++)
        for (let i = 0; i < 10 + ring * 6; i++) {
            const a = (i / (10 + ring * 6)) * Math.PI * 2
            const reach = 4 + ring * 2.5
            ctx.save()
            ctx.rotate(a)
            rect(ctx, ['#1d5a68', '#2b7078', '#174c5c'][(i + ring) % 3]!, reach, -0.95, 2, 1.9)
            ctx.restore()
        }
}

function paintBrackets(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate((side === 1 ? from : to + 1) * w + side * 5, (row + 1) * h - 1)
            ctx.scale(side, -1)
            branch(ctx, 0, 0, 7.4, 0.42, '#7d3a42', 4)
            branch(ctx, 5, 0, 5, 0.9, '#a2524e', 3)
            ctx.restore()
        }
}

function nacre(ctx: Ctx, w: number, h: number) {
    ctx.fillStyle = vGradient(ctx, 1, h, [
        [0, '#d3d4c2'],
        [0.5, '#a9b3a8'],
        [1, '#9dafa4'],
    ])
    ctx.fillRect(0, 1, w, h - 1.4)
    rect(ctx, '#86a99c', 0, 4.4, w, h - 7.6)
    line(ctx, C.gold, `M0 4.6H${w}M0 ${h - 3.4}H${w}`, 0.6)
    const count = Math.max(1, Math.round(w / 12))
    const step = w / count
    for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * step
        ctx.fillStyle = hGradient(ctx, x - 3, x + 3, [
            [0, '#e9e4d6'],
            [0.4, '#c3d8d0'],
            [0.7, '#d9ccd6'],
            [1, '#9fb0b0'],
        ])
        ctx.fill(
            new Path2D(
                `M${x} ${h - 4}Q${x - 4.6} ${h - 7} ${x} 5.4Q${x + 4.6} ${h - 7} ${x} ${h - 4}Z`,
            ),
        )
        if (i === count - 1) continue
        line(
            ctx,
            '#d3c08a',
            `M${x + step / 2} 6V${h - 5}M${x + 3} ${h - 5}Q${x + step / 2} ${h - 10} ${x + step - 3} ${h - 5}`,
            0.6,
        )
    }
}

function timber(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#96715d', 0, 0, w, h)
    for (const [y, tall, tone] of [
        [2.4, 5.6, '#efca95'],
        [8.6, 6, '#dfb786'],
    ] as const) {
        ctx.fillStyle = vGradient(ctx, y, y + tall, [
            [0, shade(tone, 0.3)],
            [0.3, tone],
            [1, shade(tone, -0.2)],
        ])
        ctx.fillRect(0.6, y, w - 1.2, tall)
        for (let x = 3; x < w - 10; x += 13)
            line(ctx, shade(tone, -0.34), `M${x} ${y + 2 + ((x * 7) % 3)}q5 -1.2 9 .3`, 0.6)
    }
    for (let x = 16; x < w; x += 32) {
        rect(ctx, '#96715d', x + 9, 2.4, 0.9, 5.6)
        fill(ctx, C.gold, circle(x, 8.4, 4.6))
        line(ctx, C.goldDark, circle(x, 8.4, 4.6), 0.8)
        fill(ctx, '#27596a', circle(x, 8.4, 3))
        line(ctx, '#a9d3d0', `M${x - 2} 7.6q.6 -1.5 2.2 -1.7`, 0.8)
    }
    for (const x of [2.6, w - 2.6]) {
        disc(ctx, C.goldHi, x, 5, 0.8)
        disc(ctx, C.goldHi, x, 11.6, 0.8)
    }
}

function branches(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#c88a76', 0, 1, w, h - 1.6)
    for (const [phase, y, thick, color] of [
        [0, 11, 4.4, '#e8aa89'],
        [2.4, 6, 4.8, '#f4bd9f'],
        [4.4, 8.8, 3.8, '#ffcfad'],
    ] as const) {
        let path = `M-2 ${y}`
        for (let x = 0; x <= w + 4; x += 4) path += `L${x} ${y + 2.5 * Math.sin(x / 9 + phase)}`
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 1, w, h - 1.6)
        ctx.clip()
        line(ctx, '#c88a76', path, thick + 1.4)
        line(ctx, color, path, thick)
        ctx.translate(0, -thick * 0.24)
        line(ctx, shade(color, 0.4), path, 0.8)
        ctx.restore()
        for (let x = 5 + phase * 3; x < w - 3; x += 10)
            disc(ctx, '#d8a993', x, y + 2.5 * Math.sin(x / 9 + phase), 0.8)
    }
}

function mosaic(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#668c8a', 0, 1, w, h - 1.6)
    for (let x = 0.6; x < w - 1; x += 2.6)
        for (let y = 2.4; y < h - 2; y += 2.6)
            rect(
                ctx,
                ['#9fcac3', '#b5dbca', '#94bcb0', '#cae4d4'][(x * 3 + y * 7) & 3]!,
                x,
                y,
                2.1,
                2.1,
            )
    ctx.save()
    ctx.translate(0, h - 3.4)
    waves(ctx, w, 8.4, 16)
    ctx.restore()
}

function waves(ctx: Ctx, length: number, tall: number, step: number) {
    const count = Math.max(1, Math.round(length / step))
    const s = length / count
    let path = ''
    for (let i = 0; i < count; i++) {
        const x = i * s
        path += `M${x} 0Q${x + s * 0.1} ${-tall} ${x + s * 0.6} ${-tall}Q${x + s * 0.98} ${-tall * 0.9} ${x + s * 0.88} ${-tall * 0.46}Q${x + s * 0.74} ${-tall * 0.2} ${x + s * 0.6} ${-tall * 0.48}M${x} 0H${x + s}`
    }
    line(ctx, '#0a2c44', path, tall * 0.26)
    line(ctx, C.gold, path, tall * 0.15)
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            const team = map.solid(col, row) && map.team(col, row)
            if (team !== 'red' && team !== 'blue') continue
            const color = team === 'red' ? C.teamRed : C.teamBlue
            const [x, y] = [col * w, row * h]
            ctx.fillStyle = vGradient(ctx, y, y + h, [
                [0, shade(color, -0.08)],
                [1, shade(color, -0.52)],
            ])
            ctx.fillRect(x, y + 2, w, h - 3)
            line(ctx, shade(color, 0.5), `M${x + 1} ${y + 4.6}H${x + w - 1}`, 0.7)
            ctx.save()
            ctx.translate(x + w / 2, y + 9.6)
            line(ctx, shade(color, 0.62), 'M-8 0H7.6M3 -3.6H6.6M3 3.6H6.6M3 -3.6Q-1 0 3 3.6', 1)
            ctx.restore()
        }
}

function paintSand(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const [x0, x1, y] = [from * w, (to + 1) * w, row * h]
        let drift = `M${x0} ${y}H${x1}V${y + 3}`
        for (let x = x1; x > x0; x -= 8)
            drift += `Q${x - 4} ${y + 3 + rng() * 2.8} ${Math.max(x0, x - 8)} ${y + 2.6}`
        fill(ctx, '#24394280', drift.replace(`M${x0} ${y}`, `M${x0} ${y + 1.2}`))
        fill(ctx, '#ebe1b9', drift + 'Z')
        rect(ctx, '#fff7dd', x0, y, x1 - x0, 1)
        for (let x = x0 + 2; x < x1 - 2; x += 3 + rng() * 9)
            disc(
                ctx,
                ['#8f8a6c', '#f3f1dc', '#6f8a72'][Math.floor(rng() * 3)]!,
                x,
                y + 1.6 + rng(),
                0.5,
            )
        for (let x = x0 + 5 + rng() * 22; x < x1 - 5; x += 24 + rng() * 42) growth(ctx, x, y, rng)
    }
}

function growth(ctx: Ctx, x: number, y: number, rng: Rng) {
    const pick = rng()
    if (pick < 0.62)
        for (let i = 0; i < 9; i++) {
            const tall = 3 + rng() * 6
            const at = x + (i - 4) * 1.1
            line(
                ctx,
                ['#2f6d58', '#4f8a68', '#86ad7c'][i % 3]!,
                `M${at} ${y + 0.6}q${rng() * 3 - 1.5} ${-tall * 0.5} ${rng() * 4 - 2} ${-tall}`,
                0.7,
            )
        }
    else if (pick < 0.82) branch(ctx, x, y + 0.6, 3, rng() * 0.5 - 0.25, '#ffcfad', 4)
    else {
        const color = '#8f7f9c'
        for (let i = 0; i < 9; i++) {
            const a = (i - 4) * 0.26
            const [tx, ty] = [x + Math.sin(a) * 5.4, y - Math.cos(a) * 5]
            line(
                ctx,
                color,
                `M${x + (i - 4) * 0.4} ${y}Q${x + Math.sin(a) * 2} ${y - 3} ${tx} ${ty}`,
                0.8,
            )
            disc(ctx, '#d3c6d3', tx, ty, 0.55)
        }
        fill(
            ctx,
            '#4f4760',
            `M${x - 2.6} ${y + 0.6}L${x - 1.8} ${y - 1.8}H${x + 1.8}L${x + 2.6} ${y + 0.6}Z`,
        )
    }
}

function paintUnderside(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).ceilings) {
        const y = (row + 1) * h
        ctx.fillStyle = vGradient(ctx, y - 4, y, [
            [0, rgba('#0c2433', 0)],
            [1, rgba('#0c2433', 0.62)],
        ])
        ctx.fillRect(from * w, y - 4, (to - from + 1) * w, 4)
        for (let x = from * w + 4; x < (to + 1) * w - 4; x += 5 + rng() * 22) {
            if (rng() < 0.5) continue
            const r = 1 + rng() * 1.2
            fill(
                ctx,
                '#c3c7b6',
                `M${x - r * 1.5} ${y}L${x - r * 0.7} ${y + r * 1.5}H${x + r * 0.7}L${x + r * 1.5} ${y}Z`,
            )
            rect(ctx, '#4a5a58', x - r * 0.5, y + r * 1.1, r, r * 0.4)
        }
        if (row === 0 || to === from || rng() > 0.55) continue
        const col = rng() < 0.5 ? from : to
        if (map.solid(col, row + 2) || map.reserved?.(col, row + 1)) continue
        for (const offset of [0.2, 0.36, 0.52, 0.7])
            weed(ctx, (col + offset) * w, y, 8 + rng() * 17, rng)
    }
}

function weed(ctx: Ctx, x: number, y: number, tall: number, rng: Rng) {
    const sway = rng() * 4 - 2
    const color = rng() < 0.5 ? '#2f6d58' : '#5b8f6b'
    line(ctx, color, `M${x} ${y}q${sway} ${tall * 0.3} 0 ${tall * 0.5}t0 ${tall * 0.5}`, 1.3)
    for (let a = 3; a < tall; a += 3.4)
        disc(ctx, shade(color, 0.2), x + (a % 2 ? 1.2 : -1.2), y + a, 0.9)
}
