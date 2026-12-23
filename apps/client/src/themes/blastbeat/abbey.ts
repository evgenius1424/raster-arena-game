import type { Rng } from '../../core/random'
import { disc, fill, radial, rect, rgba, vGradient } from '../canvas'
import type { MapGrid } from '../types'
import { weepingAngel } from './angel'
import { circle, line, type Ctx } from './draw'
import { petals } from './flora'

const DECK = 0.735

export function paintAbbey(ctx: Ctx, map: MapGrid, rng: Rng) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#110d1e'],
        [0.22, '#282040'],
        [0.46, '#4a3a66'],
        [0.64, '#6e4468'],
        [0.78, '#3a1c32'],
        [1, '#150c18'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintMoon(ctx, w * 0.42, h * 0.165, Math.min(w, h) * 0.105)
    paintClouds(ctx, w, h, rng)
    lightning(ctx, w * 0.24, -8, h * 0.52, -0.1, rng)
    lightning(ctx, w * 0.78, -8, h * 0.44, 0.12, rng)
    paintSpires(ctx, w, h, rng)
    paintTrees(ctx, w, h, rng)
    paintGraves(ctx, w, h, rng)
    paintRavens(ctx, w, h, rng)
}

export function paintGig(ctx: Ctx, map: MapGrid, rng: Rng) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const u = Math.min(w / 640, h / 480)
    const deck = h * DECK
    paintBacklight(ctx, w, h, deck)
    paintLancets(ctx, w / 2, deck - 96 * u, deck, 104 * u)
    weepingAngel(ctx, w / 2, deck + 6 * u, u * 1.06)
    paintBackline(ctx, w, deck, u, rng)
    paintKit(ctx, w / 2, deck - 14 * u, u)
    paintBand(ctx, w, deck, u)
    paintDeck(ctx, w, h, deck, u)
    paintArrays(ctx, w, h, u)
    paintTruss(ctx, w, h, u)
    paintPyro(ctx, w, deck, u, rng)
    paintCrowd(ctx, w, h, deck, u, rng)
    petals(ctx, w, h, 26, rng)
}

function paintMoon(ctx: Ctx, x: number, y: number, r: number) {
    ctx.fillStyle = radial(ctx, x, y, r * 3.4, [
        [0, '#ff5a6470'],
        [0.3, '#d8405a40'],
        [1, '#d8405a00'],
    ])
    ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8)
    ctx.fillStyle = radial(ctx, x - r * 0.25, y - r * 0.25, r * 1.35, [
        [0, '#e88078'],
        [0.65, '#c04a54'],
        [1, '#7c2440'],
    ])
    ctx.fill(new Path2D(circle(x, y, r)))
    for (const [dx, dy, s] of [
        [-0.42, -0.28, 0.24],
        [0.28, 0.12, 0.3],
        [-0.12, 0.5, 0.2],
        [0.46, -0.45, 0.14],
        [-0.6, 0.3, 0.12],
        [0.05, -0.55, 0.13],
        [0.62, 0.42, 0.1],
    ] as const) {
        disc(ctx, '#7c244048', x + dx * r, y + dy * r, s * r)
        disc(ctx, '#7c244030', x + dx * r + s * r * 0.3, y + dy * r, s * r * 0.6)
    }
}

function lightning(
    ctx: Ctx,
    x: number,
    y: number,
    long: number,
    lean: number,
    rng: Rng,
    width = 1.2,
) {
    let [px, py] = [x, y]
    let path = `M${px} ${py}`
    const steps = 9
    for (let i = 0; i < steps; i++) {
        px += (rng() - 0.5) * long * 0.16 + (lean * long) / steps
        py += (long / steps) * (0.7 + rng() * 0.6)
        path += `L${px} ${py}`
        if (width > 1 && rng() < 0.28)
            lightning(
                ctx,
                px,
                py,
                long * (0.2 + rng() * 0.25),
                rng() < 0.5 ? -0.7 : 0.7,
                rng,
                width * 0.5,
            )
    }
    line(ctx, '#b48cff1c', path, width * 6)
    line(ctx, '#c4a4ff2c', path, width * 3.4)
    line(ctx, '#e6daffa8', path, width)
}

function paintSpires(ctx: Ctx, w: number, h: number, rng: Rng) {
    const base = h * 0.76
    for (const [at, top, half, tone] of [
        [0.3, 0.3, 0.035, '#33284a'],
        [0.7, 0.34, 0.04, '#33284a'],
        [0.41, 0.12, 0.03, '#1a1228'],
        [0.345, 0.25, 0.022, '#1a1228'],
        [0.615, 0.27, 0.026, '#1a1228'],
        [0.665, 0.33, 0.022, '#1a1228'],
    ] as const) {
        const [x, y, r] = [w * at, h * top, w * half]
        fill(
            ctx,
            tone,
            `M${x - r} ${base}V${y + r * 2.6}L${x - r * 0.75} ${y + r * 2.4}L${x} ${y}L${x + r * 0.75} ${y + r * 2.4}L${x + r} ${y + r * 2.6}V${base}Z`,
        )
        for (const side of [-1, 1]) {
            fill(
                ctx,
                tone,
                `M${x + side * r - 3} ${y + r * 2.8}l3 ${-r * 1.3}l3 ${r * 1.3}V${base}h-6Z`,
            )
            for (let k = 0; k < 5; k++)
                disc(
                    ctx,
                    tone,
                    x + side * r * 0.75 * (k / 5) + side * 1.6,
                    y + r * 2.4 * (k / 5) + 3,
                    1.7,
                )
        }
        line(
            ctx,
            rgba('#e0667a', 0.4),
            `M${x} ${y}L${x + r * 0.75} ${y + r * 2.4}L${x + r} ${y + r * 2.6}V${base}`,
            0.8,
        )
        for (let wy = y + r * 3.4; wy < base - 20; wy += r * 2.7) {
            const lit = rng() < 0.4
            fill(
                ctx,
                lit ? '#8c3448' : '#17102a',
                `M${x - r * 0.36} ${wy + r * 1.7}V${wy + r * 0.5}Q${x - r * 0.3} ${wy} ${x} ${wy - r * 0.3}Q${x + r * 0.3} ${wy} ${x + r * 0.36} ${wy + r * 0.5}V${wy + r * 1.7}Z`,
            )
            line(ctx, tone, `M${x} ${wy - r * 0.3}V${wy + r * 1.7}`, 1)
        }
    }
    let wall = `M${w * 0.32} ${base}V${h * 0.44}`
    for (let i = 0; i <= 16; i++)
        wall += `L${w * (0.32 + i * 0.0225)} ${h * (0.44 + (i % 2 ? 0.03 : 0) + rng() * 0.05)}`
    fill(ctx, '#1a1228', `${wall}V${base}Z`)
    ctx.fillStyle = vGradient(ctx, h * 0.42, base, [
        [0, '#8a4a7000'],
        [1, '#a0445a58'],
    ])
    ctx.fillRect(0, h * 0.42, w, base - h * 0.42)
}

function paintTrees(ctx: Ctx, w: number, h: number, rng: Rng) {
    const grow = (x: number, y: number, long: number, angle: number, width: number) => {
        const [ex, ey] = [x + Math.cos(angle) * long, y + Math.sin(angle) * long]
        line(
            ctx,
            '#1c142a',
            `M${x} ${y}Q${(x + ex) / 2 + (rng() - 0.5) * long * 0.4} ${(y + ey) / 2} ${ex} ${ey}`,
            width,
        )
        if (width < 0.7) return
        for (const turn of [-0.5, 0.42])
            grow(
                ex,
                ey,
                long * (0.62 + rng() * 0.2),
                angle + turn + (rng() - 0.5) * 0.4,
                width * 0.62,
            )
    }
    for (const [at, size] of [
        [0.19, 1],
        [0.83, 1.1],
        [0.27, 0.7],
    ] as const)
        grow(w * at, h * 0.72, h * 0.115 * size, -Math.PI / 2 + (rng() - 0.5) * 0.3, 6 * size)
}

function paintGraves(ctx: Ctx, w: number, h: number, rng: Rng) {
    const base = h * 0.745
    for (let i = 0; i < 20; i++) {
        const side = i % 2 ? 1 : 0
        const x = w * (side ? 0.68 + rng() * 0.28 : 0.04 + rng() * 0.28)
        const [half, tall] = [5 + rng() * 5, 14 + rng() * 22]
        ctx.save()
        ctx.translate(x, base)
        ctx.rotate((rng() - 0.5) * 0.24)
        if (rng() < 0.4)
            fill(
                ctx,
                '#251b36',
                `M-2 0V${-tall - 9}h4V0ZM${-half} ${-tall}h${half * 2}v4h${-half * 2}Z`,
            )
        else
            fill(
                ctx,
                '#251b36',
                `M${-half} 4V${-tall + half}Q${-half} ${-tall} 0 ${-tall}Q${half} ${-tall} ${half} ${-tall + half}V4Z`,
            )
        line(
            ctx,
            '#7a5478',
            `M${-half * 0.5} ${-tall + 9}h${half}M${-half * 0.5} ${-tall + 12}h${half * 0.7}`,
            0.7,
        )
        ctx.restore()
    }
    for (const from of [0, w * 0.68]) {
        const to = from + w * 0.32
        line(ctx, '#140e20', `M${from} ${base - 34}H${to}M${from} ${base - 6}H${to}`, 1.6)
        for (let x = from + 3; x < to; x += 7) {
            line(ctx, '#140e20', `M${x} ${base}V${base - 42}`, 1.3)
            fill(ctx, '#140e20', `M${x - 1.8} ${base - 41}l1.800 -6l1.800 6Z`)
        }
    }
}

function paintClouds(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < 26; i++) {
        const y = h * (0.04 + rng() * 0.56)
        const x = rng() * w
        const long = w * (0.1 + rng() * 0.22)
        const tall = 2 + rng() * 5
        ctx.fillStyle = rgba(rng() < 0.6 ? '#17112a' : '#a86a9c', 0.08 + rng() * 0.12)
        ctx.beginPath()
        ctx.ellipse(x, y, long, tall, 0, 0, Math.PI * 2)
        ctx.ellipse(x + long * 0.3, y - tall, long * 0.5, tall, 0, 0, Math.PI * 2)
        ctx.fill()
    }
}

function paintRavens(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < 16; i++) {
        const [x, y, s] = [w * (0.12 + rng() * 0.76), h * (0.06 + rng() * 0.3), 2.5 + rng() * 4]
        const lift = 0.3 + rng() * 0.7
        fill(
            ctx,
            '#120c1e',
            `M${x - 2 * s} ${y - lift * s}Q${x - s} ${y - lift * s * 1.2} ${x} ${y}Q${x + s} ${y - lift * s * 1.2} ${x + 2 * s} ${y - lift * s}Q${x + s * 0.8} ${y - lift * s * 0.4} ${x + s * 0.3} ${y + s * 0.4}L${x - s * 0.3} ${y + s * 0.4}Q${x - s * 0.8} ${y - lift * s * 0.4} ${x - 2 * s} ${y - lift * s}Z`,
        )
    }
}

function paintLancets(ctx: Ctx, x: number, top: number, base: number, r: number) {
    for (const i of [-2.4, -1.5, 1.5, 2.4]) {
        const cx = x + i * r * 0.44
        const half = r * 0.14
        const path = `M${cx - half} ${base}V${top + half * 1.6}Q${cx - half * 0.9} ${top + half * 0.5} ${cx} ${top}Q${cx + half * 0.9} ${top + half * 0.5} ${cx + half} ${top + half * 1.6}V${base}Z`
        ctx.fillStyle = vGradient(ctx, top, base, [
            [0, '#7a2440'],
            [1, '#c0404a'],
        ])
        ctx.fill(new Path2D(path))
        line(ctx, '#26101a', path, 2.6)
        line(
            ctx,
            '#26101a',
            `M${cx} ${top}V${base}M${cx - half} ${top + half * 3.4}H${cx + half}M${cx - half} ${top + half * 5.6}H${cx + half}`,
            1.1,
        )
        line(
            ctx,
            rgba('#e0667a', 0.5),
            `M${cx - half - 2} ${base}V${top + half * 1.6}Q${cx - half} ${top} ${cx} ${top - 3}`,
            0.8,
        )
    }
}

function paintBacklight(ctx: Ctx, w: number, h: number, deck: number) {
    const [x, y, r] = [w / 2, deck - h * 0.06, w * 0.4]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, 0.5)
    ctx.fillStyle = radial(ctx, 0, 0, r, [
        [0, '#ff6a7060'],
        [0.4, '#d0405840'],
        [1, '#d0405800'],
    ])
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.restore()
}

function paintBackline(ctx: Ctx, w: number, deck: number, u: number, rng: Rng) {
    const s = 25 * u
    for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
            const x = w / 2 + side * (62 * u + i * (s + 1.5)) - s / 2
            const stack = i === 4 ? 1 : 2
            for (let k = 0; k < stack; k++) cab(ctx, x, deck - (k + 1) * s, s)
            const top = deck - stack * s
            rect(ctx, '#17111f', x + 1, top - 8 * u, s - 2, 8 * u)
            rect(ctx, '#a08aa0', x + 3, top - 6 * u, s - 6, 3.4 * u)
            for (let k = 0; k < 5; k++)
                disc(ctx, '#2a161c', x + 5 * u + k * 3.2 * u, top - 4.3 * u, 0.9 * u)
            disc(ctx, rng() < 0.8 ? '#ff6a58' : '#5a2a2a', x + s - 5 * u, top - 4.3 * u, 1.1 * u)
        }
}

function cab(ctx: Ctx, x: number, y: number, s: number) {
    rect(ctx, '#17111f', x, y, s, s)
    rect(ctx, '#332a40', x + s * 0.07, y + s * 0.07, s * 0.86, s * 0.86)
    for (const dx of [0.3, 0.7])
        for (const dy of [0.3, 0.7]) {
            disc(ctx, '#221a2c', x + dx * s, y + dy * s, s * 0.17)
            disc(ctx, '#5a4c6a', x + dx * s, y + dy * s, s * 0.055)
        }
    line(ctx, '#70617f', `M${x + 1} ${y + 0.6}H${x + s - 1}`, 0.7)
}

function paintKit(ctx: Ctx, x: number, base: number, u: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    fill(ctx, '#20121a', 'M-50 0H50L54 14H-54Z')
    line(ctx, '#7a4a48', 'M-50 0H50', 1)
    disc(ctx, '#221a2c', 0, -52, 5.4)
    fill(ctx, '#221a2c', 'M-9 -26Q-9 -46 0 -46.600Q9 -46 9 -26Z')
    line(ctx, '#221a2c', 'M-8 -42L-19 -52L-15 -62M8 -42L20 -48L25 -58', 3.4)
    line(ctx, '#b9a0b4', 'M-15 -62L-10 -72M25 -58L22 -69', 1)
    fill(ctx, '#221a2c', 'M-5 -55Q-12 -52 -13 -42L-8 -46L-4 -52ZM4 -56Q10 -56 12 -48L6 -51Z')
    for (const [cx, cy, cw, tilt] of [
        [-40, -47, 15, -0.18],
        [40, -46, 15, 0.18],
        [-24, -60, 11, -0.1],
        [54, -30, 12, 0.24],
        [-53, -27, 11, -0.2],
    ] as const) {
        line(ctx, '#3b222a', `M${cx} ${cy}L${cx * 0.96} 0`, 1.3)
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(tilt)
        ctx.fillStyle = vGradient(ctx, -2, 2, [
            [0, '#b9a0b4'],
            [1, '#5f4c68'],
        ])
        ctx.beginPath()
        ctx.ellipse(0, 0, cw, 1.8, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
    }
    for (const [tx, ty, r] of [
        [-13, -31, 8],
        [6, -32, 8.6],
    ] as const) {
        rect(ctx, '#7c2a34', tx - r, ty - 5, r * 2, 11)
        rect(ctx, '#d8c0b0', tx - r, ty - 5.6, r * 2, 1.7)
        rect(ctx, '#a88a80', tx - r, ty + 5, r * 2, 1.2)
    }
    rect(ctx, '#7c2a34', 38, -22, 21, 20)
    rect(ctx, '#d8c0b0', 38, -23, 21, 1.7)
    for (const kx of [-17, 17]) {
        disc(ctx, '#17111f', kx, -14.4, 16)
        disc(ctx, '#c9a898', kx, -14.4, 15)
        disc(ctx, '#7c2a34', kx, -14.4, 13.6)
        disc(ctx, '#d8ccd8', kx, -14.4, 12)
        ctx.save()
        ctx.translate(kx, -14.6)
        emblem(ctx, '#5a1a26')
        ctx.restore()
    }
    ctx.restore()
}

export function emblem(ctx: Ctx, ink: string) {
    for (const f of [-1, 1])
        fill(
            ctx,
            ink,
            `M${2.4 * f} 1Q${4 * f} -6 ${10 * f} -7Q${10 * f} -4.6 ${8.8 * f} -3.6Q${9.8 * f} -2 ${8 * f} -.8Q${8.4 * f} .8 ${6.2 * f} 1.6Q${6 * f} 3.4 ${2.4 * f} 3.2Z`,
        )
    fill(
        ctx,
        ink,
        'M-4 -1Q-4 -5.600 0 -5.800Q4 -5.600 4 -1Q3.800 1.400 2.600 2L2.400 5Q0 6.200 -2.400 5L-2.600 2Q-3.800 1.400 -4 -1Z',
    )
    disc(ctx, '#e0ccb8', -1.6, -0.6, 1)
    disc(ctx, '#e0ccb8', 1.6, -0.6, 1)
}

function paintBand(ctx: Ctx, w: number, deck: number, u: number) {
    for (const [at, flip, pose] of [
        [0.325, 1, 0],
        [0.5, 1, 1],
        [0.675, -1, 0],
    ] as const) {
        if (pose) continue
        ctx.save()
        ctx.translate(w * at, deck)
        ctx.scale(u * flip * 1.15, u * 1.15)
        const body = '#1a1326'
        line(ctx, body, 'M-3 -17L-11 0M3 -17L11 0', 5)
        fill(ctx, body, 'M-7 -16Q-9 -30 1 -33Q9 -31 6.600 -16Z')
        fill(ctx, body, 'M2 -31Q8 -40 14 -36Q18 -31 12 -27Q20 -26 20 -14Q14 -22 6 -26Z')
        fill(ctx, '#8c2c44', 'M-12 -10L-5 -19L4 -20L6 -17L-1 -15L-3 -6L-6 -12Z')
        line(ctx, '#6a5670', 'M2 -18.600L25 -29', 1.8)
        fill(ctx, '#8c2c44', 'M24 -31L31 -34L28 -27Z')
        line(ctx, body, 'M3 -29L13 -23L17 -25M-4 -29L-10 -21L-2 -17', 3)
        line(ctx, rgba('#c8a0e0', 0.5), 'M-7.400 -18Q-8.600 -29 .6 -33', 0.9)
        ctx.restore()
    }
}

function paintDeck(ctx: Ctx, w: number, h: number, deck: number, u: number) {
    rect(ctx, '#190d15', 0, deck, w, h - deck)
    rect(ctx, '#8d7896', w * 0.14, deck, w * 0.72, 1.4)
    rect(ctx, '#2a161f', w * 0.14, deck + 1.4, w * 0.72, 17 * u)
    for (let x = w * 0.16; x < w * 0.85; x += 34 * u) {
        fill(ctx, '#140e1c', `M${x} ${deck + 18 * u}v${-11 * u}l3 -3h${20 * u}l3 3v${11 * u}Z`)
        line(ctx, '#5a3438', `M${x + 3} ${deck + 5 * u}h${20 * u}`, 0.8)
    }
}

function paintArrays(ctx: Ctx, w: number, h: number, u: number) {
    for (const side of [-1, 1]) {
        const x = w * (0.5 + side * 0.385)
        line(ctx, '#2a161f', `M${x - 8} 0V${h * 0.2}M${x + 8} 0V${h * 0.2}`, 1.2)
        for (let i = 0; i < 8; i++) {
            ctx.save()
            ctx.translate(x - side * i * i * 0.32 * u, h * 0.2 + i * 11.4 * u)
            ctx.rotate(side * i * 0.025)
            rect(ctx, '#140e1c', -17 * u, 0, 34 * u, 10.6 * u)
            rect(ctx, '#2e263a', -15.4 * u, 1.6 * u, 30.8 * u, 7.4 * u)
            for (const at of [-9, 9]) disc(ctx, '#1a1424', at * u, 5.3 * u, 3 * u)
            rect(ctx, '#5a4e70', -17 * u, 0, 34 * u, 0.8)
            ctx.restore()
        }
    }
}

function paintTruss(ctx: Ctx, w: number, h: number, u: number) {
    const y = h * 0.135
    const [x0, x1] = [w * 0.17, w * 0.83]
    const beams = 9
    for (let i = 0; i < beams; i++) {
        const x = x0 + ((i + 0.5) / beams) * (x1 - x0)
        const aim = x + (i - (beams - 1) / 2) * -24 * u + (i % 2 ? 26 : -26) * u
        ctx.fillStyle = vGradient(ctx, y, h * DECK, [
            [0, i % 2 ? '#a070ff66' : '#ff405a66'],
            [0.5, i % 2 ? '#a070ff26' : '#ff405a26'],
            [1, i % 2 ? '#a070ff00' : '#ff405a00'],
        ])
        fillPath(ctx, `M${x - 2} ${y + 8}H${x + 2}L${aim + 25 * u} ${h * DECK}H${aim - 25 * u}Z`)
    }
    let web = ''
    for (let x = x0; x < x1 - 1; x += 11) web += `M${x} ${y + 7}L${x + 5.5} ${y}L${x + 11} ${y + 7}`
    line(ctx, '#221a30', web, 1)
    for (const dy of [0, 7]) {
        line(ctx, '#221a30', `M${x0} ${y + dy}H${x1}`, 2.2)
        line(ctx, '#7a6c92', `M${x0} ${y + dy - 0.6}H${x1}`, 0.6)
    }
    for (let i = 0; i < beams; i++) {
        const x = x0 + ((i + 0.5) / beams) * (x1 - x0)
        fill(ctx, '#17111f', `M${x - 4} ${y + 6}h8l1.600 8h-11.200Z`)
        ctx.fillStyle = radial(ctx, x, y + 14, 13, [
            [0, '#fff4e0d0'],
            [0.25, '#ffd8b060'],
            [1, '#ffd8b000'],
        ])
        ctx.fillRect(x - 13, y + 1, 26, 26)
        disc(ctx, '#fff8ea', x, y + 13.6, 2.6)
    }
}

function paintPyro(ctx: Ctx, w: number, deck: number, u: number, rng: Rng) {
    for (const at of [0.235, 0.765]) {
        const x = w * at
        const tall = 74 * u
        ctx.fillStyle = radial(ctx, x, deck - tall * 0.4, tall, [
            [0, '#ffb45a66'],
            [1, '#ff7a3a00'],
        ])
        ctx.fillRect(x - tall, deck - tall * 1.4, tall * 2, tall * 1.4)
        for (const [size, color] of [
            [1, '#d9502e'],
            [0.72, '#f59a3e'],
            [0.42, '#ffe6a4'],
        ] as const) {
            const [t, b] = [tall * size, 9 * u * size]
            fill(
                ctx,
                rgba(color, 0.85),
                `M${x - b * 0.5} ${deck}Q${x - b * 1.7} ${deck - t * 0.4} ${x - b * 0.3} ${deck - t * 0.66}Q${x - b * 0.9} ${deck - t * 0.8} ${x + b * (rng() - 0.5)} ${deck - t}Q${x + b * 0.2} ${deck - t * 0.8} ${x + b * 0.8} ${deck - t * 0.7}Q${x + b * 1.9} ${deck - t * 0.36} ${x + b * 0.5} ${deck}Z`,
            )
        }
    }
}

function paintCrowd(ctx: Ctx, w: number, h: number, deck: number, u: number, rng: Rng) {
    const rows = [
        { y: deck + 22 * u, s: 0.62, tone: '#53283f' },
        { y: deck + 38 * u, s: 0.8, tone: '#3f1e34' },
        { y: deck + 60 * u, s: 1.05, tone: '#2c1628' },
        { y: deck + 88 * u, s: 1.4, tone: '#1c0f1c' },
    ]
    for (const [i, { y, s, tone }] of rows.entries()) {
        const k = s * u
        for (let x = -6 + rng() * 8; x < w + 10; x += (11 + rng() * 5) * k) {
            const dy = y + (rng() - 0.5) * 9 * k
            person(ctx, x, dy, k, tone, rng)
        }
        rect(ctx, tone, 0, y + 14 * k, w, h)
        if (i === 1) surfer(ctx, w * 0.6, y - 19 * k, u)
    }
}

function person(ctx: Ctx, x: number, y: number, k: number, tone: string, rng: Rng) {
    const rim = rgba('#ffab78', 0.42)
    disc(ctx, tone, x, y, 4.2 * k)
    fill(
        ctx,
        tone,
        `M${x - 8 * k} ${y + 20 * k}Q${x - 8.4 * k} ${y + 5 * k} ${x} ${y + 4 * k}Q${x + 8.4 * k} ${y + 5 * k} ${x + 8 * k} ${y + 20 * k}Z`,
    )
    line(
        ctx,
        rim,
        `M${x - 3.4 * k} ${y - 2.2 * k}Q${x} ${y - 5.8 * k} ${x + 3.4 * k} ${y - 2.2 * k}`,
        0.8 * k,
    )
    const pick = rng()
    if (pick < 0.16)
        for (let i = -2; i < 3; i++)
            fill(
                ctx,
                tone,
                `M${x + i * 1.4 * k - k} ${y - 3 * k}L${x + i * 2 * k} ${y - 9 * k}L${x + i * 1.4 * k + k} ${y - 3 * k}Z`,
            )
    else if (pick < 0.4)
        fill(
            ctx,
            tone,
            `M${x - 4.4 * k} ${y - k}Q${x - 7 * k} ${y + 8 * k} ${x - 5 * k} ${y + 12 * k}H${x + 5 * k}Q${x + 7 * k} ${y + 8 * k} ${x + 4.4 * k} ${y - k}Z`,
        )
    if (rng() > 0.42) return
    const side = rng() < 0.5 ? -1 : 1
    const [hx, hy] = [x + side * (6 + rng() * 4) * k, y - (12 + rng() * 9) * k]
    line(ctx, tone, `M${x + side * 6 * k} ${y + 8 * k}L${hx} ${hy}`, 3 * k)
    disc(ctx, tone, hx, hy, 2.2 * k)
    const hand = rng()
    if (hand < 0.62)
        line(
            ctx,
            tone,
            `M${hx - 1.5 * k} ${hy}l${-0.5 * k} ${-5.4 * k}M${hx + 1.5 * k} ${hy}l${0.5 * k} ${-4.8 * k}`,
            1.3 * k,
        )
    else if (hand < 0.74) {
        ctx.fillStyle = radial(ctx, hx, hy - 5 * k, 8 * k, [
            [0, '#ffd890b0'],
            [1, '#ffb05a00'],
        ])
        ctx.fillRect(hx - 8 * k, hy - 13 * k, 16 * k, 16 * k)
        fill(
            ctx,
            '#fff0c0',
            `M${hx} ${hy - 7.6 * k}q${1.5 * k} ${2.8 * k} 0 ${4.4 * k}q${-1.5 * k} ${-1.6 * k} 0 ${-4.4 * k}Z`,
        )
    }
}

function surfer(ctx: Ctx, x: number, y: number, u: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(u, u)
    ctx.rotate(-0.08)
    const body = '#351820'
    line(ctx, body, 'M-13 0H9M9 0L20 -5M9 1L21 3', 5)
    line(ctx, body, 'M-10 0L-16 -9M-8 0L-20 5', 3)
    disc(ctx, body, -17, 0, 3.6)
    fill(
        ctx,
        '#e8d6c4',
        'M18.600 -8L24 -8.400L22.600 -4L20 -3.400ZM20 1L25.600 .4L24.600 5L21 5.400Z',
    )
    line(ctx, rgba('#ffab78', 0.6), 'M-13 -2.400H9L19 -7', 0.8)
    ctx.restore()
}

function fillPath(ctx: Ctx, path: string) {
    ctx.fill(new Path2D(path))
}
