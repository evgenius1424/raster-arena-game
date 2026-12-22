import { weatherRandom } from '../../render/random'
import { createArt, disc, fill, rect, grain, vGradient, shade } from '../canvas'
import { forEachSolid, surfaces, type Run } from '../grid'
import { materialAt } from '../materials'
import { sceneryLayer } from '../scenery'
import type { LiveMap, MapGrid } from '../types'

type Ctx = CanvasRenderingContext2D
type Rand = () => number

export function bakeSakuraMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const { tileW: w, tileH: h } = map,
        W = w * map.cols,
        H = h * map.rows
    const { canvas, ctx: c } = createArt(W, H, density)
    const r = weatherRandom(seed ^ 371)
    sceneryLayer(c, map, density, live, 0.56, (ctx) => mist(ctx, W, H, weatherRandom(seed ^ 81)))
    cherry(c, 29, 13, 1.31, 73, 0, weatherRandom(seed ^ 51))
    for (const { row, from, to } of solidRuns(map)) {
        const y = row * h,
            start = from * w,
            end = (to + 1) * w
        rect(c, '#202532', start, y, end - start, h)
        for (let x = start; x < end; ) {
            const width = end - x < 44 ? end - x : Math.floor(18 + r() * 20)
            stone(c, x, y, width, h, r)
            x += width
        }
    }
    for (const { from, to, row } of surfaces(map).platforms) {
        const kind = materialAt(map, 'sakura', from, row)
        if (kind !== 'stone') panel(c, from * w, row * h, (to - from + 1) * w, kind === 'lacquer')
    }
    for (const { from, to, row } of surfaces(map).floors) {
        const x = from * w,
            y = row * h,
            width = (to + 1 - from) * w
        rect(c, '#202233', x, y, width, 3)
        rect(c, '#f3d9a1', x, y, width, 0.9)
        for (let i = 4; i < width; i += 8) {
            disc(c, '#212738', x + i, y + 2, 2.4)
            stroke(c, `M${x + i - 1.6} ${y + 2}a1.6 1.6 0 1 0 3.2 0`, '#a4a4a1', 0.58)
            rect(c, '#e4d6b2', x + i - 1, y + 0.6, 2, 0.75)
        }
    }
    for (const x of [0, W - 32]) screen(c, x, H)
    paintTeams(c, map)
    grain(c, 0, 0, W, H, 0.13, density, !!live?.scenery)
    return canvas
}
export function sakuraBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#262836', 0, 0, w, h)
    return canvas
}
function stroke(c: Ctx, d: string, color: string, width = 0.6) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(new Path2D(d))
}
function stone(c: Ctx, x: number, y: number, w: number, h: number, r: Rand) {
    c.save()
    c.translate(x, y)
    const t = shade(r() < 0.3 ? '#685856' : '#465462', r() * 0.24 - 0.11)
    const a = 1 + r() * 4,
        b = 1 + r() * 4
    const d = `M.6 ${a}L${a} .5H${w - b}L${w - 0.5} ${b}L${w - 1} 12L${w - a} 15L${b} 15.4L.6 13Z`
    c.fillStyle = vGradient(c, 0, h, [
        [0, shade(t, 0.25)],
        [0.24, t],
        [1, shade(t, -0.42)],
    ])
    c.fill(new Path2D(d))
    c.clip(new Path2D(d))
    stroke(c, `M.9 13V${a}L${a} .9H${w - b}`, '#ead2a876', 0.85)
    for (let i = 0; i < 35; i++) {
        const u = r() * w,
            v = r() * h
        stroke(
            c,
            `M${u} ${v}l${r() * 6} ${-r() * 1.7}`,
            r() < 0.5 ? '#131a292e' : '#d7e6da21',
            0.24 + r() * 0.7,
        )
    }
    if (r() < 0.055)
        stroke(c, `M${w * 0.35} 0l4 4 -2 2 6 3 -2 5 5 3m-3 -10l4 -3 8 1`, '#deb270', 0.74)
    c.restore()
}
function panel(c: Ctx, x: number, y: number, w: number, red: boolean) {
    c.save()
    c.translate(x, y)
    rect(c, red ? '#732f32' : '#274653', 0, 0, w, 16)
    c.beginPath()
    c.rect(1, 3, w - 2, 10)
    c.clip()
    for (let j = 0; j < 3; j++)
        for (let i = j % 2 ? 0 : 8; i < w + 8; i += 16)
            for (const radius of [3, 5, 7, 9]) {
                c.beginPath()
                c.arc(i, 10 + j * 5, radius, Math.PI, 2 * Math.PI)
                c.fillStyle = red ? '#752f30' : '#234555'
                c.fill()
                c.strokeStyle = red ? '#d99263' : '#94b4ac'
                c.lineWidth = 0.6
                c.stroke()
            }
    c.restore()
    for (const a of [x + 1, x + w - 5]) {
        rect(c, '#322430', a, y + 2, 4, 13)
        rect(c, '#ce9959', a + 1, y + 2, 1.5, 12)
    }
}
function mist(c: Ctx, w: number, h: number, r: Rand) {
    c.fillStyle = vGradient(c, 0, h, [
        [0, '#8baebb'],
        [0.32, '#f5e8d1'],
        [0.49, '#ffd3b3'],
        [0.72, '#b8cbd0'],
        [1, '#93b3bf'],
    ])
    c.fillRect(0, 0, w, h)
    disc(c, '#dc8060', w * 0.685, h * 0.255, 12)
    for (let i = 0; i < 95; i++)
        rect(c, '#fff6df70', r() * w, r() * h * 0.46, 10 + r() * 108, 0.3 + r() * 0.69)
    for (let j = 0; j < 4; j++) {
        let drift = 0
        for (let x = 0; x < w; x++) {
            drift = drift * 0.95 + (r() - 0.5) * 2
            const y =
                h *
                    (0.41 +
                        j * 0.095 +
                        0.057 * Math.sin(x * 0.013 + j * 3) +
                        0.025 * Math.cos(x * 0.033 + j * 1.6)) +
                drift
            const color = ['#9c98a6', '#8093a1', '#557386', '#39566a'][j]!
            c.fillStyle = vGradient(c, y, y + 75, [
                [0, color],
                [1, color + '00'],
            ])
            c.fillRect(x, y, 1.05, 75)
            if (j > 1 && r() < 0.32) {
                const tall = r() * r() * j * 6
                fill(c, color, `M${x - 1.6} ${y}l1.6 ${-tall} 1.6 ${tall}`)
            }
        }
    }
    for (let i = 0; i < 560; i++) {
        const y = h * (0.8 + 0.2 * r()),
            x = r() * w
        rect(c, r() < 0.57 ? '#fbf2da77' : '#57778c44', x, y, r() * 32, 0.3 + r() * 0.56)
    }
}
function cherry(c: Ctx, x: number, y: number, angle: number, len: number, depth: number, r: Rand) {
    const X = x + Math.sin(angle) * len,
        Y = y + Math.cos(angle) * len
    const d = `M${x} ${y}l${(X - x) * 0.47} ${(Y - y) * 0.47 + len * 0.09} L${X} ${Y}`
    stroke(c, d, '#45313a', len * 0.093)
    stroke(c, d, '#915f53', len * 0.019)
    if (depth < 4) {
        const u = x + (X - x) * 0.47,
            v = y + (Y - y) * 0.47 + len * 0.09
        stroke(c, `M${u} ${v}q5 -10 15 -13l4 -6m-5 7l9 -2`, '#4c323a', 1)
        for (let i = 0; i < 9; i++)
            disc(
                c,
                i % 2 ? '#d97183' : '#ffe6dc',
                u + 16 + r() * 10,
                v - 12 - r() * 8,
                1 + r() * 1.75,
            )
    }
    if (depth < 5) {
        cherry(c, X, Y, angle + r() * 0.52 - 0.31, len * 0.78, depth + 1, r)
        cherry(c, X, Y, angle - r() * 0.69 - 0.15, len * 0.63, depth + 1, r)
    }
    if (depth >= 3)
        for (let k = 0; k < 4; k++) {
            const u = X + r() * 20 - 10,
                v = Y + r() * 14 - 7,
                size = 1 + r() * 2.4
            stroke(c, `M${X} ${Y}L${u} ${v}`, '#814451', 0.65)
            const color = ['#fbe5da', '#e7929b', '#ffd4ca'][k % 3]!
            for (let j = 0; j < 5; j++) {
                const t = j * 1.257 + u
                disc(
                    c,
                    color,
                    u + Math.cos(t) * size * 0.75,
                    v + Math.sin(t) * size * 0.75,
                    size * 0.63,
                )
            }
            disc(c, '#b74b62', u, v, size * 0.42)
            disc(c, '#f5c27e', u - 0.5, v, size * 0.2)
        }
}
function solidRuns(map: MapGrid) {
    const runs: Run[] = []
    for (let row = 0; row < map.rows; row++)
        for (let from = 0; from < map.cols; from++) {
            if (!map.solid(from, row)) continue
            let to = from
            while (to + 1 < map.cols && map.solid(to + 1, row)) to++
            runs.push({ row, from, to })
            from = to
        }
    return runs
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        rect(ctx, team === 'red' ? '#d5404e' : '#3a72e0', col * w, row * h + 3, w, h - 5)
        rect(ctx, team === 'red' ? '#ff9c9c' : '#93c2ff', col * w, row * h + 3, w, 2)
    })
}

function screen(c: Ctx, x: number, h: number) {
    c.save()
    c.translate(x, 0)
    rect(c, '#2c2025', 0, 0, 32, h)
    for (let y = 0; y < h; y += 80) {
        c.fillStyle = vGradient(c, y, y + 80, [
            [0, '#493338'],
            [0.46, '#be8155'],
            [1, '#674445'],
        ])
        c.fillRect(6, y, 20, 80)
        for (let i = 0; i < 80; i += 8) {
            rect(c, '#452730', 6, y + i, 20, 1.3)
            rect(c, '#f3d09a', 6, y + i + 1.3, 20, 0.4)
        }
        for (let i = 10; i < 26; i += 6) rect(c, '#42242a', i, y, 1.1, 80)
        for (const i of [1, 5, 26, 30]) rect(c, i % 2 ? '#9c6443' : '#d3a46b', i, y, 0.65, 80)
        rect(c, '#241e28', 0, y, 32, 8)
        rect(c, '#ae7949', 0, y + 7, 32, 0.75)
        for (const i of [4, 28]) disc(c, '#d7ad72', i, y + 4, 1.3)
        for (const s of [-1, 1]) {
            c.save()
            c.translate(16, y + 4)
            c.scale(s, 1)
            fill(c, '#29212a', 'M0 0H14L0 21Z')
            stroke(c, 'M1 17L11 2H1ZM1 9L6 2M2 3L6 9', '#c59862', 0.62)
            c.restore()
        }
    }
    c.restore()
}
