import type { Rng } from '../../core/random'
import { disc, fill, rect, rgba, shade, vGradient } from '../canvas'
import { solidRuns, surfaces } from '../grid'
import { materialAt } from '../materials'
import type { MapGrid } from '../types'

type Ctx = CanvasRenderingContext2D

const STONES = ['#5a5452', '#5f5854', '#555050', '#625a54']
const BEAMS = ['#6a472f', '#704b32', '#64432e']
const OUTLINE = '#1c1417'
const RELIEF = '#8f8478'
const CARVING = '#93663f'
const FRINGE = '#855a39'
const GOLD = '#d6a448'
const RED = '#b43a2c'
const COBALT = '#2f5a9c'
const MOTIFS = [sun, bird, flower]
const MOTIF = { stepX: 4, stepY: 4 }

export const PLATFORMS = {
    carved(ctx: Ctx, w: number, h: number) {
        board(ctx, w, h, '#96683f')
        for (let x = 16; x < w; x += 32) {
            rosette(ctx, x, h / 2, 5, '#5a3a24', '#c79a62')
            for (const side of [-1, 1])
                fill(ctx, '#5a3a24', diamond(x + side * 11, h / 2, 2.6, 2.6))
        }
    },
    khokhloma(ctx: Ctx, w: number, h: number) {
        board(ctx, w, h, '#1d1518')
        ctx.strokeStyle = GOLD
        ctx.lineWidth = 0.8
        for (let x = 0; x < w; x += 32) {
            ctx.stroke(new Path2D(`M${x} 8 Q${x + 8} 2.6 ${x + 16} 8 T${x + 32} 8`))
            for (const [dx, y, side] of [
                [8, 9, 1],
                [24, 7, -1],
            ] as const) {
                fill(ctx, GOLD, leaf(x + dx - 3, y, -5, side * 2.6))
                fill(ctx, GOLD, leaf(x + dx + 3, y, 5, side * 2.6))
                for (const [bx, by] of [
                    [-1.5, 0],
                    [1.5, 0],
                    [0, side * 1.7],
                ] as const)
                    disc(ctx, '#cc4430', x + dx + bx, y + by, 1.35)
            }
        }
        rect(ctx, RED, 0, h - 2.6, w, 1.2)
    },
    gzhel(ctx: Ctx, w: number, h: number) {
        board(ctx, w, h, '#c3cbcb')
        rect(ctx, COBALT, 0, 2.4, w, 0.9)
        rect(ctx, COBALT, 0, h - 2.8, w, 0.9)
        for (let x = 16; x < w; x += 32) {
            for (const side of [-1, 1]) {
                fill(ctx, '#6d8fbd', leaf(x + side * 4, 8, side * 7, -1.8))
                fill(ctx, COBALT, leaf(x + side * 4, 8.4, side * 6, 2.4))
                disc(ctx, COBALT, x + side * 14, 8, 0.9)
            }
            for (let i = 0; i < 5; i++) {
                const angle = (i * Math.PI * 2) / 5 - Math.PI / 2
                disc(ctx, COBALT, x + Math.cos(angle) * 2.1, 8 + Math.sin(angle) * 2.1, 1.6)
            }
            disc(ctx, '#dfe5e3', x, 8, 1.1)
        }
    },
    embroidery(ctx: Ctx, w: number, h: number) {
        board(ctx, w, h, '#cdbf9f')
        rect(ctx, RED, 0, 2.6, w, 0.8)
        rect(ctx, RED, 0, h - 3, w, 0.8)
        for (let x = 8; x < w; x += 16) {
            const large = x % 32 === 8
            fill(ctx, RED, diamond(x, h / 2, large ? 5 : 2.4, large ? 3.8 : 2.4))
            if (large) fill(ctx, '#cdbf9f', diamond(x, h / 2, 2.4, 1.8))
        }
    },
    glazed(ctx: Ctx, w: number, h: number) {
        board(ctx, w, h, '#2f5c50')
        for (let x = 0; x < w; x += 16) {
            rect(ctx, '#20413a', x - 0.5, 1, 1, h - 2)
            rosette(ctx, x + 8, h / 2, 4.2, '#77a07e', '#d0b06a')
        }
    },
}

export function paintBricks(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of solidRuns(map)) {
        for (let start = from; start <= to; ) {
            const kind = brickAt(map, start, row)
            let end = start
            while (end < to && brickAt(map, end + 1, row) === kind) end++
            const width = (end - start + 1) * w
            if (kind === 'stone')
                paintStones(ctx, start * w, row * h, width, h, row % 2 ? w / 2 : 0, rng)
            else if (kind === 'timber') paintBeam(ctx, start * w, row * h, width, h, rng)
            start = end + 1
        }
    }
    paintMotifs(ctx, map, rng)
}

export function paintTrim(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    const { ceilings, walls } = surfaces(map)
    for (const { from, to, row } of ceilings) {
        const [left, y, width] = [from * w, (row + 1) * h, (to - from + 1) * w]
        rect(ctx, OUTLINE, left, y - 1, width, 1)
        for (let col = from; row > 0 && col <= to; col++)
            if (brickAt(map, col, row) === 'timber') paintFringe(ctx, col * w, y, w)
    }
    for (const { x, y, dx } of walls) {
        rect(ctx, OUTLINE, dx > 0 ? x - 1 : x, y, 1, h)
        const col = x / w - (dx > 0 ? 1 : 0)
        if (brickAt(map, col, y / h) === 'timber') {
            rect(ctx, '#8f6442', dx > 0 ? x - 5 : x + 1, y + 1, 4, h - 2)
            rect(ctx, '#523624', dx > 0 ? x - 6 : x + 5, y + 1, 1, h - 2)
        }
    }
}

function isGround(map: MapGrid, col: number, row: number) {
    for (let r = row + 1; r < map.rows; r++) if (!map.solid(col, r)) return false
    return true
}

function brickAt(map: MapGrid, col: number, row: number) {
    return isGround(map, col, row) ? 'stone' : materialAt(map, 'folklore', col, row)
}

function paintStones(
    ctx: Ctx,
    x: number,
    y: number,
    width: number,
    height: number,
    shift: number,
    rng: Rng,
) {
    rect(ctx, '#3d3838', x, y, width, height)
    for (let left = x - shift; left < x + width; left += 32) {
        const start = Math.max(x, left)
        const end = Math.min(x + width, left + 32)
        const color = STONES[Math.floor(rng() * STONES.length)]!
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.roundRect(start + 0.5, y + 0.5, end - start - 1, height - 1, 2)
        ctx.fill()
        rect(ctx, shade(color, 0.09), start + 2, y + 1, end - start - 4, 0.8)
    }
}

function paintBeam(ctx: Ctx, x: number, y: number, width: number, height: number, rng: Rng) {
    for (let left = x; left < x + width; ) {
        const length = Math.min(x + width - left, 64 + Math.floor(rng() * 3) * 32)
        const color = BEAMS[Math.floor(rng() * BEAMS.length)]!
        ctx.fillStyle = vGradient(ctx, y, y + height, [
            [0, shade(color, 0.1)],
            [0.2, color],
            [0.8, shade(color, -0.08)],
            [1, shade(color, -0.34)],
        ])
        ctx.fillRect(left, y, length, height)
        ctx.strokeStyle = rgba(shade(color, -0.4), 0.5)
        ctx.lineWidth = 0.6
        const notched = length >= 64 && rng() < 0.3
        for (let i = 16; notched && i < length; i += 16)
            fill(ctx, CARVING, diamond(left + i, y + 8, i % 32 ? 3.4 : 1.6, i % 32 ? 2.6 : 1.6))
        for (const line of notched ? [] : [5, 11]) {
            const from = left + 6 + rng() * 14
            const reach = Math.max(8, length - 24 - rng() * 20)
            ctx.stroke(new Path2D(`M${from} ${y + line} q${reach / 2} ${rng() * 2 - 1} ${reach} 0`))
        }
        rect(ctx, shade(color, -0.45), left + length - 0.8, y, 0.8, height)
        left += length
    }
}

function paintMotifs(ctx: Ctx, map: MapGrid, rng: Rng) {
    const { tileW: w, tileH: h } = map
    let next = Math.floor(rng() * MOTIFS.length)
    for (let row = 0; row < map.rows - 1; row += MOTIF.stepY)
        for (let col = 0; col < map.cols; col += MOTIF.stepX) {
            const c = col + Math.floor(rng() * MOTIF.stepX)
            const r = row + Math.floor(rng() * 2)
            if (r + 1 >= map.rows || ![0, 1].every((i) => map.solid(c, r + i))) continue
            if (map.solid(c - 1, r) !== map.solid(c + 1, r)) continue
            const stone = [0, 1].map((i) => isGround(map, c, r + i))
            if (stone[0] !== stone[1]) continue
            const [x, y] = [(c + 0.5) * w, (r + 1) * h]
            ctx.fillStyle = stone[0] ? '#524c4a' : '#5f3f2b'
            ctx.beginPath()
            ctx.roundRect(x - 14, y - 14, 28, 28, 3)
            ctx.fill()
            const color = stone[0] ? RELIEF : CARVING
            ctx.strokeStyle = color
            ctx.lineWidth = 0.7
            ctx.stroke()
            MOTIFS[next++ % MOTIFS.length]!(ctx, x, y, color)
        }
}

function sun(ctx: Ctx, x: number, y: number, color: string) {
    ctx.strokeStyle = color
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.arc(x, y, 9.4, 0, Math.PI * 2)
    ctx.stroke()
    rosette(ctx, x, y, 8, color, color)
}

function bird(ctx: Ctx, x: number, y: number, color: string) {
    fill(
        ctx,
        color,
        `M${x + 9} ${y - 5} L${x + 6} ${y - 6.6} Q${x + 3} ${y - 9} ${x + 1} ${y - 5.6} Q${x} ${y - 2} ${x - 4} ${y - 1} Q${x - 8} ${y - 3} ${x - 9} ${y - 8} Q${x - 11} ${y + 1} ${x - 5} ${y + 4} Q${x + 1} ${y + 7} ${x + 5} ${y + 1} Q${x + 7} ${y - 2} ${x + 6} ${y - 4}Z`,
    )
    ctx.strokeStyle = color
    ctx.lineWidth = 0.9
    ctx.stroke(
        new Path2D(
            `M${x - 1} ${y + 5} V${y + 9} M${x + 2} ${y + 4.6} V${y + 9} M${x - 6} ${y + 9} H${x + 7}`,
        ),
    )
}

function flower(ctx: Ctx, x: number, y: number, color: string) {
    rect(ctx, color, x - 0.5, y - 3, 1, 12)
    for (const side of [-1, 1]) {
        fill(ctx, color, leaf(x, y + 7, side * 8, -4))
        fill(ctx, color, leaf(x, y + 1, side * 7, -4))
        fill(ctx, color, leaf(x, y - 3, side * 4, -6))
    }
    fill(ctx, color, diamond(x, y - 6.4, 1.8, 3.4))
}

function rosette(ctx: Ctx, x: number, y: number, r: number, petal: string, heart: string) {
    for (let i = 0; i < 6; i++) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate((i * Math.PI) / 3)
        fill(ctx, petal, `M0 0 Q${r * 0.5} ${-r * 0.34} ${r} 0 Q${r * 0.5} ${r * 0.34} 0 0Z`)
        ctx.restore()
    }
    disc(ctx, heart, x, y, r * 0.2)
}

function paintFringe(ctx: Ctx, x: number, y: number, width: number) {
    rect(ctx, FRINGE, x, y - 2.4, width, 2.4)
    for (let left = x; left < x + width; left += 16) {
        fill(
            ctx,
            FRINGE,
            `M${left} ${y} H${left + 16} Q${left + 15} ${y + 2.4} ${left + 11} ${y + 2} L${left + 8} ${y + 5} L${left + 5} ${y + 2} Q${left + 1} ${y + 2.4} ${left} ${y}Z`,
        )
        disc(ctx, '#4a3021', left + 8, y + 1.2, 0.9)
    }
}

function board(ctx: Ctx, w: number, h: number, color: string) {
    rect(ctx, color, 0, 0, w, h)
    rect(ctx, shade(color, 0.16), 0, 1, w, 0.8)
    rect(ctx, shade(color, -0.3), 0, h - 1.6, w, 1.6)
}

function diamond(x: number, y: number, rx: number, ry: number) {
    return `M${x} ${y - ry} L${x + rx} ${y} L${x} ${y + ry} L${x - rx} ${y}Z`
}

function leaf(x: number, y: number, dx: number, dy: number) {
    return `M${x} ${y} Q${x + dx * 0.2} ${y + dy} ${x + dx} ${y + dy} Q${x + dx * 0.8} ${y} ${x} ${y}Z`
}
