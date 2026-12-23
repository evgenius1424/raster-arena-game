import type { Rng } from '../../core/random'
import { disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { clearSpot } from '../scenery'
import type { MapGrid } from '../types'
import { line, type Ctx } from './draw'

const WATER = '#1f6680'
const MARBLE = '#5b97a3'
const LIT = '#b9ddd2'
const DUSK = '#255a73'
const FIRE = '#ffd48a'
const PALACE = { x: 0.44, y: 0.45 }

export const DOLPHINS = { width: 190, height: 74 }

export function paintKingdom(ctx: Ctx, map: MapGrid, rng: Rng) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#4a9c9f'],
        [0.1, '#2f7f8d'],
        [0.34, '#1f6680'],
        [0.66, '#174b69'],
        [1, '#0d2c49'],
    ])
    ctx.fillRect(0, 0, w, h)
    const palace = clearSpot(map, PALACE.x, PALACE.y)
    const u = palace.r / 60
    const base = palace.y + palace.r * 1.1
    paintSurface(ctx, w, h, palace.x, rng)
    crags(ctx, w, h * 0.76, h * 0.4, '#266f86', rng)
    skyline(ctx, w, base + 26 * u, u, '#2d7387', rng)
    haze(ctx, w, h * 0.4, h * 0.78, 0.4)
    crags(ctx, w, h * 0.86, h * 0.26, '#205f79', rng)
    whale(ctx, w * 0.8, h * 0.2, Math.min(1.1, w / 760))
    paintPalace(ctx, palace.x, base, u, h, rng)
    paintShafts(ctx, w, h, palace.x, rng)
    paintShoals(ctx, w, h, rng)
}

export function drawDolphins(ctx: Ctx) {
    for (const [x, y, size, tilt] of [
        [136, 24, 1, -0.12],
        [84, 42, 0.86, 0.06],
        [42, 22, 0.7, -0.2],
    ] as const) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(tilt)
        ctx.scale(size, size)
        dolphin(ctx)
        ctx.restore()
    }
}

function dolphin(ctx: Ctx) {
    const back = '#2f5f7c'
    fill(ctx, shade(back, -0.16), 'M-2 -8Q-7 -17 -15 -18Q-11 -12 -11 -7Z')
    fill(ctx, shade(back, -0.12), 'M-30 -1Q-38 -8 -46 -8Q-43 -3 -40 .5Q-45 4 -46 10Q-37 8 -29 3Z')
    ctx.fillStyle = vGradient(ctx, -11, 9, [
        [0, back],
        [0.5, '#477f99'],
        [0.62, '#9cc4cb'],
        [1, '#7fb0bb'],
    ])
    ctx.fill(
        new Path2D(
            'M-34 1Q-20 -8 -4 -10Q12 -12 24 -6Q29 -5 31 -2.4Q38 -2.6 43 .4Q38 3 31 2.8Q20 9 4 8.6Q-14 8 -34 1Z',
        ),
    )
    fill(ctx, shade(back, -0.1), 'M10 5Q8 14 -1 17Q0 10 2 5Z')
    line(ctx, '#2c6288', 'M42 .6Q36 1.6 30.6 .4Q28 .6 26.6 -.6', 0.8)
    line(ctx, '#7fb4c4', 'M-16 -5.6Q2 -10.4 20 -5.6', 1)
    disc(ctx, '#0d2438', 23.6, -2, 0.9)
}

function whale(ctx: Ctx, x: number, y: number, size: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-size, size)
    ctx.rotate(0.1)
    ctx.fillStyle = vGradient(ctx, -14, 16, [
        [0, '#3c8593'],
        [0.5, '#2b7185'],
        [1, '#4f97a0'],
    ])
    ctx.fill(
        new Path2D(
            'M-74 -6Q-52 -4 -36 -9Q-6 -20 28 -14Q50 -10 57 -1Q52 11 30 15Q-4 18 -34 5Q-54 -1 -74 1Q-82 8 -94 9Q-88 1 -83 -3Q-90 -9 -93 -17Q-80 -14 -74 -6Z',
        ),
    )
    fill(ctx, '#286c80', 'M14 11Q6 26 -14 33Q-10 20 0 10Z')
    fill(ctx, '#286c80', 'M-30 -10Q-33 -16 -40 -17Q-37 -11 -38 -8Z')
    line(ctx, rgba('#8fc6c2', 0.35), 'M20 8Q36 9 52 3M16 11Q34 13 48 7M10 13Q28 16 42 11', 0.6)
    line(ctx, '#205f75', 'M57 -1Q44 3 34 0', 0.8)
    disc(ctx, '#17455c', 32, -2.4, 0.9)
    ctx.restore()
}

function paintSurface(ctx: Ctx, w: number, h: number, x: number, rng: Rng) {
    const reach = Math.max(w * 0.46, 260)
    ctx.save()
    ctx.translate(x + w * 0.08, 0)
    ctx.scale(1, 0.72)
    ctx.fillStyle = radial(ctx, 0, 0, reach, [
        [0, rgba('#f4f3cf', 0.62)],
        [0.16, rgba('#cfeccb', 0.34)],
        [0.5, rgba('#8fd3c1', 0.12)],
        [1, rgba('#8fd3c1', 0)],
    ])
    ctx.fillRect(-reach, 0, reach * 2, reach)
    ctx.restore()
    for (let i = 0; i < w / 6; i++) {
        const y = 12 + rng() ** 2 * h * 0.11
        const cx = rng() * w
        const half = 5 + rng() * 22
        const near = Math.max(0.25, 1 - Math.abs(cx - x - w * 0.08) / (w * 0.5))
        line(
            ctx,
            rgba('#e9f7dc', 0.4 * near * Math.max(0, 1 - y / (h * 0.17))),
            `M${cx - half} ${y}Q${cx - half / 2} ${y - 2.6} ${cx} ${y}T${cx + half} ${y}`,
            0.4 + rng() * 0.7,
        )
    }
}

function paintShafts(ctx: Ctx, w: number, h: number, x: number, rng: Rng) {
    const origin = x + w * 0.08
    for (let i = 0; i < 17; i++) {
        const lean = (i - 8) / 8 + (rng() - 0.5) * 0.1
        const top = origin + lean * w * 0.22
        const bottom = origin + lean * w * 0.72
        const [thin, wide] = [2 + rng() * 9, 10 + rng() * 40]
        const deep = h * (0.5 + rng() * 0.42)
        ctx.fillStyle = vGradient(ctx, 0, deep, [
            [0, rgba('#f0f5d2', 0.17)],
            [0.45, rgba('#bfe8d2', 0.065)],
            [1, rgba('#bfe8d2', 0)],
        ])
        ctx.beginPath()
        ctx.moveTo(top - thin, 0)
        ctx.lineTo(top + thin, 0)
        ctx.lineTo(bottom + wide, deep)
        ctx.lineTo(bottom - wide, deep)
        ctx.fill()
    }
}

function crags(ctx: Ctx, w: number, base: number, rise: number, color: string, rng: Rng) {
    for (let x = -30; x < w + 30; ) {
        const width = rise * (0.3 + rng() * 0.5)
        const tall = rise * (0.3 + rng() * 0.7)
        const steps = 5
        const edge: [number, number][] = []
        for (let i = 0; i <= steps * 2; i++) {
            const t = i / (steps * 2)
            const swell = Math.sin(Math.PI * t) ** 0.55
            edge.push([x + width * t, base - tall * swell * (0.86 + rng() * 0.16)])
        }
        const ridge = edge.map(([px, py]) => `L${px} ${py}`).join('')
        fill(ctx, color, `M${x - 10} ${base + 4}${ridge}L${x + width + 10} ${base + 4}Z`)
        for (let i = 1; i < steps * 2; i++) {
            const [px, py] = edge[i]!
            const long = tall * (0.2 + rng() * 0.45)
            fill(
                ctx,
                i < steps ? rgba('#a9dccd', 0.1) : rgba('#0d3450', 0.13),
                `M${px} ${py}l${width * 0.05} ${long * 0.3}l${-width * 0.03} ${long}l${-width * 0.06} ${-long * 0.5}Z`,
            )
        }
        x += width * (0.55 + rng() * 0.6)
    }
    rect(ctx, color, 0, base, w, base)
}

function skyline(ctx: Ctx, w: number, base: number, u: number, color: string, rng: Rng) {
    rect(ctx, color, 0, base - 4 * u, w, base)
    for (let x = -10; x < w + 20; ) {
        const half = (3 + rng() * 5) * u
        const tall = (16 + rng() * 44) * u
        const top = base - tall
        rect(ctx, color, x - half, top, half * 2, tall)
        rect(ctx, rgba(LIT, 0.16), x - half, top, half * 0.5, tall)
        const crown = rng()
        if (crown < 0.4)
            fill(
                ctx,
                color,
                `M${x - half} ${top + 1}Q${x - half} ${top - half * 1.5} ${x} ${top - half * 1.7}V${top - half * 2.8}V${top - half * 1.7}Q${x + half} ${top - half * 1.5} ${x + half} ${top + 1}Z`,
            )
        else if (crown < 0.7)
            fill(
                ctx,
                color,
                `M${x - half * 1.2} ${top}L${x} ${top - half * 1.1}L${x + half * 1.2} ${top}Z`,
            )
        else rect(ctx, color, x - half * 1.25, top - 1.6 * u, half * 2.5, 2 * u)
        for (let y = top + 5 * u; y < base; y += 7 * u)
            if (rng() < 0.4) rect(ctx, rgba(FIRE, 0.4), x - 0.5 * u, y, u, 2 * u)
        x += half * (2.1 + rng() * 2.6)
    }
}

function haze(ctx: Ctx, w: number, top: number, bottom: number, alpha: number) {
    ctx.fillStyle = vGradient(ctx, top, bottom, [
        [0, rgba(WATER, 0)],
        [0.7, rgba('#3d8d9a', alpha)],
        [1, rgba(WATER, 0)],
    ])
    ctx.fillRect(0, top, w, bottom - top)
}

function paintPalace(ctx: Ctx, x: number, y: number, u: number, h: number, rng: Rng) {
    ctx.fillStyle = radial(ctx, x, y - 50 * u, 160 * u, [
        [0, rgba('#d9efca', 0.34)],
        [0.45, rgba('#8fd0c0', 0.15)],
        [1, rgba('#8fd0c0', 0)],
    ])
    ctx.fillRect(x - 160 * u, y - 210 * u, 320 * u, 320 * u)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(u, u)
    cliff(ctx, (h * 0.93 - y) / u, rng)
    for (const [tx, tall, half] of [
        [-76, 44, 5.4],
        [76, 50, 5.6],
        [-57, 66, 6.2],
        [57, 60, 6.2],
    ] as const)
        tower(ctx, tx, 10, tall, half)
    arcade(ctx, -104, -30, 10, 15)
    arcade(ctx, 30, 104, 10, 15)
    temple(ctx)
    ctx.restore()
}

function stone(ctx: Ctx, from: number, to: number, tone = MARBLE) {
    return hGradient(ctx, from, to, [
        [0, shade(tone, 0.42)],
        [0.35, shade(tone, 0.12)],
        [1, shade(tone, -0.34)],
    ])
}

function temple(ctx: Ctx) {
    ctx.fillStyle = stone(ctx, -24, 24)
    ctx.fillRect(-21, -66, 42, 20)
    rect(ctx, rgba(DUSK, 0.75), -19.6, -61, 39.2, 13)
    ctx.fillStyle = radial(ctx, 0, -52, 18, [
        [0, rgba(FIRE, 0.75)],
        [1, rgba(FIRE, 0)],
    ])
    ctx.fillRect(-19, -61, 38, 13)
    for (let i = 0; i < 9; i++) column(ctx, -18.4 + i * 4.6, -48, 13, 0.85)
    cornice(ctx, -22.4, 22.4, -64, 3)
    dome(ctx, 0, -66, 19.6, 24)

    ctx.fillStyle = stone(ctx, -40, 40)
    ctx.fillRect(-38, -30, 76, 42)
    rect(ctx, '#1d4c66', -36, -28, 72, 38)
    ctx.fillStyle = radial(ctx, 0, -2, 34, [
        [0, rgba(FIRE, 0.95)],
        [0.35, rgba('#f0ac62', 0.5)],
        [1, rgba('#f0ac62', 0)],
    ])
    ctx.fillRect(-36, -28, 72, 38)
    fill(ctx, '#fff0c0', 'M-4.4 10V-13Q-4 -18.4 0 -19Q4 -18.4 4.4 -13V10Z')
    line(ctx, rgba('#a96a36', 0.8), 'M0 -18.6V10M-4.2 -12H4.2M-4.4 -4H4.4M-4.4 3H4.4', 0.5)
    for (let i = 0; i < 10; i++) {
        const cx = -34.2 + i * 7.6
        column(ctx, cx, 10, 37, 1.75)
    }
    cornice(ctx, -40.5, 40.5, -29, 5)
    fill(ctx, shade(MARBLE, -0.2), 'M-41.5 -33.6L0 -49.6L41.5 -33.6Z')
    fill(ctx, shade(MARBLE, 0.16), 'M-34 -34.6L0 -47L34 -34.6Z')
    fill(ctx, shade(MARBLE, -0.16), 'M-29 -35L0 -45.6L29 -35Z')
    pediment(ctx)
    line(ctx, LIT, 'M-42 -33.8L0 -50L42 -33.8', 1.1)
    for (const [ax, ay] of [
        [-42, -34],
        [0, -50],
        [42, -34],
    ] as const)
        fill(
            ctx,
            LIT,
            `M${ax - 2} ${ay}Q${ax - 2.6} ${ay - 3} ${ax} ${ay - 5}Q${ax + 2.6} ${ay - 3} ${ax + 2} ${ay}Z`,
        )

    for (let i = 0; i < 6; i++) {
        const half = 42 + i * 2.6
        rect(ctx, shade(MARBLE, 0.34 - i * 0.05), -half, 10 + i * 1.7, half * 2, 0.8)
        rect(ctx, shade(MARBLE, -0.12 - i * 0.03), -half, 10.8 + i * 1.7, half * 2, 1)
    }
    for (const side of [-1, 1]) guardian(ctx, side * 47, 11, side)
}

function pediment(ctx: Ctx) {
    const light = shade(MARBLE, 0.36)
    line(ctx, light, 'M0 -36V-43.6M-2 -43Q-2.4 -40.4 0 -40.2Q2.4 -40.4 2 -43', 0.7)
    for (const side of [-1, 1])
        line(
            ctx,
            light,
            `M${side * 3} -36Q${side * 7} -41 ${side * 10} -37.6T${side * 17} -37T${side * 24} -36`,
            0.8,
        )
}

function column(ctx: Ctx, x: number, foot: number, tall: number, half: number) {
    ctx.fillStyle = hGradient(ctx, x - half, x + half, [
        [0, shade(MARBLE, 0.3)],
        [0.3, LIT],
        [0.65, MARBLE],
        [1, shade(MARBLE, -0.36)],
    ])
    ctx.fill(
        new Path2D(
            `M${x - half} ${foot}L${x - half * 0.82} ${foot - tall}H${x + half * 0.82}L${x + half} ${foot}Z`,
        ),
    )
    if (half > 1)
        line(
            ctx,
            rgba(DUSK, 0.4),
            `M${x - half * 0.4} ${foot - 1}V${foot - tall + 2}M${x + half * 0.2} ${foot - 1}V${foot - tall + 2}`,
            0.3,
        )
    rect(ctx, LIT, x - half * 1.35, foot - tall, half * 2.7, half * 0.7)
    rect(ctx, shade(MARBLE, 0.2), x - half * 1.3, foot - half * 0.6, half * 2.6, half * 0.6)
}

function cornice(ctx: Ctx, from: number, to: number, y: number, tall: number) {
    rect(ctx, shade(MARBLE, 0.08), from, y - tall, to - from, tall)
    rect(ctx, LIT, from - 0.8, y - tall, to - from + 1.6, tall * 0.22)
    rect(ctx, shade(MARBLE, -0.4), from, y - tall * 0.14, to - from, tall * 0.18)
    for (let x = from + 1; x < to - 0.6; x += tall * 0.42)
        rect(ctx, shade(MARBLE, -0.24), x, y - tall * 0.62, tall * 0.18, tall * 0.34)
}

function dome(ctx: Ctx, x: number, y: number, half: number, tall: number) {
    ctx.save()
    ctx.translate(x, y)
    const shell = `M${-half} 0Q${-half * 1.02} ${-tall * 0.8} 0 ${-tall}Q${half * 1.02} ${-tall * 0.8} ${half} 0Z`
    ctx.fillStyle = hGradient(ctx, -half, half, [
        [0, '#7fb9a6'],
        [0.28, '#a9d8c0'],
        [0.6, '#4f9490'],
        [1, '#24606f'],
    ])
    ctx.fill(new Path2D(shell))
    let ribs = ''
    for (const k of [-0.78, -0.5, -0.2, 0.12, 0.44, 0.74])
        ribs += `M${half * k} 0Q${half * k * 0.98} ${-tall * 0.76} 0 ${-tall}`
    line(ctx, rgba('#1c5364', 0.55), ribs, half * 0.035)
    line(
        ctx,
        rgba('#e3f6dc', 0.5),
        `M${-half * 0.66} ${-tall * 0.2}Q${-half * 0.6} ${-tall * 0.66} ${-half * 0.24} ${-tall * 0.86}`,
        half * 0.05,
    )
    rect(ctx, LIT, -half * 1.06, -half * 0.1, half * 2.12, half * 0.12)
    const r = half * 0.2
    ctx.fillStyle = stone(ctx, -r, r)
    ctx.fillRect(-r, -tall - r * 1.8, r * 2, r * 2)
    rect(ctx, rgba(FIRE, 0.9), -r * 0.35, -tall - r * 1.5, r * 0.7, r * 1.4)
    fill(
        ctx,
        '#7fb9a6',
        `M${-r * 1.2} ${-tall - r * 1.8}Q${-r} ${-tall - r * 3.2} 0 ${-tall - r * 3.5}Q${r} ${-tall - r * 3.2} ${r * 1.2} ${-tall - r * 1.8}Z`,
    )
    const top = -tall - r * 3.5
    line(
        ctx,
        '#e9cf90',
        `M0 ${top}v${-r * 3.6}M${-r} ${top - r * 3.3}q0 ${r * 1.7} ${r} ${r * 1.7}t${r} ${-r * 1.7}`,
        Math.max(0.45, r * 0.24),
    )
    ctx.restore()
}

function tower(ctx: Ctx, x: number, y: number, tall: number, half: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = stone(ctx, -half, half)
    ctx.fill(
        new Path2D(`M${-half * 1.12} 6L${-half * 0.92} ${-tall}H${half * 0.92}L${half * 1.12} 6Z`),
    )
    for (let at = 9; at < tall - 12; at += 13) {
        rect(ctx, rgba(LIT, 0.7), -half * 1.02, -at, half * 2.04, 0.7)
        rect(ctx, rgba(DUSK, 0.6), -half, -at + 0.7, half * 2, 0.6)
        for (const wx of [-half * 0.42, half * 0.3])
            fill(ctx, rgba(FIRE, 0.72), `M${wx - 0.6} ${-at - 3}v-3.4q.6 -1.2 1.2 0v3.4Z`)
    }
    rect(ctx, rgba(DUSK, 0.8), -half * 0.86, -tall - 9, half * 1.72, 9)
    rect(ctx, rgba(FIRE, 0.4), -half * 0.5, -tall - 7, half, 7)
    for (let i = 0; i < 4; i++) column(ctx, -half * 0.78 + i * half * 0.52, -tall, 9, 0.6)
    cornice(ctx, -half * 1.08, half * 1.08, -tall + 1.6, 2)
    cornice(ctx, -half * 1.08, half * 1.08, -tall - 8.4, 1.8)
    dome(ctx, 0, -tall - 10, half * 0.98, half * 1.3)
    ctx.restore()
}

function arcade(ctx: Ctx, from: number, to: number, foot: number, tall: number) {
    const step = 7.4
    rect(ctx, rgba(DUSK, 0.9), from, foot - tall, to - from, tall + 4)
    for (let x = from; x < to - 1; x += step) {
        ctx.fillStyle = stone(ctx, x, x + step)
        ctx.fill(
            new Path2D(
                `M${x} ${foot + 4}V${foot - tall}H${x + step}V${foot + 4}H${x + step - 1.2}V${foot - tall * 0.45}Q${x + step / 2} ${foot - tall * 1.02} ${x + 1.2} ${foot - tall * 0.45}V${foot + 4}Z`,
            ),
        )
        rect(ctx, rgba(FIRE, 0.34), x + step / 2 - 0.6, foot - tall * 0.32, 1.2, 2.6)
    }
    cornice(ctx, from - 0.6, to + 0.6, foot - tall + 0.4, 2)
}

function guardian(ctx: Ctx, x: number, y: number, side: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(side, 1)
    rect(ctx, shade(MARBLE, 0.1), -4, -5, 8, 9)
    rect(ctx, LIT, -4.6, -5.8, 9.2, 1.2)
    fill(
        ctx,
        shade(MARBLE, 0.24),
        'M-2.6 -6Q-3.6 -13 -1.6 -18Q-3.4 -22 -2.4 -26Q-1.8 -28 0 -28.4Q1.8 -28 1.6 -25.4Q3.4 -23 2.8 -18Q3 -12 2.6 -6Z',
    )
    fill(ctx, rgba(DUSK, 0.42), 'M.4 -28Q1.8 -28 1.6 -25.4Q3.4 -23 2.8 -18Q3 -12 2.6 -6H.8Z')
    line(ctx, LIT, 'M5 -5V-33M3.4 -32Q3.4 -29.4 5 -29.4Q6.6 -29.4 6.6 -32M2.4 -21L5 -19', 0.8)
    ctx.restore()
}

function cliff(ctx: Ctx, drop: number, rng: Rng) {
    const tones = ['#38788a', '#327085', '#2c677e', '#3f8290']
    for (let layer = 0; layer < 3; layer++)
        for (let i = 0; i < 30; i++) {
            const x = -116 + i * 8 + rng() * 4
            const edge = Math.abs(x) / 116
            const top = 13 + layer * (16 + rng() * 10) + edge ** 3 * 40 + rng() * 8
            const wide = 5 + rng() * 6
            const tone = tones[Math.floor(rng() * tones.length)]!
            fill(
                ctx,
                shade(tone, -layer * 0.1),
                `M${x - wide} ${top + 5}L${x - wide * 0.5} ${top}L${x + wide * 0.4} ${top - 1.4}L${x + wide} ${top + 4}L${x * 0.88 + wide * 0.7} ${drop}H${x * 0.88 - wide}Z`,
            )
            line(
                ctx,
                rgba('#b9e2d0', 0.3),
                `M${x - wide} ${top + 5}L${x - wide * 0.5} ${top}L${x + wide * 0.4} ${top - 1.4}`,
                0.6,
            )
            line(
                ctx,
                rgba('#0e3550', 0.24),
                `M${x + wide * 0.4} ${top}l${rng() * 3 - 1.5} ${10 + rng() * 26}`,
                0.8,
            )
        }
    for (let i = 0; i < 16; i++) {
        const [x, y] = [(rng() - 0.5) * 130, 26 + rng() * 34]
        fill(ctx, rgba(FIRE, 0.55), `M${x - 0.8} ${y}v-2.4q.8 -1.4 1.6 0v2.4Z`)
    }
    ctx.fillStyle = vGradient(ctx, 20, drop, [
        [0, rgba('#1d5a75', 0)],
        [0.8, rgba('#1a4f6c', 0.9)],
        [1, rgba('#184a68', 1)],
    ])
    ctx.fillRect(-150, 20, 300, drop - 18)
}

function paintShoals(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (const [x, y, count, side] of [
        [0.78, 0.4, 46, -1],
        [0.14, 0.34, 34, 1],
        [0.7, 0.66, 30, 1],
    ] as const)
        for (let i = 0; i < count; i++) {
            const t = i / count - 0.5
            const px = w * x + t * 150 + rng() * 12
            const py = h * y + Math.sin(t * 5 + x * 9) * 13 + (rng() + rng() - 1) * 13
            const size = (0.45 + rng() * 0.4) * side
            ctx.save()
            ctx.translate(px, py)
            ctx.scale(size, Math.abs(size))
            fill(
                ctx,
                rgba(rng() < 0.4 ? '#d6eed8' : '#82bfc2', 0.5),
                'M5 0Q0 -2.2 -3.4 -.2L-6 -1.8V1.8L-3.4 .2Q0 2.2 5 0Z',
            )
            ctx.restore()
        }
}
