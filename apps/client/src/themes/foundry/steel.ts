import { hash2, type Rng } from '../../core/random'
import { createArt, disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { surfaces, type Run } from '../grid'
import { materialAt, materials, paintPlatforms } from '../materials'
import type { BreezeArt, MapGrid } from '../types'
import { line, neon, rivet, type Ctx } from './draw'
import { C } from './palette'

const TONES = ['#55637c', '#4c5a72', '#5d6b83', '#505d77', '#496274', '#625f70']
const NARROW = 18
const BAND = 13
const PANELS = [furnaceDoor, fan, valve]

const PLATFORMS = { hazard, furnace, pipes }

export function paintSteel(ctx: Ctx, map: MapGrid, rng: Rng, breeze?: BreezeArt[]) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of solidRuns(map)) {
        const end = (to + 1) * w
        for (let x = from * w; x < end;) {
            const left = end - x
            const width = left < 40 ? left : Math.floor(18 + rng() * 22)
            plate(ctx, x, row * h, width, h, rng)
            x += width
        }
    }
    shadeMass(ctx, map)
    paintPanels(ctx, map, rng, breeze)
    paintBrackets(ctx, map)
    paintPlatforms(ctx, map, 'foundry', PLATFORMS)
    paintTeams(ctx, map)
    paintEdges(ctx, map)
}

export function tubeRuns(map: MapGrid, seed: number) {
    return surfaces(map).platforms.filter(
        (run) =>
            materialAt(map, 'foundry', run.from, run.row) === materials.foundry[0] &&
            hash2(run.from, run.row, seed) < 0.6 &&
            map.team(run.from, run.row) === 'neutral',
    )
}

export function paintTubes(ctx: Ctx, map: MapGrid, runs: Run[]) {
    for (const { row, from, to } of runs) {
        const width = (to - from + 1) * map.tileW
        ctx.save()
        ctx.translate(from * map.tileW, row * map.tileH)
        ctx.beginPath()
        ctx.rect(0, 3, width, map.tileH - 5)
        ctx.clip()
        chassis(ctx, width, map.tileH)
        caps(ctx, width, map.tileH)
        ctx.restore()
        const x0 = from * map.tileW + 8
        const x1 = (to + 1) * map.tileW - 8
        const y = row * map.tileH + 8.6
        neon(ctx, C.cyan, `M${x0 + 1} ${y}H${x1 - 1}`, 1.7)
        for (let x = x0; x <= x1; x += (x1 - x0) / (to - from + 1)) {
            rect(ctx, '#8696b0', x - 1.2, y - 2.4, 2.4, 4.8)
            rect(ctx, '#2a3447', x - 1.2, y + 1, 2.4, 1.4)
        }
    }
}

export function paintFrame(ctx: Ctx, w: number, h: number) {
    const side = 24
    for (const [x, y, fw, fh] of [
        [0, 0, w, BAND],
        [0, h - BAND, w, BAND],
        [0, 0, side, h],
        [w - side, 0, side, h],
    ] as const)
        rect(ctx, '#192232', x, y, fw, fh)
    line(ctx, '#0a0f18', `M${side} ${BAND}H${w - side}V${h - BAND}H${side}Z`, 2)
    line(
        ctx,
        '#71829f',
        `M${side - 1.4} ${BAND - 1.4}H${w - side + 1.4}V${h - BAND + 1.4}H${side - 1.4}Z`,
        0.8,
    )
    line(ctx, '#4b5a75', `M.6 .6H${w - 0.6}V${h - 0.6}H.6Z`, 1.2)
    for (const flip of [false, true]) {
        ctx.save()
        if (flip) {
            ctx.translate(w, 0)
            ctx.scale(-1, 1)
        }
        trussColumn(ctx, h)
        ctx.restore()
    }
    for (const flip of [false, true]) {
        ctx.save()
        if (flip) {
            ctx.translate(0, h)
            ctx.scale(1, -1)
        }
        for (let x = 56; x < w - 50; x += 32) {
            rivet(ctx, x, 2.8, 0.7)
            rivet(ctx, x, 10, 0.7)
        }
        ctx.restore()
    }
    const inset = 6.4
    const bend = 9
    for (const [sx, sy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
    ] as const) {
        ctx.save()
        ctx.translate(sx * w, sy * h)
        ctx.scale(sx ? -1 : 1, sy ? -1 : 1)
        cornerPlate(ctx)
        ctx.restore()
    }
    neon(
        ctx,
        C.cyan,
        `M${w / 2 - 24} ${inset}H${inset + bend}Q${inset} ${inset} ${inset} ${inset + bend}V${h - inset - bend}Q${inset} ${h - inset} ${inset + bend} ${h - inset}H${w - inset - bend}Q${w - inset} ${h - inset} ${w - inset} ${h - inset - bend}V${inset + bend}Q${w - inset} ${inset} ${w - inset - bend} ${inset}H${w / 2 + 24}`,
        1.7,
        0.75,
    )
    for (let x = w / 6; x < w - 20; x += w / 6) {
        if (Math.abs(x - w / 2) > 30) clamp(ctx, x, inset, 0)
        clamp(ctx, x, h - inset, 0)
    }
    for (let y = h / 5; y < h - 20; y += h / 5) {
        clamp(ctx, inset, y, Math.PI / 2)
        clamp(ctx, w - inset, y, Math.PI / 2)
    }
    fill(ctx, '#2b374c', `M${w / 2 - 27} 0H${w / 2 + 27}L${w / 2 + 21} 12.6H${w / 2 - 21}Z`)
    line(ctx, '#8798b4', `M${w / 2 - 27} .6L${w / 2 - 21} 12.2H${w / 2 + 21}L${w / 2 + 27} .6`, 0.8)
    neon(
        ctx,
        C.amber,
        `M${w / 2 - 13} 6.4H${w / 2 - 5}M${w / 2 + 5} 6.4H${w / 2 + 13}M${w / 2} 3.6L${w / 2 + 2.6} 6.4L${w / 2} 9.2L${w / 2 - 2.6} 6.4Z`,
        1.3,
    )
}

function plate(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng, plain = false) {
    const tone = shade(TONES[Math.floor(rng() * TONES.length)]!, rng() * 0.12 - 0.1)
    rect(ctx, '#111825', x, y, w, h)
    ctx.save()
    ctx.translate(x + 0.4, y + 0.4)
    const [pw, ph] = [w - 0.8, h - 0.8]
    const cut = 1.6 + rng() * 1.4
    const shape = new Path2D(
        `M${cut} 0H${pw - 1}L${pw} 1V${ph - cut}L${pw - cut} ${ph}H1L0 ${ph - 1}V${cut}Z`,
    )
    ctx.fillStyle = vGradient(ctx, 0, ph, [
        [0, shade(tone, 0.2)],
        [0.2, tone],
        [0.75, shade(tone, -0.2)],
        [1, shade(tone, -0.42)],
    ])
    ctx.fill(shape)
    ctx.save()
    ctx.clip(shape)
    for (let i = 0; i < w / 3; i++) {
        const a = rng() * pw
        rect(
            ctx,
            rng() < 0.5 ? '#dbe8ff14' : '#0a101c26',
            a,
            1 + rng() * (ph - 2),
            2 + rng() * 7,
            0.4,
        )
    }
    if (rng() < 0.18) {
        const a = 3 + rng() * (pw - 8)
        ctx.fillStyle = vGradient(ctx, 2, ph, [
            [0, '#a2604433'],
            [1, '#a2604400'],
        ])
        ctx.fillRect(a, 2, 1.6 + rng() * 3, ph)
    }
    ctx.restore()
    line(ctx, '#c3d6f266', `M.5 ${ph - 2}V${cut}L${cut} .5H${pw - 1.4}`, 0.6)
    line(ctx, '#080d1688', `M${pw - 0.4} 2V${ph - cut}L${pw - cut} ${ph - 0.4}H2`, 0.7)
    for (const at of [3, pw - 3]) {
        rivet(ctx, at, 3.6, 0.62)
        rivet(ctx, at, ph - 3.4, 0.62)
    }
    if (w > NARROW && !plain) feature(ctx, pw, ph, rng)
    ctx.restore()
}

function feature(ctx: Ctx, w: number, h: number, rng: Rng) {
    const kind = rng()
    const x = w / 2
    if (kind < 0.12) {
        rect(ctx, '#101724', x - 6, 4, 12, h - 8)
        for (let y = 5; y < h - 4.4; y += 2) rect(ctx, '#7d8da8', x - 5.4, y, 10.8, 0.7)
    } else if (kind < 0.22) {
        line(ctx, '#1b2536', `M6 4L${w - 6} ${h - 4}M${w - 6} 4L6 ${h - 4}`, 2.2)
        line(ctx, '#7f8faa', `M6 3.4L${w - 6} ${h - 4.6}M${w - 6} 3.4L6 ${h - 4.6}`, 0.7)
    } else if (kind < 0.32) {
        for (let i = 0; i < 5; i++)
            rect(ctx, '#c6d3e74d', x - 5 + i * 2.2, h / 2 - 1.8, i % 2 ? 0.7 : 1.3, 3.8)
    } else if (kind < 0.4) {
        disc(ctx, '#121a28', x, h / 2, 3.6)
        disc(ctx, '#91a0b8', x, h / 2, 2.9)
        disc(ctx, '#273246', x, h / 2, 2.2)
        line(ctx, C.amber, `M${x} ${h / 2}l1.2 -1.4`, 0.7)
    } else if (kind < 0.47) {
        rect(ctx, '#101724', x - 4.6, h / 2 - 1.8, 9.2, 3.6)
        for (const [i, color] of ['#5fe0ea', '#5fe0ea', C.amber].entries())
            rect(ctx, color, x - 3.5 + i * 2.6, h / 2 - 0.8, 1.6, 1.6)
    }
}

function shadeMass(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of solidRuns(map))
        for (let col = from; col <= to; col++) {
            const near = [-1, 0, 1].some((dx) =>
                [-1, 0, 1].some((dy) => {
                    const [c, r] = [col + dx, row + dy]
                    return c >= 0 && r >= 0 && c < map.cols && r < map.rows && !map.solid(c, r)
                }),
            )
            rect(ctx, near ? '#0d14220f' : '#0d142270', col * w, row * h, w, h)
        }
}

function paintPanels(ctx: Ctx, map: MapGrid, rng: Rng, breeze?: BreezeArt[]) {
    const { tileW: w, tileH: h, cols, rows } = map
    let next = Math.floor(rng() * PANELS.length)
    for (const { row, from, to } of surfaces(map).floors) {
        if (row + 2 >= rows) continue
        for (let col = Math.max(1, from); col <= Math.min(cols - 2, to); col++) {
            const plain = [0, 1].every(
                (r) => map.solid(col, row + r) && map.team(col, row + r) === 'neutral',
            )
            if (!plain || rng() > 0.42) continue
            for (const r of [row, row + 1]) plate(ctx, col * w, r * h, w, h, rng, true)
            ctx.save()
            ctx.translate((col + 0.5) * w, (row + 1) * h + 1.4)
            PANELS[next++ % PANELS.length]!(ctx, breeze)
            ctx.restore()
            col++
        }
    }
}

function inset(
    ctx: Ctx,
    breeze: BreezeArt[],
    kind: 'rotor' | 'guard' | 'fire',
    size: number,
    offset: number,
    height = size,
) {
    const { a: density, e, f } = ctx.getTransform()
    const { canvas, ctx: brush } = createArt(size, height, density)
    brush.translate(size / 2, height / 2)
    breeze.push({ kind, canvas, density, x: e / density, y: f / density + offset, pin: height / 2 })
    return brush
}

function furnaceDoor(ctx: Ctx, breeze?: BreezeArt[]) {
    const door = 'M-10 -7L-7 -10H7L10 -7V8L7 11H-7L-10 8Z'
    fill(ctx, '#111824', door)
    line(ctx, '#8b9bb6', door, 1.2)
    ctx.fillStyle = radial(ctx, 0, 1, 11, [
        [0, '#ffd88f'],
        [0.45, '#f08a38'],
        [1, '#7a2c22'],
    ])
    ctx.beginPath()
    ctx.roundRect(-7, -7, 14, 15, 2)
    ctx.fill()
    for (let y = -5; y < 8; y += 3) rect(ctx, '#1c2434', -7.4, y, 14.8, 1.5)
    rect(ctx, '#33425a', -1.2, -8, 2.4, 17)
    if (breeze) {
        const heat = inset(ctx, breeze, 'fire', 14, 2.5, 13)
        heat.translate(0, -2.5)
        for (const x of [-6.6, 1.3]) {
            for (let y = -3.5; y < 7; y += 3) rect(heat, '#fff0ae', x, y, 5.3, 1.5)
            rect(heat, '#ff9944', x, 8, 4.6, 0.8)
        }
    }
    for (const [x, y] of [
        [-8.4, -5],
        [8.4, -5],
        [-8.4, 6],
        [8.4, 6],
    ] as const)
        rivet(ctx, x, y, 0.6)
}

function fan(ctx: Ctx, breeze?: BreezeArt[]) {
    disc(ctx, '#0f1622', 0, 0.4, 11)
    line(ctx, '#8b9bb6', 'M10.4 .4A10.4 10.4 0 1 1 -10.4 .4A10.4 10.4 0 1 1 10.4 .4Z', 1.1)
    if (breeze) {
        rotor(inset(ctx, breeze, 'rotor', 20, 0.4))
        guard(inset(ctx, breeze, 'guard', 21, 0.4, 10))
    } else {
        ctx.translate(0, 0.4)
        rotor(ctx)
        guard(ctx)
    }
}

function rotor(ctx: Ctx) {
    ctx.save()
    for (let i = 0; i < 6; i++) {
        fill(ctx, i === 0 ? '#a7afad' : '#61738d', 'M0 -1.4Q3 -5.6 7.6 -5.2Q7.4 -1.4 1.4 .2Z')
        if (i === 0) line(ctx, '#ead3a2', 'M5 -4.6L6 -2.6', 1.2)
        line(ctx, '#b9c9dd', 'M1 -2Q4 -5 7.2 -5', 0.5)
        ctx.rotate(Math.PI / 3)
    }
    ctx.restore()
}

function guard(ctx: Ctx) {
    disc(ctx, '#1a2333', 0, 0, 3)
    disc(ctx, '#92a2bb', 0, 0, 1.9)
    line(ctx, '#0f162299', 'M-10 -4H10M-10 4H10', 0.8)
}

function valve(ctx: Ctx) {
    rect(ctx, '#111824', -11, -9, 22, 19)
    line(ctx, '#8b9bb6', 'M-11 -9H11V10H-11Z', 1)
    for (const [x, color] of [
        [-6, '#4f7f8a'],
        [0, '#8d6750'],
        [6, '#4f7f8a'],
    ] as const) {
        ctx.fillStyle = hGradient(ctx, x - 2.3, x + 2.3, [
            [0, shade(color, -0.35)],
            [0.35, shade(color, 0.25)],
            [1, shade(color, -0.6)],
        ])
        ctx.fillRect(x - 2.3, -8.4, 4.6, 17.8)
        for (const y of [-6, 6]) rect(ctx, '#7d8da8', x - 2.8, y, 5.6, 1.4)
    }
    disc(ctx, '#111824', 0, 0.6, 5)
    line(ctx, '#c98a45', 'M3.8 .6A3.8 3.8 0 1 1 -3.8 .6A3.8 3.8 0 1 1 3.8 .6Z', 1.2)
    line(ctx, '#c98a45', 'M-2.7 -2.1L2.7 3.3M2.7 -2.1L-2.7 3.3', 0.8)
    disc(ctx, '#e6b878', 0, 0.6, 1)
}

function paintBrackets(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).supports)
        for (const side of [1, -1]) {
            ctx.save()
            ctx.translate((side === 1 ? from : to + 1) * w + side * 2, (row + 1) * h)
            ctx.scale(side, 1)
            const web = 'M0 0H25L20 3.4Q7 5 5 15L0 17Z'
            fill(ctx, '#2f3c53', web)
            line(ctx, '#8393ae', web, 0.8)
            disc(ctx, '#121a28', 8, 4.4, 1.9)
            disc(ctx, '#121a28', 3.3, 8.4, 1.3)
            rivet(ctx, 15, 2, 0.6)
            rivet(ctx, 2, 13, 0.6)
            ctx.restore()
        }
}

function hazard(ctx: Ctx, w: number, h: number) {
    chassis(ctx, w, h)
    ctx.save()
    ctx.beginPath()
    ctx.rect(4, 4.4, w - 8, h - 8.4)
    ctx.clip()
    rect(ctx, '#c98a35', 0, 0, w, h)
    for (let x = -h; x < w; x += 11)
        fill(ctx, '#1b2130', `M${x} ${h}L${x + h} 0h5.5L${x + 5.5} ${h}Z`)
    for (let i = 0; i < w / 2; i++)
        rect(
            ctx,
            i % 2 ? '#0f152055' : '#f6d59a40',
            4 + ((i * 37) % (w - 8)),
            4 + ((i * 13) % (h - 7)),
            1 + (i % 4),
            0.5,
        )
    rect(ctx, '#ffe0a033', 0, 4.4, w, 1)
    ctx.restore()
    caps(ctx, w, h)
}

function furnace(ctx: Ctx, w: number, h: number) {
    chassis(ctx, w, h)
    ctx.fillStyle = vGradient(ctx, 4, h - 3, [
        [0, '#a23f24'],
        [0.5, '#ffb65c'],
        [1, '#d9642c'],
    ])
    ctx.fillRect(4, 4.6, w - 8, h - 8.6)
    for (let x = 8; x < w - 4; x += 6) {
        fill(ctx, '#1c2536', `M${x} ${h - 4}l3 ${8.6 - h}h2.6l-3 ${h - 8.6}Z`)
        line(ctx, '#7d8da8', `M${x + 0.3} ${h - 4.6}l3 ${9.4 - h}`, 0.45)
    }
    caps(ctx, w, h)
}

function pipes(ctx: Ctx, w: number, h: number) {
    chassis(ctx, w, h)
    for (const [i, color] of ['#4f7f8a', '#b0714a', '#5d6d88'].entries()) {
        const y = 3 + i * 3.7
        ctx.fillStyle = vGradient(ctx, y, y + 3.5, [
            [0, shade(color, 0.12)],
            [0.3, shade(color, 0.42)],
            [0.55, color],
            [1, shade(color, -0.6)],
        ])
        ctx.fillRect(3, y, w - 6, 3.5)
    }
    for (let x = 16; x < w - 8; x += 16) {
        rect(ctx, '#111824', x - 2, 2.4, 4, h - 4)
        rect(ctx, '#8595af', x - 1.3, 2.4, 1, h - 4.4)
        rect(ctx, '#55647d', x - 0.3, 2.4, 1.5, h - 4.4)
    }
    caps(ctx, w, h)
}

function chassis(ctx: Ctx, w: number, h: number) {
    rect(ctx, '#0f1622', 0, 0, w, h)
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#65758f'],
        [0.4, '#3d4a62'],
        [1, '#232d3f'],
    ])
    ctx.fillRect(0.5, 1, w - 1, h - 1.6)
    rect(ctx, '#0f1622', 3, 3.6, w - 6, h - 6.8)
}

function caps(ctx: Ctx, w: number, h: number) {
    for (const x of [0.5, w - 6.5]) {
        ctx.fillStyle = vGradient(ctx, 0, h, [
            [0, '#7c8ca7'],
            [1, '#36435a'],
        ])
        ctx.fillRect(x, 1, 6, h - 1.6)
        rivet(ctx, x + 3, 5.4, 0.8)
        rivet(ctx, x + 3, h - 4.4, 0.8)
    }
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of solidRuns(map))
        for (let col = from; col <= to; col++) {
            const team = map.team(col, row)
            if (team !== 'red' && team !== 'blue') continue
            const color = team === 'red' ? C.teamRed : C.teamBlue
            rect(ctx, shade(color, -0.25), col * w, row * h + 3, w, h - 5)
            rect(ctx, shade(color, 0.45), col * w, row * h + 3, w, 1.6)
        }
}

function paintEdges(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (const { row, from, to } of surfaces(map).floors) {
        const [x, y, width] = [from * w, row * h, (to - from + 1) * w]
        rect(ctx, '#0b1019aa', x, y + 2, width, 1)
        rect(ctx, '#8fa2c0', x, y, width, 2.2)
        rect(ctx, '#e3eefc', x, y, width, 1)
    }
    for (const { row, from, to } of surfaces(map).ceilings) {
        ctx.fillStyle = vGradient(ctx, (row + 1) * h - 4, (row + 1) * h, [
            [0, rgba(C.edgeDark, 0)],
            [1, rgba(C.edgeDark, 0.85)],
        ])
        ctx.fillRect(from * w, (row + 1) * h - 4, (to - from + 1) * w, 4)
    }
}

function trussColumn(ctx: Ctx, h: number) {
    rect(ctx, '#0d1420', 12, BAND, 9, h - BAND * 2)
    const step = 15
    let web = ''
    for (let y = BAND; y < h - BAND; y += step * 2)
        web += `M12.6 ${y}L20.4 ${y + step}L12.6 ${y + step * 2}`
    line(ctx, '#2f3d55', web, 2.6)
    line(ctx, '#6e7f9b', web, 0.7)
    rect(ctx, '#3f4d66', 11, BAND, 1.6, h - BAND * 2)
    rect(ctx, '#3f4d66', 20.4, BAND, 1.6, h - BAND * 2)
    for (let y = BAND + step; y < h - BAND; y += step * 2) rivet(ctx, 20.6, y, 0.8)
}

function cornerPlate(ctx: Ctx) {
    const plate = 'M0 0H46L36 14H26V36L14 46H0Z'
    fill(ctx, '#2b374c', plate)
    line(ctx, '#8798b4', plate, 0.9)
    for (const [x, y] of [
        [34, 4],
        [30, 10.4],
        [4, 34],
        [10.6, 38],
    ] as const)
        rivet(ctx, x, y, 1)
    disc(ctx, '#111824', 17, 18, 7)
    ctx.save()
    ctx.translate(17, 18)
    for (let i = 0; i < 8; i++) {
        rect(ctx, '#7b8ba6', -1.3, -6.6, 2.6, 3)
        ctx.rotate(Math.PI / 4)
    }
    ctx.restore()
    disc(ctx, '#7b8ba6', 17, 18, 4.8)
    disc(ctx, '#1b2536', 17, 18, 3)
    disc(ctx, '#ffb347', 17, 18, 1.5)
}

function clamp(ctx: Ctx, x: number, y: number, turn: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    rect(ctx, '#111824', -4, -3.6, 8, 7.2)
    rect(ctx, '#7b8ba6', -3.2, -3, 6.4, 6)
    rect(ctx, '#3b4960', -3.2, 0, 6.4, 3)
    rivet(ctx, 0, 0, 0.8)
    ctx.restore()
}

function solidRuns(map: MapGrid) {
    const runs: Run[] = []
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const from = col
            while (col + 1 < map.cols && map.solid(col + 1, row)) col++
            runs.push({ row, from, to: col })
        }
    return runs
}
