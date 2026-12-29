import { edgeDrips, type Drip } from './drips'
import { addProps, lampPool } from '../props'
import { createRandom, hash2, type Rng } from '../../core/random'
import { createArt, grain, radial, vGradient } from '../canvas'
import { openFloors, surfaces, forEachSolid, paintLips, paintContacts } from '../grid'
import { paintPlatforms } from '../materials'
import { sceneryLayer } from '../scenery'
import type { MapGrid, LiveMap, Point } from '../types'

type Building = { x: number; y: number; width: number; color: string }
type Source = { x: number; y: number; color: string }
type Ctx = CanvasRenderingContext2D
const brick = ['#232630', '#292c34', '#2d3039', '#222630', '#33353b']
const iron = '#383d46'

export function bakeNoirMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    const city: Building[] = []
    const panes: Point[] = []
    sceneryLayer(ctx, map, density, live, 0.3, (c) => {
        c.fillStyle = vGradient(c, 0, h, [
            [0, '#717e90'],
            [0.46, '#c0c6c9'],
            [1, '#949da8'],
        ])
        c.fillRect(0, 0, w, h)
        city.push(...skyline(c, w, h, seed, 0, 2))
    })
    sceneryLayer(ctx, map, density, live, 0.6, (c) => {
        city.push(...skyline(c, w, h, seed, 2, 4, panes))
        c.fillStyle = vGradient(c, 0, h, [
            [0, '#1c253e61'],
            [0.47, '#27314a05'],
            [1, '#111a3238'],
        ])
        c.fillRect(0, 0, w, h)
    })
    const sources: Source[] = []
    ironwork(ctx, map, createRandom(seed ^ 0x741))
    lamps(ctx, map, createRandom(seed ^ 0x742), sources, density, live)
    paintContacts(ctx, map)
    masonry(ctx, map, seed ^ 0x744)
    paintPlatforms(ctx, map, 'noir')
    streetReflection(ctx, map, city, createRandom(seed ^ 0x745))
    if (live) {
        live.drips = edgeDrips(map, seed, sources)
        const near = city.filter((b) => b.color === '#505967')
        live.windows = panes.filter(
            ({ x, y }) =>
                x > 0 &&
                x + 4 < w &&
                !map.solid(Math.floor(x / map.tileW), Math.floor(y / map.tileH)) &&
                !map.solid(Math.floor((x + 4) / map.tileW), Math.floor((y + 6) / map.tileH)) &&
                !near.some((b) => x + 4 >= b.x && x <= b.x + b.width && y + 12 >= b.y),
        )
    }
    wetFaces(ctx, map, sources, createRandom(seed ^ 0x746), live?.drips)
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        const x = col * map.tileW,
            y = row * map.tileH
        rect(ctx, team === 'red' ? '#d53e4e' : '#336edf', x, y + 3, map.tileW, map.tileH - 5)
        rect(ctx, team === 'red' ? '#ff9696' : '#86bcff', x, y + 3, map.tileW, 2)
    })
    grain(ctx, 0, 0, w, h, 0.1, density, !!live?.scenery)
    for (const { from, to, row } of surfaces(map).floors) {
        const x = from * map.tileW,
            y = row * map.tileH,
            width = (to - from + 1) * map.tileW
        rect(ctx, '#11141c', x, y, width, 3)
        rect(ctx, '#edf0e9', x, y, width, 1.3)
    }
    paintLips(ctx, map, '#ffffff')
    const wire = {
        width: 62,
        length: 17,
        weight: 0.8,
        cable: true,
        paint(c: Ctx) {
            c.strokeStyle = iron
            c.lineWidth = 1.4
            c.beginPath()
            c.moveTo(1, 1)
            c.quadraticCurveTo(31, 29, 61, 1)
            c.stroke()
        },
    }
    addProps(ctx, map, seed, density, live, sources, [
        sign('HOTEL', 40),
        wire,
        sign('BAR', 28),
        wire,
        sign('CAFE', 30),
        wire,
    ])
    return canvas
}

export function noirBackground(w: number, h: number, density: number) {
    const { ctx, canvas } = createArt(w, h, density)
    rect(ctx, '#101217', 0, 0, w, h)
    return canvas
}

function skyline(
    c: Ctx,
    w: number,
    h: number,
    seed: number,
    first: number,
    end: number,
    panes?: Point[],
) {
    const city: Building[] = []
    const layers = ['#96a2af', '#82909e', '#687583', '#505967']
    layers.slice(first, end).forEach((color, index) => {
        const i = first + index
        const rng = createRandom(seed ^ (0x750 + i)),
            windows = createRandom(seed ^ (0x760 + i))
        const pitch = 6 + i * 2
        for (let x = -15; x < w;) {
            const width = (4 + Math.floor(rng() * 5)) * pitch
            const y = Math.round(h * (0.11 + i * 0.15 + rng() * 0.29))
            city.push({ x, y, width, color })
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
                    if (i === 2 && b < y + 42 && v > 0.1 && v < 0.62) panes?.push({ x: a, y: b })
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
    return city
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

function lamps(c: Ctx, map: MapGrid, rng: Rng, sources: Source[], density: number, live?: LiveMap) {
    for (const { from, to, row } of surfaces(map).ceilings) {
        if (to <= from || rng() > 0.56) continue
        const x = ((from + to + 1) * map.tileW) / 2,
            y = (row + 1) * map.tileH
        lampPool(c, map, density, live, { x, y: y + 6 }, 30, false, (c) => {
            c.fillStyle = radial(c, x, y + 6, 30, [
                [0, '#ffe5aecc'],
                [0.45, '#ffd8994d'],
                [1, '#ffdeaa00'],
            ])
            c.fillRect(x - 30, y - 24, 60, 60)
        })
        sources.push({ x, y: y + 5, color: '#ffca79' })
        rect(c, iron, x - 4, y, 8, 5)
        rect(c, '#ffe7ba', x - 3, y + 3, 6, 2)
    }
}

function sign(label: string, width: number) {
    return {
        width,
        length: 24,
        chains: 10,
        weight: 1.2,
        paint(c: Ctx) {
            const x = width / 2
            for (const a of [5, width - 5]) {
                strut(c, a, 0, a, 10, 1.3)
                for (let y = 1; y < 10; y += 3) rect(c, '#696971', a - 1, y, 2, 1)
            }
            rect(c, '#454851', 0, 10, width, 14)
            rect(c, '#333740', 1, 11, width - 2, 12)
            c.fillStyle = '#a59585'
            c.font = 'bold 10px monospace'
            c.textAlign = 'center'
            c.fillText(label, x, 20.5)
        },
    }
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

function streetReflection(c: Ctx, map: MapGrid, city: Building[], rng: Rng) {
    const { tileW: w, tileH: h, cols, rows } = map
    const y = (rows - 1) * h
    c.save()
    c.beginPath()
    for (const run of surfaces(map).floors) {
        if (run.row === rows - 1) c.rect(run.from * w, y, (run.to - run.from + 1) * w, h)
    }
    c.clip()
    rect(c, '#909eaa', 0, y, cols * w, h)
    for (let j = 0; j < h; j++) {
        const shift = Math.round((rng() - 0.5) * 8)
        for (const building of city) {
            if (building.y < (h - j) * rows)
                rect(c, building.color, building.x + shift, y + j, building.width, 1)
        }
    }
    c.fillStyle = vGradient(c, y, y + h, [
        [0, '#101d33a8'],
        [0.65, '#11172880'],
        [1, '#0a111fce'],
    ])
    c.fillRect(0, y, cols * w, h)
    for (let i = 0; i < (cols * w) / 6; i++)
        rect(
            c,
            rng() < 0.13 ? '#ffde9380' : '#b8def33b',
            rng() * cols * w,
            y + 3 + rng() * (h - 4),
            2 + rng() * 10,
            0.7,
        )
    c.restore()
}

function wetFaces(c: Ctx, map: MapGrid, sources: Source[], rng: Rng, drips?: Drip[]) {
    const floors = openFloors(map)
    const { tileW: w, tileH: h } = map
    for (const { from, to, row } of surfaces(map).floors) {
        const street = row === map.rows - 1
        const y = row * h
        for (let col = from; col <= to; col++) {
            if (!street && floors[col] !== row) continue
            const x = col * w
            c.fillStyle = vGradient(c, y + 3, y + h, [
                [0, '#c7e4ff63'],
                [0.35, '#93bbdd26'],
                [1, '#6d8bc000'],
            ])
            c.fillRect(x, y + 3, w, h - 3)
            const drip = street && drips?.find((d) => d.end === y && d.x >= x && d.x < x + w)
            for (let j = 0; j < 4; j++) {
                const a = x + rng() * (w - 9),
                    b = y + 3 + rng() * 2,
                    width = 2 + rng() * 7
                if (drip && j < 2)
                    drip.strokes.push({
                        x: drip.x,
                        y: y + 6 + j * 4,
                        width: width + 5,
                        height: 0.9,
                        color: 0xd7efff,
                        alpha: 0.52,
                    })
                else rect(c, '#d7efff85', a, b, width, 0.65)
            }
            for (const source of sources) {
                const distance = y - source.y
                if (distance < 0 || distance > 185 || source.x < x - 10 || source.x > x + w + 10)
                    continue
                if (map.solid(col, row - 1)) continue
                const landing =
                    street && drips?.find((d) => d.end === y && Math.abs(d.x - source.x) < 10)
                for (let k = 0; k < 6; k++) {
                    const mid = source.x + rng() * 5 - 2.5
                    const a = Math.max(x, mid - 6 + k * 0.55),
                        b = Math.min(x + w, mid + 6 - k * 0.55)
                    c.globalAlpha = (0.57 - 0.07 * k) * (1 - distance / 240)
                    if (b <= a) continue
                    if (landing) {
                        const top = y + 3.75 + k * 2
                        const half = landing.strokes.find((line) => line.y === top)
                        if (half) {
                            const left = half.x - half.width / 2
                            half.width = b - left
                            half.x = (left + b) / 2
                            continue
                        }
                        landing.strokes.push({
                            x: (a + b) / 2,
                            y: top,
                            width: b - a,
                            height: 1.5,
                            color: parseInt(source.color.slice(1), 16),
                            alpha: c.globalAlpha,
                        })
                    } else rect(c, source.color, a, y + 3 + k * 2, b - a, 1.5)
                }
                c.globalAlpha = 1
            }
        }
    }
}
