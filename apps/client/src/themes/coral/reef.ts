import type { Rng } from '../../core/random'
import { createArt, disc, fill, hGradient, rect, rgba, shade, vGradient } from '../canvas'
import type { Art, LiveMap, MapGrid, Stands } from '../types'
import { branch, circle, line, type Ctx } from './draw'

const FISH_HOP = 5
const FISH = [
    (ctx: Ctx, side: number) => bream(ctx, side, '#a9b8b4', '#5c7680'),
    (ctx: Ctx, side: number) => tang(ctx, side, '#3f6a92', '#c9a75a'),
    (ctx: Ctx, side: number) => tang(ctx, side, '#c9a75a', '#e6d9ae'),
]

export function paintReef(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    dune(ctx, w, h * 0.8, 11, '#23687e', '#1b5670', rng)
    colossus(ctx, w * 0.17, h * 0.84, h / 480)
    dune(ctx, w, h * 0.855, 9, '#1e5d76', '#184d68', rng)
    shipwreck(ctx, w * 0.77, h * 0.885, h / 480)
    ruins(ctx, w * 0.45, h * 0.9, h / 480)
    garden(ctx, w, h * 0.885, 15, ['#5f5a72', '#7a5a62', '#3a7884'], rng)
    dune(ctx, w, h * 0.915, 7, '#194f69', '#14405a', rng)
    garden(ctx, w, h * 0.945, 19, ['#5a4660', '#74494f', '#2a6070'], rng)
    dune(ctx, w, h * 0.965, 5, '#143f59', '#0e304a', rng)
    for (const side of [0, 1])
        for (let i = 0; i < 7; i++) {
            const x = (side ? w : 0) + (side ? -1 : 1) * (28 + i * 11 + rng() * 8)
            kelp(
                ctx,
                x,
                h,
                h * (0.62 - i * 0.065 + rng() * 0.06),
                i % 2 ? '#1f5f66' : '#184f5e',
                rng,
            )
        }
    paintFish(ctx, map, rng, depth, live)
}

function dune(
    ctx: Ctx,
    w: number,
    base: number,
    swell: number,
    top: string,
    foot: string,
    rng: Rng,
) {
    const phase = rng() * 9
    const y = (x: number) =>
        base + swell * Math.sin(x / 96 + phase) + swell * 0.35 * Math.sin(x / 31 + phase * 2)
    let path = `M0 ${base * 2}`
    for (let x = 0; x <= w + 8; x += 8) path += `L${x} ${y(x)}`
    ctx.fillStyle = vGradient(ctx, base - swell, base + 60, [
        [0, top],
        [1, foot],
    ])
    ctx.fill(new Path2D(path + `L${w + 8} ${base * 2}Z`))
    for (let i = 1; i < 5; i++) {
        let ripple = ''
        for (let x = 0; x <= w + 8; x += 8)
            ripple += `${x ? 'L' : 'M'}${x} ${y(x) + i * 5 + 1.4 * Math.sin(x / 13 + i * 2)}`
        line(ctx, rgba('#a9d8cc', 0.08), ripple, 0.8)
    }
}

function garden(ctx: Ctx, w: number, base: number, size: number, colors: string[], rng: Rng) {
    for (let x = 20 + rng() * 40; x < w; x += 26 + rng() * 74) {
        const color = colors[Math.floor(rng() * colors.length)]!
        const y = base + 6 + rng() * 5
        const kind = Math.floor(rng() * 4)
        const s = size * (0.7 + rng() * 0.6)
        if (kind === 0) branch(ctx, x, y, s * 0.62, (rng() - 0.5) * 0.4, color)
        else if (kind === 1) seaFan(ctx, x, y, s * 1.5, color)
        else if (kind === 2) tubes(ctx, x, y, s, color, rng)
        else brain(ctx, x, y, s * 0.8, color)
    }
}

function seaFan(ctx: Ctx, x: number, y: number, r: number, color: string) {
    let ribs = ''
    for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (1.12 + (i / 8) * 0.76)
        ribs += `M${x} ${y}Q${x + Math.cos(a) * r * 0.4} ${y - r * 0.5} ${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`
    }
    for (const k of [0.45, 0.65, 0.84])
        ribs += `M${x - r * k * 0.82} ${y - r * k * 0.4}Q${x} ${y - r * k * 1.4} ${x + r * k * 0.82} ${y - r * k * 0.4}`
    line(ctx, color, ribs, 1.1)
}

function tubes(ctx: Ctx, x: number, y: number, size: number, color: string, rng: Rng) {
    for (let i = 0; i < 5; i++) {
        const tx = x + (i - 2) * size * 0.28
        const tall = size * (0.7 + rng() * 0.8)
        fill(
            ctx,
            shade(color, i % 2 ? 0 : -0.12),
            `M${tx - size * 0.12} ${y}L${tx - size * 0.17} ${y - tall}H${tx + size * 0.17}L${tx + size * 0.12} ${y}Z`,
        )
        ctx.fillStyle = shade(color, -0.4)
        ctx.beginPath()
        ctx.ellipse(tx, y - tall, size * 0.17, size * 0.07, 0, 0, Math.PI * 2)
        ctx.fill()
    }
}

function brain(ctx: Ctx, x: number, y: number, r: number, color: string) {
    fill(
        ctx,
        color,
        `M${x - r} ${y}Q${x - r} ${y - r * 1.1} ${x} ${y - r * 1.1}Q${x + r} ${y - r * 1.1} ${x + r} ${y}Z`,
    )
    for (const k of [0.3, 0.6, 0.85])
        line(
            ctx,
            shade(color, 0.16),
            `M${x - r * k} ${y - 1}q${-r * 0.1} ${-r * 0.5} ${r * k * 0.7} ${-r * k * 0.8}t${r * k * 1.1} ${r * k * 0.7}`,
            0.8,
        )
}

function kelp(ctx: Ctx, x: number, base: number, tall: number, color: string, rng: Rng) {
    const phase = rng() * 6
    const at = (t: number) => x + Math.sin(t * 5 + phase) * 7 * t
    let stem = `M${x} ${base}`
    for (let t = 0; t <= 1; t += 0.04) stem += `L${at(t)} ${base - t * tall}`
    line(ctx, color, stem, 1.7)
    for (let t = 0.05, side = 1; t < 0.98; t += 9 / tall, side = -side) {
        const [px, py] = [at(t), base - t * tall]
        const reach = 13 * (1 - t * 0.55)
        fill(
            ctx,
            side > 0 ? color : shade(color, 0.1),
            `M${px} ${py}q${side * reach * 0.4} ${-6} ${side * reach} ${-7}q${-side * reach * 0.3} ${6} ${-side * reach} ${7}Z`,
        )
    }
}

function colossus(ctx: Ctx, x: number, base: number, u: number) {
    const tone = '#3f828c'
    const dark = shade(tone, -0.34)
    const light = shade(tone, 0.3)
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    line(ctx, shade(tone, -0.2), 'M50 14L41 -104', 4.4)
    line(ctx, light, 'M48.6 12L39.8 -102', 0.8)
    line(ctx, shade(tone, -0.2), 'M41 -100L39.4 -136M30 -128Q29 -106 41 -105Q53 -107 50 -130', 3.4)
    fill(
        ctx,
        shade(tone, -0.2),
        'M26 -125L30.6 -138L34 -125ZM35 -132L39 -146L43 -133ZM46 -127L49.6 -140L54 -128Z',
    )
    ctx.fillStyle = hGradient(ctx, -54, 54, [
        [0, shade(tone, 0.16)],
        [0.45, tone],
        [1, dark],
    ])
    ctx.fill(
        new Path2D(
            'M-56 20Q-57 -10 -38 -19Q-24 -24 -15 -31L-13 -44H14L17 -31Q30 -25 42 -18Q56 -8 55 20Z',
        ),
    )
    line(
        ctx,
        dark,
        'M-40 -14Q-20 -2 6 -4Q30 -4 44 -14M-34 18Q-30 4 -12 -2M34 18Q34 6 18 -3M-6 2V18M-1 -28L-6 -8',
        1,
    )
    line(ctx, light, 'M-54 6Q-52 -10 -36 -17Q-22 -22 -14 -30', 1.2)
    ctx.fillStyle = hGradient(ctx, -24, 24, [
        [0, shade(tone, 0.2)],
        [0.55, tone],
        [1, shade(tone, -0.12)],
    ])
    ctx.fill(
        new Path2D(
            'M-16 -40Q-27 -56 -21 -76Q-13 -92 4 -90Q18 -88 19 -74Q18.6 -71 20 -69L26 -58Q25 -56 21 -55.4L21.6 -51Q20 -48 21 -46Q20 -40 12 -38Z',
        ),
    )
    fill(ctx, dark, 'M8 -70Q14 -74.6 20 -70.6L18.6 -66.6Q13 -65 9 -67Z')
    line(ctx, light, 'M8 -72Q14 -76.6 20.4 -72M20.4 -69L25.4 -58.6', 1.1)
    line(ctx, dark, 'M14 -50.6L21 -51M20.6 -56.6Q18 -58 18.6 -60M6 -62Q9 -56 7 -50', 0.9)
    fill(
        ctx,
        shade(tone, 0.1),
        'M5 -56Q1 -48 4 -45Q12 -49 21.4 -48.6Q29 -42 25 -33Q28 -25 20 -18Q20 -8 11 -3Q11 -10 5 -13Q-3 -17 -2 -26Q-8 -32 -3 -41Q-5 -50 5 -56Z',
    )
    for (const curl of [
        'M4 -44Q-1 -38 4 -33Q8 -29 4 -23Q2 -18 8 -13',
        'M10 -46Q6 -39 11 -33Q15 -28 10 -21Q9 -15 12 -8',
        'M17 -46Q14 -40 19 -34Q21 -29 16 -24Q14 -20 16 -14',
    ])
        line(ctx, dark, curl, 1.1)
    line(ctx, light, 'M7 -45Q3 -38 8 -33Q12 -28 7 -22M21 -45Q25 -40 22 -34', 0.8)
    fill(
        ctx,
        shade(tone, 0.04),
        'M8 -84Q-2 -82 -3 -72Q-9 -68 -6 -60Q-12 -56 -8 -48Q-13 -44 -12 -34Q-22 -36 -24 -46Q-30 -54 -26 -63Q-30 -74 -21 -80Q-16 -92 -2 -93Q8 -94 12 -87Z',
    )
    line(
        ctx,
        dark,
        'M0 -88Q-12 -86 -13 -76Q-20 -70 -15 -62Q-21 -56 -16 -48Q-19 -42 -15 -37M-9 -90Q-20 -84 -20 -74Q-25 -68 -21 -60',
        1.1,
    )
    for (const [cx, tall, lean] of [
        [-17, 12, -3],
        [-9, 17, -2],
        [0, 20, 0],
        [9, 14, 2],
    ] as const)
        fill(ctx, light, `M${cx - 3.4} -86L${cx + lean} ${-88 - tall}L${cx + 3.4} -87Z`)
    line(ctx, light, 'M-23 -80Q-6 -91 15 -83', 3.4)
    line(ctx, dark, 'M-22.6 -78.4Q-6 -89 15 -81.4', 0.8)
    line(ctx, '#164a5c', 'M-20 -30L-14 -16L-18 -4L-8 10M28 -20L22 -8L27 4M-4 -80L0 -72L-3 -66', 0.9)
    fill(
        ctx,
        '#2a6660',
        'M-46 -13Q-30 -22 -20 -24Q-26 -14 -34 -10Q-38 0 -42 -4ZM22 -27Q34 -23 40 -18Q34 -14 30 -18Z',
    )
    ctx.restore()
}

function shipwreck(ctx: Ctx, x: number, base: number, u: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    ctx.rotate(-0.1)
    const hull = '#2b5f70'
    line(ctx, shade(hull, -0.1), 'M-20 -30L-26 -118M22 -34L25 -96M-46 -92L-4 -98M6 -80L42 -82', 3.4)
    fill(
        ctx,
        rgba('#6fa6a6', 0.3),
        'M-44 -90Q-34 -70 -42 -54L-30 -58L-24 -50L-16 -58L-7 -54Q-12 -76 -6 -96Z',
    )
    fill(ctx, rgba('#6fa6a6', 0.24), 'M9 -79Q14 -66 9 -54L20 -58L27 -52L39 -57Q36 -70 40 -81Z')
    line(ctx, rgba('#7fb9c0', 0.5), 'M-26 -116L-66 -34M-26 -116L22 -36M25 -96L66 -46', 0.7)
    fill(
        ctx,
        hull,
        'M-78 -44L-64 -40Q-60 -30 -46 -30H40L52 -46H80L70 -18Q60 12 40 18H-40Q-66 6 -78 -44Z',
    )
    for (const y of [-22, -13, -4, 5])
        line(ctx, shade(hull, -0.22), `M${-68 - y * 0.3} ${y}H${66 - y * 0.6}`, 1)
    line(ctx, shade(hull, 0.24), 'M-78 -44L-64 -40Q-60 -30 -46 -30H40L52 -46H80', 2)
    fill(ctx, '#143d52', 'M-24 -20L-10 -22L-2 -12L6 -16L10 2L-4 8L-12 2L-26 4L-20 -8Z')
    for (const px of [-50, -36, 24, 38, 52]) {
        fill(ctx, '#143d52', circle(px, -13, 3))
        line(ctx, shade(hull, 0.26), circle(px, -13, 3), 1)
    }
    for (const px of [57, 65, 73])
        fill(ctx, rgba('#ffeeb8', 0.5), `M${px - 2} -34V-39H${px + 2}V-34Z`)
    ctx.restore()
}

function bream(ctx: Ctx, side: number, color: string, fin: string) {
    ctx.save()
    ctx.scale(side * 0.9, 0.9)
    fill(ctx, fin, 'M-6 0L-9.4 -3.2Q-8 0 -9.4 3.2ZM-3 -2.6Q0 -5 3.4 -2.4ZM-2 2.4Q0 4.4 1.6 2.4Z')
    ctx.fillStyle = vGradient(ctx, -3.4, 3.4, [
        [0, fin],
        [0.4, color],
        [1, shade(color, 0.5)],
    ])
    ctx.fill(new Path2D('M-6.6 0Q-1 -4.6 4 -2.6Q6.4 -1.4 7.4 .2Q5 2.4 2.4 3Q-2 3.6 -6.6 0Z'))
    line(ctx, rgba('#ffffff', 0.5), 'M-4 -.6Q0 -1.8 3.4 -1', 0.4)
    disc(ctx, '#0d2032', 5, -0.7, 0.5)
    ctx.restore()
}

function ruins(ctx: Ctx, x: number, base: number, u: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    for (const [at, tall, lean] of [
        [-46, 58, 0.03],
        [-22, 34, -0.05],
        [30, 46, 0.06],
    ] as const) {
        ctx.save()
        ctx.translate(at, 10)
        ctx.rotate(lean)
        ruinColumn(ctx, tall)
        ctx.restore()
    }
    ctx.save()
    ctx.translate(4, 5)
    ctx.rotate(1.42)
    ruinColumn(ctx, 26)
    ctx.restore()
    ctx.restore()
}

function ruinColumn(ctx: Ctx, tall: number) {
    const tone = '#3f8089'
    ctx.fillStyle = hGradient(ctx, -5, 5, [
        [0, shade(tone, 0.24)],
        [0.4, tone],
        [1, shade(tone, -0.42)],
    ])
    ctx.fill(
        new Path2D(
            `M-5 0L-4.4 ${-tall}L-1.6 ${-tall - 3}L.6 ${-tall + 1}L3 ${-tall - 1.6}L4.4 ${-tall + 2}L5 0Z`,
        ),
    )
    for (const at of [-2.8, -0.6, 1.8, 3.6])
        line(ctx, rgba('#113c52', 0.45), `M${at} -2L${at * 0.88} ${-tall + 3}`, 0.6)
    for (let y = 13; y < tall; y += 13) line(ctx, rgba('#113c52', 0.5), `M-4.8 ${-y}H4.8`, 0.7)
    rect(ctx, shade(tone, 0.1), -6.6, -3, 13.2, 3.4)
    rect(ctx, shade(tone, 0.3), -6.6, -3, 13.2, 0.7)
    fill(ctx, '#2a6660', `M-5 -${tall * 0.5}Q-2 -${tall * 0.36} -3 -${tall * 0.2}Q-1 -8 -5 -2Z`)
}

function tang(ctx: Ctx, side: number, color: string, tail: string) {
    ctx.save()
    ctx.scale(side * 0.9, 0.9)
    fill(ctx, tail, 'M-4 0L-8.6 -3.6Q-7 0 -8.6 3.6Z')
    fill(ctx, color, 'M-5 0Q-3 -5.6 2 -5Q5.6 -3.4 7 0Q5.6 3.4 2 5Q-3 5.6 -5 0Z')
    line(ctx, shade(color, -0.45), 'M-3.6 -1.6Q0 -3.6 3 -1.6Q.6 .6 -3 .6', 0.9)
    disc(ctx, '#142a44', 4.6, -1, 0.7)
    ctx.restore()
}

function paintFish(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const shoal: Stands = { depth, fans: [], seats: [], hop: FISH_HOP }
    if (live)
        for (const paint of FISH)
            for (const side of [1, -1]) shoal.fans.push(fishArt((c) => paint(c, side), 2))
    for (let group = 0; group < Math.round((w * h) / 52000); group++) {
        const kind = group % FISH.length
        const side = rng() < 0.5 ? 1 : -1
        const [cx, cy] = [w * (0.1 + rng() * 0.8), h * (0.22 + rng() * 0.62)]
        for (let i = 0; i < 3 + Math.floor(rng() * 3); i++) {
            const x = cx + (i % 3) * 19 * -side + rng() * 7
            const y = cy + (i - 1.5) * 8 + rng() * 5
            const scale = 0.7 + rng() * 0.35
            if (!live?.scenery && !openWater(map, x, y)) continue
            if (live)
                shoal.seats.push({
                    x,
                    y,
                    look: kind * 2 + (side > 0 ? 0 : 1),
                    scale,
                    tint: 0x9dbcc0,
                })
            else {
                ctx.save()
                ctx.translate(x, y)
                ctx.scale(scale, scale)
                ctx.globalAlpha = 0.8
                FISH[kind]!(ctx, side)
                ctx.restore()
            }
        }
    }
    if (live && shoal.seats.length) live.stands = [...(live.stands ?? []), shoal]
}

function openWater(map: MapGrid, x: number, y: number) {
    for (const dx of [-10, 0, 10])
        for (const dy of [-6 - FISH_HOP, 0, 6])
            if (map.solid(Math.floor((x + dx) / map.tileW), Math.floor((y + dy) / map.tileH)))
                return false
    return true
}

function fishArt(paint: (ctx: Ctx) => void, density: number): Art {
    const { canvas, ctx } = createArt(20, 14, density)
    ctx.translate(10, 7)
    paint(ctx)
    return { canvas, density, pivot: { x: 10, y: 7 } }
}
