import type { Rng } from '../../core/random'
import { disc, fill, glow, rect, shade, stroke, vGradient } from '../canvas'
import type { MapGrid } from '../types'

type Ctx = CanvasRenderingContext2D

const GALLERY = { top: 0.24, foot: 0.43 }
const FLOOR = 0.76
const HAIR = ['#0e2a33', '#13323b', '#0f2c2f', '#1a3339']

export function paintGallery(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#0d2833'],
        [0.3, '#18434c'],
        [0.7, '#1b4a50'],
        [1, '#0f2c34'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintSkylight(ctx, w, h, rng)
    paintWindows(ctx, w, h, rng)
}

export function paintTheatre(ctx: Ctx, map: MapGrid, w: number, h: number, rng: Rng) {
    const size = Math.min(w, h * 1.34)
    const s = size / 640
    const floor = h * FLOOR
    const { x, y } = operatingSpot(map, floor, s)
    const lampY = y - 170 * s
    paintWall(ctx, w, h, rng)
    for (const side of [-1, 1]) {
        paintDoors(ctx, w / 2 + side * size * 0.33, floor, s)
        paintLightboxes(ctx, w / 2 + side * size * 0.15, h * 0.56, s, side)
    }
    paintFloor(ctx, w, h)
    paintBeam(ctx, x, lampY, y, s)
    paintTrolley(ctx, x - 98 * s, y, s)
    paintMonitor(ctx, x + 92 * s, y - 4 * s, s)
    paintTable(ctx, x, y, s)
    paintSurgicalLamp(ctx, x, lampY, s)
}

function operatingSpot(map: MapGrid, floor: number, s: number) {
    const { cols, rows, tileW, tileH } = map
    let best = { x: 0, y: 0, cost: Infinity }
    for (let col = 5; col <= cols - 5; col++)
        for (let row = Math.ceil((floor + 18 * s) / tileH); row < rows; row++) {
            const x = col * tileW,
                y = row * tileH
            let cost = Math.abs(col / cols - 0.5) * 10 + Math.abs(y - floor - 46 * s) / tileH
            for (let r = Math.floor((y - 66 * s) / tileH); r < row; r++)
                for (let c = Math.floor((x - 68 * s) / tileW); c < (x + 68 * s) / tileW; c++)
                    if (map.solid(c, r)) cost += 4
                    else if (map.reserved?.(c, r)) cost += 1
            if (cost < best.cost) best = { x, y, cost }
        }
    return best
}

function paintSkylight(ctx: Ctx, w: number, h: number, rng: Rng) {
    const x = w / 2,
        foot = h * 0.215,
        rx = Math.min(w, h * 1.34) * 0.34,
        ry = h * 0.2
    ctx.save()
    const arch = new Path2D(`M${x - rx} ${foot}A${rx} ${ry} 0 0 1 ${x + rx} ${foot}Z`)
    ctx.fillStyle = vGradient(ctx, foot - ry, foot, [
        [0, '#1c3d5c'],
        [1, '#35677a'],
    ])
    ctx.fill(arch)
    ctx.clip(arch)
    glow(ctx, x + rx * 0.36, foot - ry * 0.46, ry * 0.9, '#e9f6ee', 0.42)
    disc(ctx, '#d6e8df', x + rx * 0.36, foot - ry * 0.46, ry * 0.15)
    disc(ctx, '#bcd3cd', x + rx * 0.34, foot - ry * 0.49, ry * 0.035)
    disc(ctx, '#bcd3cd', x + rx * 0.385, foot - ry * 0.42, ry * 0.025)
    for (let i = 0; i < 34; i++)
        disc(ctx, '#e5f5f05e', x + (rng() * 2 - 1) * rx, foot - rng() * ry, 0.3 + rng() * 0.5)
    ctx.fillStyle = '#4e8391'
    for (const [dx, dy, r] of [
        [-0.5, 0.2, 0.2],
        [-0.34, 0.26, 0.26],
        [-0.16, 0.18, 0.18],
        [0.62, 0.12, 0.18],
    ] as const) {
        ctx.globalAlpha = 0.34
        ctx.beginPath()
        ctx.ellipse(x + rx * dx, foot - ry * dy, rx * r, ry * r * 0.6, 0, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.globalAlpha = 1
    for (let i = -5; i <= 5; i++)
        stroke(
            ctx,
            `M${x + i * rx * 0.075} ${foot - ry * 0.34}L${x + i * rx * 0.24} ${foot - ry * 1.1}`,
            '#12303c',
            1.7,
        )
    for (const k of [0.34, 0.7])
        stroke(
            ctx,
            `M${x - rx * k * 1.02} ${foot}A${rx * k} ${ry * k} 0 0 1 ${x + rx * k * 1.02} ${foot}`,
            '#12303c',
            1.6,
        )
    ctx.restore()
    stroke(ctx, `M${x - rx} ${foot}A${rx} ${ry} 0 0 1 ${x + rx} ${foot}`, '#2f6068', 4)
    stroke(ctx, `M${x - rx} ${foot}A${rx} ${ry} 0 0 1 ${x + rx} ${foot}`, '#5f9693', 0.8)
    for (let i = 0; i <= 14; i++) {
        const a = Math.PI + (i * Math.PI) / 14
        disc(ctx, '#6fa39c', x + Math.cos(a) * rx, foot + Math.sin(a) * ry, 1)
    }
}

function paintWindows(ctx: Ctx, w: number, h: number, rng: Rng) {
    const top = h * GALLERY.top,
        foot = h * GALLERY.foot,
        tall = foot - top
    rect(ctx, '#12343d', 0, top - 9, w, tall + 22)
    rect(ctx, '#3a6c70', 0, top - 9, w, 1.2)
    ctx.fillStyle = vGradient(ctx, top, foot, [
        [0, '#5a7a68'],
        [0.5, '#4a6f66'],
        [1, '#2c5655'],
    ])
    ctx.fillRect(0, top, w, tall)
    const pane = w / Math.round(w / 92)
    for (let x = pane / 2; x < w; x += pane) {
        glow(ctx, x, top + 3, tall * 0.72, '#ffe3a4', 0.3)
        fill(ctx, '#2b4d4d', `M${x - 9} ${top}h18l-4 4h-10Z`)
        rect(ctx, '#f0dca6', x - 4.6, top + 4, 9.2, 1.2)
    }
    for (const [row, scale] of [0.84, 1].entries())
        for (let x = 8 + row * 9; x < w; x += 19 + rng() * 9)
            watcher(ctx, x, foot + 3 - (1 - row) * 13, scale * (h / 480), row, rng)
    for (let x = 0; x <= w + 1; x += pane) {
        rect(ctx, '#143841', x - 2, top, 4, tall)
        rect(ctx, '#3f7476', x - 2, top, 0.8, tall)
    }
    ctx.save()
    ctx.globalAlpha = 0.09
    for (let x = pane * 0.3; x < w; x += pane)
        fill(
            ctx,
            '#e8fff6',
            `M${x} ${top}h${pane * 0.2}L${x - pane * 0.02} ${foot}h${-pane * 0.2}Z`,
        )
    ctx.restore()
    rect(ctx, '#2a5a60', 0, foot, w, 5)
    rect(ctx, '#6d9f97', 0, foot, w, 1)
    rect(ctx, '#12343d', 0, foot + 5, w, 8)
}

function watcher(ctx: Ctx, x: number, y: number, s: number, near: number, rng: Rng) {
    const body = near ? '#17414a' : '#275653'
    const pick = rng()
    const lean = (rng() - 0.5) * 2
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    fill(ctx, body, `M-8 0Q-8.4 -11 -3 -12.6H3Q8.4 -11 8 0Z`)
    fill(ctx, shade(body, 0.14), 'M-2.6 -12.6L0 -8L2.6 -12.6Z')
    const hair = near ? HAIR[Math.floor(rng() * HAIR.length)]! : '#1f4a49'
    disc(ctx, shade(body, 0.2), lean, -17, 4)
    fill(
        ctx,
        hair,
        `M${lean - 4.4} -16.4Q${lean - 5} -22 ${lean} -22T${lean + 4.4} -16.4Q${lean} -19.6 ${lean - 4.4} -16.4Z`,
    )
    if (pick < 0.18) disc(ctx, hair, lean - 1, -23, 2.1)
    else if (pick < 0.34)
        fill(ctx, '#517f78', `M${lean - 4.6} -18Q${lean} -24.6 ${lean + 4.6} -18Z`)
    if (near && pick > 0.72) {
        fill(ctx, '#a8604f', 'M2.4 -8.4H8L7.2 -1.6H3.2Z')
        rect(ctx, '#d6c9a0', 3.6, -8, 0.9, 6)
        rect(ctx, '#d6c9a0', 5.6, -8, 0.9, 6)
        for (const [px, py] of [
            [3, -9],
            [5, -9.8],
            [7, -9],
        ] as const)
            disc(ctx, '#e8dcae', px, py, 1.2)
    } else if (near && pick > 0.52) {
        rect(ctx, '#c9c3a4', -5, -7, 6.4, 6.6)
        rect(ctx, '#6d8a80', -4, -5.6, 4.4, 0.6)
        rect(ctx, '#6d8a80', -4, -3.9, 3.4, 0.6)
    }
    ctx.restore()
}

function paintWall(ctx: Ctx, w: number, h: number, rng: Rng) {
    const top = h * GALLERY.foot + 13,
        foot = h * FLOOR
    ctx.fillStyle = vGradient(ctx, top, foot, [
        [0, '#1f5257'],
        [0.4, '#28636388'.slice(0, 7)],
        [1, '#1c4a50'],
    ])
    ctx.fillRect(0, top, w, foot - top)
    for (let y = top, i = 0; y < foot; y += 7, i++) {
        rect(ctx, '#143f4666', 0, y, w, 0.7)
        for (let x = i % 2 ? 7 : 0; x < w; x += 14) {
            rect(ctx, '#143f4650', x, y, 0.7, 7)
            const k = rng()
            if (k < 0.16) rect(ctx, '#4a8b8422', x + 0.7, y + 0.7, 13.3, 6.3)
            else if (k > 0.9) rect(ctx, '#0e323a44', x + 0.7, y + 0.7, 13.3, 6.3)
        }
    }
    rect(ctx, '#143c44', 0, top + 14, w, 5)
    for (let x = 3; x < w; x += 7) rect(ctx, x % 2 ? '#4f8d83' : '#8a7d5c', x, top + 15, 4, 3)
    rect(ctx, '#143d45', 0, foot - 7, w, 7)
    rect(ctx, '#3d7674', 0, foot - 7, w, 0.9)
}

function paintDoors(ctx: Ctx, x: number, y: number, s: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    rect(ctx, '#123840', -31, -99, 62, 99)
    stroke(ctx, 'M-30 0V-98H30V0', '#5c918a', 1.4)
    rect(ctx, '#0d2a32', -24, -110, 48, 9)
    ctx.font = '800 6.5px Rajdhani, "Arial Narrow", Arial'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#d97a62'
    ctx.fillText('QUIET PLEASE', 0, -103.2, 44)
    for (const side of [-1, 1]) {
        ctx.save()
        ctx.scale(side, 1)
        ctx.fillStyle = vGradient(ctx, -96, 0, [
            [0, '#3a7472'],
            [1, '#255558'],
        ])
        ctx.fillRect(1, -96, 27, 96)
        rect(ctx, '#4f8d86', 1, -96, 27, 1)
        glow(ctx, 14.5, -70, 17, '#ffe2a2', 0.28)
        disc(ctx, '#173f46', 14.5, -70, 9.6)
        disc(ctx, '#b7ae7f', 14.5, -70, 7.8)
        stroke(ctx, 'M8 -66L17 -77M12 -63.6L21.6 -75', '#e4dcb0', 0.9)
        rect(ctx, '#173f46', 3.4, -50, 2, 16)
        rect(ctx, '#78a8a0', 5.4, -20, 19, 15)
        rect(ctx, '#5b8f89', 5.4, -20, 19, 1.2)
        ctx.restore()
    }
    ctx.restore()
}

function paintLightboxes(ctx: Ctx, x: number, y: number, s: number, side: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    glow(ctx, 0, 0, 52, '#9fe6ee', 0.2)
    rect(ctx, '#123840', -35, -21, 70, 42)
    for (const at of [-17, 17]) {
        ctx.save()
        ctx.translate(at, 0)
        rect(ctx, '#7fb9bc', -15.4, -18.4, 30.8, 36.8)
        rect(ctx, '#17424d', -13.6, -16.6, 27.2, 33.2)
        if (side < 0 && at < 0) ribsWithDuck(ctx)
        else if (side < 0) handWithRing(ctx)
        else if (at < 0) skullWithThought(ctx)
        else footWithPin(ctx)
        ctx.restore()
    }
    ctx.restore()
}

const BONE = '#a9d8d6'

function ribsWithDuck(ctx: Ctx) {
    stroke(ctx, 'M0 -15V15', BONE, 2)
    for (let i = 0; i < 5; i++) {
        const y = -11 + i * 4.4,
            r = 8 + Math.min(i, 2) * 1.2
        stroke(
            ctx,
            `M0 ${y}Q${-r} ${y - 2} ${-r - 1} ${y + 4}M0 ${y}Q${r} ${y - 2} ${r + 1} ${y + 4}`,
            BONE,
            1.2,
        )
    }
    fill(
        ctx,
        '#ffd873',
        'M-1 9Q-1 5 2.6 5.4Q2 1.4 5 1.4Q8 1.6 7.6 4.4L10 5.4L7.4 6Q9.6 12 4 12H2Q-1 11.6 -1 9Z',
    )
    disc(ctx, '#17424d', 5.6, 3.8, 0.6)
}

function handWithRing(ctx: Ctx) {
    for (const [x, y, k] of [
        [-8, 0, -0.5],
        [-4.4, -7, -0.18],
        [0, -9, 0],
        [4.2, -7.6, 0.16],
        [7.6, -3, 0.34],
    ] as const) {
        stroke(ctx, `M${x * 0.4} 8L${x * 0.8} ${y + 9}`, BONE, 1.7)
        stroke(
            ctx,
            `M${x * 0.82} ${y + 7.4}L${x + k * 4} ${y + 1.6}M${x + k * 5} ${y}L${x + k * 8} ${y - 4}`,
            BONE,
            1.5,
        )
    }
    stroke(ctx, 'M-2.4 9V16M2.4 9V16', BONE, 2.2)
    stroke(ctx, 'M2.4 -1.4L7 -0.4', '#ffd873', 1.8)
}

function skullWithThought(ctx: Ctx) {
    fill(ctx, BONE, 'M-9 0Q-10 -13 1 -13Q11 -12.4 10 -1L11 3L8 4V9H1V13H-5V6Q-9 4 -9 0Z')
    disc(ctx, '#17424d', 6, -1, 2.2)
    stroke(ctx, 'M2 6H8', '#17424d', 0.9)
    disc(ctx, '#17424d', -1, -5.4, 5)
    fill(ctx, '#ffd873', 'M-3.8 -5.4H1.4V-3.4Q1.2 -1.8 -1.2 -1.8Q-3.8 -1.8 -3.8 -3.4Z')
    stroke(ctx, 'M1.4 -5Q3.4 -4.6 1.4 -3M-2.4 -6.6V-8M-0.2 -6.6V-8.4', '#ffd873', 0.8)
}

function footWithPin(ctx: Ctx) {
    stroke(ctx, 'M-6 -15L-5 3M-2 -15L-1.6 3', BONE, 2.2)
    fill(ctx, BONE, 'M-9 4Q-9 1 -4 2L3 4.4L2 8L-7 10Q-10 9 -9 4Z')
    for (let i = 0; i < 4; i++)
        stroke(
            ctx,
            `M${3 + i * 0.2} ${4.6 + i * 1.5}L${8 - i * 0.4} ${7 + i * 1.3}M${9.4 - i * 0.4} ${7.8 + i * 1.2}l2 .8`,
            BONE,
            1.1,
        )
    stroke(ctx, 'M-12 -2.6H4M-12 -5V0M4 -4.4V-0.8', '#ffd873', 1.3)
}

function paintFloor(ctx: Ctx, w: number, h: number) {
    const top = h * FLOOR,
        x = w / 2
    ctx.fillStyle = vGradient(ctx, top, h, [
        [0, '#2b6464'],
        [1, '#153c44'],
    ])
    ctx.fillRect(0, top, w, h - top)
    const rows = 7
    const depth = (i: number) => top + (h - top) * Math.pow(i / rows, 1.7)
    for (let i = 0; i < rows; i++) {
        const a = depth(i),
            b = depth(i + 1)
        const ka = 26 + ((a - top) / (h - top)) * 34,
            kb = 26 + ((b - top) / (h - top)) * 34
        for (let c = -22; c < 22; c++) {
            if ((c + i) % 2) continue
            fill(
                ctx,
                '#0f363e6e',
                `M${x + c * ka} ${a}H${x + (c + 1) * ka}L${x + (c + 1) * kb} ${b}H${x + c * kb}Z`,
            )
        }
    }
    rect(ctx, '#0d2c34', 0, top, w, 1.4)
}

function paintBeam(ctx: Ctx, x: number, top: number, foot: number, s: number) {
    ctx.save()
    ctx.fillStyle = vGradient(ctx, top, foot, [
        [0, '#fff2cc48'],
        [1, '#fff2cc10'],
    ])
    ctx.fill(new Path2D(`M${x - 34 * s} ${top}H${x + 34 * s}L${x + 88 * s} ${foot}H${x - 88 * s}Z`))
    ctx.translate(x, foot)
    ctx.scale(1, 0.2)
    glow(ctx, 0, 0, 112 * s, '#fff0c4', 0.4)
    ctx.restore()
}

function paintSurgicalLamp(ctx: Ctx, x: number, y: number, s: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    stroke(ctx, `M0 ${-y / s}V-48M0 -48L-22 -38L-13 -14M0 -48L30 -44L37 -24`, '#143b44', 5)
    stroke(ctx, `M0 ${-y / s}V-48M0 -48L-22 -38L-13 -14M0 -48L30 -44L37 -24`, '#6d9d9a', 2.6)
    for (const [px, py] of [
        [0, -48],
        [-22, -38],
        [30, -44],
    ] as const) {
        disc(ctx, '#143b44', px, py, 4)
        disc(ctx, '#8db8b1', px, py, 2.4)
    }
    head(ctx, 46, -14, 17, -0.24)
    head(ctx, -8, 0, 34, 0)
    ctx.restore()
}

function head(ctx: Ctx, x: number, y: number, r: number, turn: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(turn)
    glow(ctx, 0, 6, r * 1.7, '#fff0c0', 0.3)
    fill(ctx, '#143b44', `M${-r - 1.4} 2Q${-r * 0.8} ${-r * 0.46} 0 ${-r * 0.46}T${r + 1.4} 2Z`)
    fill(ctx, '#7fada8', `M${-r} 1Q${-r * 0.8} ${-r * 0.4} 0 ${-r * 0.4}T${r} 1Z`)
    stroke(ctx, `M${-r * 0.8} ${-r * 0.14}Q${-r * 0.5} ${-r * 0.32} 0 ${-r * 0.33}`, '#c5ded4', 1)
    ctx.fillStyle = '#2d5f63'
    ctx.beginPath()
    ctx.ellipse(0, 1.6, r, r * 0.2, 0, 0, Math.PI * 2)
    ctx.fill()
    for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = '#fff6da'
        ctx.beginPath()
        ctx.ellipse(i * r * 0.36, 2 + (i % 2 ? 0.8 : 0), r * 0.14, r * 0.09, 0, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.restore()
}

function paintTable(ctx: Ctx, x: number, y: number, s: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.globalAlpha = 0.86
    rect(ctx, '#1b474e', -6, -22, 12, 20)
    rect(ctx, '#48797a', -4.4, -22, 2, 20)
    fill(ctx, '#17424a', 'M-24 2L-16 -4H16L24 2Z')
    rect(ctx, '#1a464d', -66, -28, 132, 7)
    rect(ctx, '#7fada6', -66, -28, 132, 1.4)
    fill(ctx, '#4f8f88', 'M-60 -35H58Q63 -35 63 -31V-27H-64V-31Q-64 -35 -60 -35Z')
    bear(ctx)
    fill(
        ctx,
        '#64a298',
        'M-6 -46Q10 -53 30 -47Q46 -44 54 -36V-20L46 -23L36 -18L26 -23L14 -18L4 -23L-6 -19Z',
    )
    stroke(ctx, 'M2 -46Q0 -34 4 -24M18 -49Q15 -36 14 -20M34 -45Q37 -34 36 -20', '#3c7a75', 1.1)
    stroke(ctx, 'M-6 -46Q10 -53 30 -47Q46 -44 54 -36', '#a5d3c4', 1)
    ctx.restore()
}

function bear(ctx: Ctx) {
    const fur = '#a57a52'
    fill(ctx, '#d9d8c2', 'M-62 -40Q-60 -44 -44 -43Q-30 -43 -30 -37V-34H-62Z')
    fill(ctx, fur, 'M-32 -36Q-30 -50 -14 -50Q2 -50 4 -38V-34H-32Z')
    disc(ctx, fur, -52, -56, 5)
    disc(ctx, '#d3a878', -52, -56, 2.6)
    disc(ctx, fur, -33, -58, 5)
    disc(ctx, '#d3a878', -33, -58, 2.6)
    disc(ctx, fur, -42, -48, 12)
    disc(ctx, '#d6b083', -39, -45, 5.2)
    fill(ctx, '#33262a', 'M-41.4 -48H-36.8L-39 -45.4Z')
    stroke(ctx, 'M-47.5 -52.5l3 3m0 -3l-3 3', '#33262a', 1.2)
    disc(ctx, '#33262a', -34.4, -51, 1.3)
    stroke(ctx, 'M-37 -42L-27 -47', '#f3f0e0', 1.8)
    stroke(ctx, 'M-29.6 -45.7L-27 -47', '#e2574f', 1.8)
    fill(ctx, '#efe8d2', 'M-54 -52Q-46 -62 -32 -57L-31 -53.6Q-44 -58 -53.4 -48Z')
    fill(ctx, fur, 'M-18 -46Q-24 -58 -18 -60Q-12 -59 -9 -48Z')
    stroke(ctx, 'M-24 -38l3 -3m0 3l-3 -3M-17 -40l3 -3m0 3l-3 -3', '#6d4a34', 1)
}

function paintMonitor(ctx: Ctx, x: number, y: number, s: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.globalAlpha = 0.9
    stroke(ctx, 'M0 0V-52M-13 1L0 -6L13 1', '#5d8f8c', 2.4)
    glow(ctx, 0, -66, 34, '#6dffc0', 0.2)
    rect(ctx, '#5d8f8c', -22, -82, 44, 32)
    rect(ctx, '#0b2a30', -19.6, -79.6, 39.2, 27)
    stroke(ctx, 'M-18 -70H-10L-8 -73L-5.6 -64L-3 -78L0 -66L2 -70H18', '#6dffc0', 1.2)
    stroke(ctx, 'M-18 -60Q-14 -65 -10 -60T-2 -60T6 -60T14 -60L18 -61', '#ffd873', 1)
    disc(ctx, '#e2574f', 15, -76, 1.4)
    ctx.restore()
}

function paintTrolley(ctx: Ctx, x: number, y: number, s: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.globalAlpha = 0.9
    stroke(ctx, 'M-20 -36V-3M20 -36V-3', '#5d8f8c', 2)
    rect(ctx, '#7fada6', -23, -37, 46, 2.4)
    rect(ctx, '#4e807f', -21, -16, 42, 2)
    for (const at of [-20, 20]) disc(ctx, '#12343b', at, -1.6, 2.4)
    stroke(ctx, 'M-18 -39L-8 -39M-4 -38V-47M0 -38L5 -46', '#cfe3dc', 1.4)
    fill(ctx, '#b5cfc7', 'M8 -46H19L17 -37H10Z')
    fill(ctx, '#c98f45', 'M-15 -28H-3V-16H-15Z')
    rect(ctx, '#e9e6d2', -13, -25, 8, 5)
    fill(ctx, '#8fb5ad', 'M2 -26H16V-16H2Z')
    ctx.restore()
}
