import { createRandom, hash2, type Rng } from '../../core/random'
import { createArt, grain, radial, vGradient } from '../canvas'
import { surfaces, forEachSolid, paintLips, paintContacts } from '../grid'
import { paintPlatforms } from '../materials'
import type { MapGrid } from '../types'

type Ctx = CanvasRenderingContext2D
const brick = ['#232630', '#292c34', '#2d3039', '#222630', '#33353b']
const iron = '#383d46'

export function bakeNoirMap(map: MapGrid, seed: number, density: number) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#717e90'],
        [0.46, '#c0c6c9'],
        [1, '#949da8'],
    ])
    ctx.fillRect(0, 0, w, h)
    skyline(ctx, w, h, seed)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#1c253e61'],
        [0.47, '#27314a05'],
        [1, '#111a3238'],
    ])
    ctx.fillRect(0, 0, w, h)
    ironwork(ctx, map, createRandom(seed ^ 0x741))
    lamps(ctx, map, createRandom(seed ^ 0x742))
    signs(ctx, map, createRandom(seed ^ 0x743))
    paintContacts(ctx, map)
    masonry(ctx, map, seed ^ 0x744)
    paintPlatforms(ctx, map, 'noir')
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        const x = col * map.tileW,
            y = row * map.tileH
        rect(ctx, team === 'red' ? '#d53e4e' : '#336edf', x, y + 3, map.tileW, map.tileH - 5)
        rect(ctx, team === 'red' ? '#ff9696' : '#86bcff', x, y + 3, map.tileW, 2)
    })
    grain(ctx, 0, 0, w, h, 0.1, density)
    for (const { from, to, row } of surfaces(map).floors) {
        const x = from * map.tileW,
            y = row * map.tileH,
            width = (to - from + 1) * map.tileW
        rect(ctx, '#11141c', x, y, width, 3)
        rect(ctx, '#edf0e9', x, y, width, 1.3)
    }
    paintLips(ctx, map, '#ffffff')
    return canvas
}

export function noirBackground(w: number, h: number, density: number) {
    const { ctx, canvas } = createArt(w, h, density)
    rect(ctx, '#101217', 0, 0, w, h)
    return canvas
}

function skyline(c: Ctx, w: number, h: number, seed: number) {
    const layers = ['#96a2af', '#82909e', '#687583', '#505967']
    layers.forEach((color, i) => {
        const rng = createRandom(seed ^ (0x750 + i)),
            windows = createRandom(seed ^ (0x760 + i))
        const pitch = 6 + i * 2
        for (let x = -15; x < w; ) {
            const width = (4 + Math.floor(rng() * 5)) * pitch
            const y = Math.round(h * (0.11 + i * 0.15 + rng() * 0.29))
            rect(c, color, x, y, width, h - y)
            const crown = x + Math.floor(width * 0.22)
            rect(c, color, crown, y - 7, width * 0.48, 8)
            const roof = rng()
            if (roof < 0.24) {
                const mid = Math.floor(x + width / 2)
                for (let j = 0; j < 4; j++)
                    rect(c, color, mid - 10 + j * 2, y - 13 - j * 5, 20 - j * 4, 7)
                rect(c, color, mid - 1, y - 50, 2, 23)
                rect(c, '#ffdea36b', mid - 1, y - 51, 2, 2)
            } else if (roof < 0.65) {
                rect(c, color, crown + 3, y - 17, 5, 12)
                rect(c, color, crown + 12, y - 14, 4, 10)
            } else {
                rect(c, color, crown + 5, y - 37, 1, 32)
                for (let j = 0; j < 3; j++) rect(c, color, crown + j, y - 32 + j * 4, 11 - j * 2, 1)
            }
            rect(c, '#37445618', x + width * 0.73, y, width * 0.27, h - y)
            for (let a = x + 4; a < x + width - 4; a += pitch) {
                for (let b = y + 6; b < h; b += pitch + 2) {
                    const v = windows()
                    if (v < 0.62)
                        rect(
                            c,
                            v < 0.043 ? '#ffdb95b8' : '#3444561c',
                            a,
                            b,
                            pitch * 0.34,
                            pitch * 0.52,
                        )
                }
            }
            x += width + Math.floor(rng() * 18)
        }
        c.fillStyle = vGradient(c, 0, h, [
            [0, '#d8dee500'],
            [1, '#ced4de' + (i === 3 ? '2b' : '69')],
        ])
        c.fillRect(0, 0, w, h)
    })
}

function masonry(c: Ctx, map: MapGrid, seed: number) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const x = col * w,
            y = row * h
        rect(c, '#191c24', x, y, w, h)
        for (let j = 0; j < 2; j++) {
            for (let k = -j; k < 2; k++) {
                const left = (k * w) / 2 + (j * w) / 4
                const value = hash2(col * 2 + k, row * 2 + j, seed)
                const a = Math.max(0, left),
                    b = Math.min(w, left + w / 2 - 1)
                rect(
                    c,
                    brick[Math.floor(value * brick.length)]!,
                    x + a,
                    y + (j * h) / 2,
                    b - a,
                    h / 2 - 1,
                )
                rect(c, '#ffffff0d', x + a, y + (j * h) / 2, b - a, 0.65)
            }
        }
        if (!map.solid(col, row + 1)) rect(c, '#10131c', x, y + h - 3, w, 3)
    })
}

function ironwork(c: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    const { supports, walls } = surfaces(map)
    for (const { from, to, row } of supports) {
        const y = (row + 1) * h
        for (const dir of [1, -1]) {
            const x = dir === 1 ? from * w + 4 : (to + 1) * w - 4
            strut(c, x, y, x + dir * 27, y + 13, 3)
            strut(c, x + dir * 27, y + 13, x + dir * 27, y, 3)
            rect(c, '#919599', x + dir * 27 - 1, y + 9, 2, 2)
        }
        for (let x = from * w + 4; x < (to + 1) * w - 8; x += 10) {
            strut(c, x, y, x + 5, y + 5, 1.3)
            strut(c, x + 5, y + 5, x + 10, y, 1.3)
        }
        rect(c, iron, from * w + 4, y + 5, (to - from + 1) * w - 8, 1.4)
    }
    for (const { x, y, dx } of walls) {
        const col = Math.floor((x + dx) / w)
        const row = y / h
        if (rng() > 0.32 || map.solid(col, row + 1) || !map.solid(col - dx, row + 1)) continue
        const a = x + dx * 4
        rect(c, '#303442', a - 2, y, 4, h * 2)
        rect(c, '#575d68', a - 1, y, 2, h * 2)
        rect(c, '#808996', a - 1, y, 1, h * 2)
        for (const b of [y, y + h * 2 - 3]) {
            rect(c, '#252933', Math.min(x, a) - 2, b, 9, 3)
            rect(c, '#9297a1', a - 2, b + 1, 4, 0.65)
        }
    }
}

function lamps(c: Ctx, map: MapGrid, rng: Rng) {
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (to <= from || rng() > 0.56) continue
        const x = ((from + to + 1) * map.tileW) / 2,
            y = (row + 1) * map.tileH
        c.fillStyle = radial(c, x, y + 6, 30, [
            [0, '#ffe5aecc'],
            [0.45, '#ffd8994d'],
            [1, '#ffdeaa00'],
        ])
        c.fillRect(x - 30, y - 24, 60, 60)
        rect(c, iron, x - 4, y, 8, 5)
        rect(c, '#ffe7ba', x - 3, y + 3, 6, 2)
    }
}

function signs(c: Ctx, map: MapGrid, rng: Rng) {
    const candidates = surfaces(map).walls.filter(({ x, y, dx }) => {
        if (y < map.tileH * 3 || y > map.rows * map.tileH * 0.47) return false
        const col = Math.floor((x + dx) / map.tileW)
        return !map.solid(col + dx, y / map.tileH) && !map.solid(col, y / map.tileH + 1)
    })
    const wall = candidates[Math.floor(rng() * candidates.length)]
    if (!wall) return
    const x = wall.x + wall.dx * 24,
        y = wall.y
    rect(c, iron, x - 24, y + 3, 48, 2)
    rect(c, '#454851', x - 20, y, 40, 14)
    rect(c, '#333740', x - 19, y + 1, 38, 12)
    c.fillStyle = '#a59585'
    c.font = 'bold 10px monospace'
    c.textAlign = 'center'
    c.fillText('HOTEL', x, y + 10.5)
}

function strut(c: Ctx, x: number, y: number, a: number, b: number, width: number) {
    c.strokeStyle = iron
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.stroke()
}

function rect(c: Ctx, color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
}
