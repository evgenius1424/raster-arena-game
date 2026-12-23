import type { Rng } from '../../core/random'
import { disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'
import { clearSpot } from '../scenery'
import type { MapGrid, Point } from '../types'
import { line, type Ctx } from './draw'

interface Ridge {
    color: string
    foot: string
    base: number
    swell: number
    trees: number
}

const MIST = '#9cbdca'
const LAMP = '#ffd58a'
const MOON = { x: 0.34, y: 0.36 }
const CASTLE = 0.8
const CONSTELLATIONS = [
    [0, 0, 9, -5, 17, -3, 25, -9, 22, -19, 25, -9, 33, -14, 25, -9, 17, -3, 19, 9],
    [0, 0, 8, 6, 17, 4, 24, 10, 35, 8, 42, -1, 38, -9, 30, -8],
    [0, 0, 7, -9, 16, -11, 22, -4, 17, 4, 8, 5, 0, 0, -9, 7],
]

export const DRAGON = { width: 116, height: 52 }

export function paintHeavens(ctx: Ctx, map: MapGrid, rng: Rng) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#0c1033'],
        [0.26, '#1b2756'],
        [0.5, '#3a527f'],
        [0.68, '#6f8fae'],
        [0.8, '#6484a4'],
        [1, '#1c2d4e'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintAurora(ctx, w, h, rng)
    paintStars(ctx, w, h, rng)
    const moon = clearSpot(map, MOON.x, MOON.y)
    paintMoon(ctx, moon)
    paintClouds(ctx, w, h, rng)
    peaks(ctx, w, h * 0.72, h * 0.3, '#6582a5', rng)
    peaks(ctx, w, h * 0.77, h * 0.2, '#547394', rng)
    fog(ctx, w, h * 0.6, h * 0.78, MIST, 0.5)
    elvenCity(ctx, moon, h, rng)
}

export function paintValley(ctx: Ctx, map: MapGrid, rng: Rng) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    ridge(ctx, w, { color: '#466785', foot: '#7b9eb0', base: h * 0.77, swell: 14, trees: 13 }, rng)
    castle(ctx, w * CASTLE, h * 0.775, h / 480)
    ridge(ctx, w, { color: '#33526f', foot: '#55798e', base: h * 0.835, swell: 11, trees: 21 }, rng)
    fog(ctx, w, h * 0.76, h * 0.88, '#8fb4bf', 0.32)
    ridge(ctx, w, { color: '#213c57', foot: '#325670', base: h * 0.9, swell: 8, trees: 32 }, rng)
    lanternPath(ctx, w, h, rng)
    ridge(ctx, w, { color: '#152a42', foot: '#1c3850', base: h * 0.965, swell: 6, trees: 44 }, rng)
    for (const side of [0, 1]) {
        ctx.save()
        ctx.translate(side * w, h)
        ctx.scale(side ? -1 : 1, 1)
        treeHouse(ctx, 58, h * 0.36, rng)
        ctx.restore()
    }
}

export function drawDragon(ctx: Ctx) {
    ctx.translate(DRAGON.width / 2, DRAGON.height / 2)
    const far = '#29456c'
    const body = '#1b3052'
    const near = '#365a86'
    const bone = '#7f9fc4'
    fill(ctx, far, 'M12 2L17 -12L10 -24Q-4 -25 -17 -21Q-11 -18 -11 -13Q-5 -14 -2 -8Q3 -8 4 2Z')
    line(ctx, '#4d6e98', 'M12 2L17 -12L10 -24M16 -11Q4 -20 -17 -21M16 -11Q6 -14 -11 -13', 0.6)
    for (let i = 0; i < 9; i++) {
        const x = 24 - i * 7.4
        const y = i < 2 ? -5.4 + i * 2.2 : -1.8 + (i - 2) * 0.9
        fill(ctx, body, `M${x} ${y + 2}l-4.4 -4l-1.4 5Z`)
    }
    fill(
        ctx,
        body,
        'M55 -8.6L50 -11.4L45 -13L39 -18L40.4 -13.4L35 -15L37.6 -11.6Q29 -11.6 23 -5.6Q12 -4.6 2 -2.4Q-16 3 -30 4Q-42 4 -48 -3L-56 -8L-53.4 -2.6L-57 1.4L-50 .6Q-43 9 -29 9Q-14 9.4 -2 9Q14 9.6 23 3Q29 -3.4 37 -5.4L45 -4.6L49 -5.4L43.6 -7.2L54 -7Z',
    )
    fill(
        ctx,
        body,
        'M15 4Q21 8 18.4 13L20.4 15.4L15.4 14.6Q15.4 10 10 7ZM-9 6Q-4 10 -8 14.4L-5.4 17L-11 16Q-13 11 -15 7Z',
    )
    line(ctx, '#4d6e98', 'M43 -11.8Q30 -11 23.4 -4.8Q8 -3.4 2 -1.4Q-16 4 -30 5Q-42 5 -48 -2', 0.7)
    line(ctx, '#33527c', 'M20 3Q8 7 -4 7M16 1.6Q6 5 -4 5.4', 0.5)
    fill(
        ctx,
        near,
        'M18 0L10 -12L15 -25Q-4 -21 -25 -12Q-16 -12 -14 -5Q-7 -8 -2 -1Q3 -4 7 3Q12 2 18 0Z',
    )
    line(ctx, bone, 'M17 0L10 -12L15 -25', 1.2)
    line(
        ctx,
        bone,
        'M10 -12Q-6 -16 -25 -12M10 -12Q-4 -10 -14 -5M10 -12Q4 -8 -2 -1M10 -12Q9 -4 7 3',
        0.7,
    )
    disc(ctx, '#ffe9a6', 45.4, -9.8, 0.9)
}

function paintStars(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < (w * h) / 900; i++) {
        const y = rng() * h * 0.55
        const fade = 1 - y / (h * 0.6)
        disc(ctx, rgba('#e8f1ff', (0.2 + rng() * 0.6) * fade), rng() * w, y, 0.25 + rng() * 0.5)
    }
    for (let i = 0; i < w / 60; i++) {
        const [x, y, r] = [rng() * w, rng() * h * 0.36, 1.6 + rng() * 2]
        line(ctx, rgba('#f4f8ff', 0.5), `M${x - r} ${y}h${r * 2}M${x} ${y - r}v${r * 2}`, 0.4)
    }
    for (const [i, points] of CONSTELLATIONS.entries()) {
        const x = w * [0.6, 0.08, 0.86][i]!
        const y = h * [0.16, 0.2, 0.3][i]!
        let path = ''
        for (let p = 0; p < points.length; p += 2)
            path += `${p ? 'L' : 'M'}${x + points[p]!} ${y + points[p + 1]!}`
        line(ctx, rgba('#bcd4ff', 0.26), path, 0.45)
        for (let p = 0; p < points.length; p += 2)
            disc(ctx, rgba('#f0f6ff', 0.75), x + points[p]!, y + points[p + 1]!, 0.8)
    }
}

function paintAurora(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (const [top, color, alpha] of [
        [0.1, '#58e0b0', 0.2],
        [0.17, '#6fb7ff', 0.14],
        [0.05, '#8ef0c0', 0.12],
    ] as const) {
        const phase = rng() * 6
        for (let x = 0; x < w; x += 2) {
            const y = h * (top + 0.045 * Math.sin(x / 74 + phase) + 0.02 * Math.sin(x / 23 + phase))
            const tall = h * (0.13 + 0.06 * Math.sin(x / 41 + phase * 2) + rng() * 0.025)
            const power = alpha * (0.55 + 0.45 * Math.sin(x / 90 + phase * 3))
            ctx.fillStyle = vGradient(ctx, y - tall, y + 12, [
                [0, rgba(color, 0)],
                [0.8, rgba(color, power)],
                [1, rgba(color, 0)],
            ])
            ctx.fillRect(x, y - tall, 2, tall + 12)
        }
    }
}

function paintMoon(ctx: Ctx, { x, y, r }: Point & { r: number }) {
    const halo = r * 4.4
    ctx.fillStyle = radial(ctx, x, y, halo, [
        [0, rgba('#e6f0ff', 0.55)],
        [0.24, rgba('#c4dcff', 0.3)],
        [0.55, rgba('#9cc4f5', 0.1)],
        [1, rgba('#9cc4f5', 0)],
    ])
    ctx.fillRect(x - halo, y - halo, halo * 2, halo * 2)
    ctx.fillStyle = radial(ctx, x - r * 0.3, y - r * 0.35, r * 1.5, [
        [0, '#f3f1e4'],
        [0.6, '#d5deea'],
        [1, '#a9c0e0'],
    ])
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.save()
    ctx.clip()
    for (const [dx, dy, size] of [
        [-0.36, -0.3, 0.3],
        [0.05, -0.42, 0.2],
        [0.38, -0.1, 0.27],
        [-0.1, 0.12, 0.22],
        [-0.56, 0.2, 0.15],
        [0.3, 0.4, 0.2],
        [0.62, -0.42, 0.1],
    ] as const) {
        ctx.fillStyle = radial(ctx, x + dx * r, y + dy * r, size * r, [
            [0, rgba('#93a9c8', 0.42)],
            [0.75, rgba('#93a9c8', 0.26)],
            [1, rgba('#93a9c8', 0)],
        ])
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    ctx.restore()
    line(
        ctx,
        rgba('#ffffff', 0.6),
        `M${x - r * 0.9} ${y + r * 0.4}A${r} ${r} 0 0 1 ${x + r * 0.3} ${y - r * 0.95}`,
        0.8,
    )
}

function paintClouds(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < 15; i++) {
        const [x, y] = [rng() * w, h * (0.2 + rng() * 0.42)]
        const [half, thick] = [50 + rng() * 130, 1.6 + rng() * 4]
        ctx.fillStyle = hGradient(ctx, x - half, x + half, [
            [0, rgba('#c4dcf6', 0)],
            [0.5, rgba('#c4dcf6', 0.16)],
            [1, rgba('#c4dcf6', 0)],
        ])
        ctx.beginPath()
        ctx.ellipse(x, y, half, thick, 0, 0, Math.PI * 2)
        ctx.fill()
    }
}

function peaks(ctx: Ctx, w: number, base: number, rise: number, color: string, rng: Rng) {
    let x = -40
    while (x < w + 40) {
        const width = rise * (0.9 + rng() * 0.9)
        const top = base - rise * (0.5 + rng() * 0.5)
        const mid = x + width * (0.4 + rng() * 0.2)
        fill(ctx, color, `M${x} ${base}L${mid} ${top}L${x + width} ${base}Z`)
        fill(
            ctx,
            rgba('#d8e8fb', 0.3),
            `M${mid} ${top}L${mid - width * 0.13} ${top + (base - top) * 0.3}L${mid - width * 0.05} ${top + (base - top) * 0.24}L${mid - width * 0.02} ${top + (base - top) * 0.46}L${mid + width * 0.04} ${top + (base - top) * 0.2}Z`,
        )
        fill(
            ctx,
            rgba('#14285a', 0.13),
            `M${mid} ${top}L${x + width} ${base}H${mid + width * 0.1}L${mid + width * 0.02} ${top + (base - top) * 0.45}Z`,
        )
        x += width * (0.45 + rng() * 0.3)
    }
    rect(ctx, color, 0, base - 1, w, base)
}

function elvenCity(ctx: Ctx, moon: Point & { r: number }, h: number, rng: Rng) {
    const base = h * 0.8
    const top = moon.y + moon.r * 1.34
    const u = moon.r / 54
    const rise = base - top
    ctx.save()
    ctx.translate(moon.x, top)
    crag(ctx, u, rise, rng)
    for (const [x, start, width] of [
        [-28, 4, 5],
        [22, 2, 7],
        [56, 12, 3.4],
    ] as const)
        waterfall(ctx, x * u, start * u, width * u, rise - start * u)
    line(
        ctx,
        '#7fa3d2',
        `M${-26 * u} ${-15 * u}Q${-2 * u} ${-25 * u} ${22 * u} ${-15 * u}`,
        2.6 * u,
    )
    line(ctx, '#7fa3d2', `M${26 * u} ${-8 * u}Q${40 * u} ${-14 * u} ${54 * u} ${-6 * u}`, 2 * u)
    for (const [x, y, tall, half, tone] of [
        [-50, 8, 48, 4.6, '#6c8db4'],
        [54, 10, 44, 4.4, '#6c8db4'],
        [-12, 0, 52, 4.6, '#7a9bc0'],
        [38, 2, 62, 5, '#7394bb'],
        [-32, 3, 74, 6, '#8babce'],
        [8, 0, 96, 7.4, '#9cbadb'],
        [24, 2, 48, 5, '#8babce'],
        [-20, 4, 32, 4.4, '#9cbadb'],
    ] as const)
        spire(ctx, x * u, y * u, tall * u, half * u, tone)
    ctx.restore()
}

function crag(ctx: Ctx, u: number, rise: number, rng: Rng) {
    const half = 76 * u
    for (const [depth, tones] of [
        [0, ['#577a9f', '#6083a7', '#507297']],
        [1, ['#476990', '#4f7298', '#416187', '#587ba0']],
    ] as const)
        for (let x = -half; x < half; ) {
            const width = (7 + rng() * 9) * u
            const edge = Math.abs(x + width / 2) / half
            const top = (depth * (10 + rng() * rise * 0.42) + edge ** 3 * rise * 0.5) * (depth || 1)
            const lean = (x / half) * rise * 0.07
            const tone = tones[Math.floor(rng() * tones.length)]!
            fill(
                ctx,
                tone,
                `M${x} ${top + 3 * u}L${x + width * 0.4} ${top}L${x + width + 1} ${top + 4 * u}L${x + width + lean + 2} ${rise}H${x + lean - 2}Z`,
            )
            fill(
                ctx,
                shade(tone, 0.12),
                `M${x} ${top + 3 * u}L${x + width * 0.4} ${top}L${x + width * 0.34} ${top + rise * 0.3}L${x + lean * 0.4} ${top + rise * 0.22}Z`,
            )
            if (top > 6 && rng() < 0.75)
                for (let i = 0; i < 4; i++)
                    fir(ctx, x + width * rng(), top + 5 * u, (6 + rng() * 9) * u, '#3a5c7c', rng)
            x += width
        }
    ctx.save()
    ctx.translate(0, rise)
    ctx.scale(1, (rise * 0.6) / (half * 1.5))
    ctx.fillStyle = radial(ctx, 0, 0, half * 1.5, [
        [0, rgba(MIST, 0.85)],
        [0.5, rgba(MIST, 0.5)],
        [1, rgba(MIST, 0)],
    ])
    ctx.fillRect(-half * 1.5, -half * 1.5, half * 3, half * 3)
    ctx.restore()
}

function spire(ctx: Ctx, x: number, y: number, tall: number, half: number, tone: string) {
    ctx.save()
    ctx.translate(x, y)
    const neck = -tall * 0.62
    const body = `M${-half * 1.3} 4Q${-half * 0.7} ${neck * 0.5} ${-half * 0.7} ${neck}H${half * 0.7}Q${half * 0.7} ${neck * 0.5} ${half * 1.3} 4Z`
    ctx.fillStyle = hGradient(ctx, -half, half, [
        [0, shade(tone, 0.3)],
        [0.4, tone],
        [1, shade(tone, -0.3)],
    ])
    ctx.fill(new Path2D(body))
    const gallery = `M${-half * 0.7} ${neck + 4}Q${-half * 1.5} ${neck} ${-half * 1.5} ${neck - 2}H${half * 1.5}Q${half * 1.5} ${neck} ${half * 0.7} ${neck + 4}Z`
    fill(ctx, shade(tone, -0.12), gallery)
    line(ctx, shade(tone, 0.45), `M${-half * 1.5} ${neck - 2}H${half * 1.5}`, 0.7)
    rect(ctx, shade(tone, -0.2), -half * 0.8, neck - half * 1.5, half * 1.6, half * 1.5 - 2)
    for (const at of [-0.5, 0, 0.5])
        rect(ctx, LAMP, at * half - 0.5, neck - half * 1.3, 1, half * 0.9)
    const eaves = neck - half * 1.4
    const tip = -tall * 1.12
    ctx.fillStyle = hGradient(ctx, -half * 1.4, half * 1.4, [
        [0, '#b9d4e8'],
        [0.4, '#7199b8'],
        [1, '#41658c'],
    ])
    ctx.fill(
        new Path2D(
            `M${-half * 1.4} ${eaves}Q${-half * 1.1} ${eaves - half * 1.7} ${-half * 0.4} ${eaves - half * 2.4}Q${-half * 0.1} ${eaves - half * 3} 0 ${tip}Q${half * 0.1} ${eaves - half * 3} ${half * 0.4} ${eaves - half * 2.4}Q${half * 1.1} ${eaves - half * 1.7} ${half * 1.4} ${eaves}Q0 ${eaves - half * 0.7} ${-half * 1.4} ${eaves}Z`,
        ),
    )
    for (let i = 1; i < 4; i++) {
        const wy = neck * (0.2 + i * 0.19)
        line(ctx, rgba(LAMP, 0.85), `M${i % 2 ? -half * 0.2 : half * 0.24} ${wy}v2.6`, 1)
    }
    ctx.restore()
}

function waterfall(ctx: Ctx, x: number, y: number, width: number, tall: number) {
    ctx.fillStyle = vGradient(ctx, y, y + tall, [
        [0, rgba('#eaf5ff', 0.85)],
        [0.6, rgba('#cfe6fb', 0.6)],
        [1, rgba('#cfe6fb', 0.1)],
    ])
    ctx.fillRect(x - width / 2, y, width, tall)
    for (let i = 0; i < width; i += 1.6)
        rect(ctx, rgba('#6f97c8', 0.4), x - width / 2 + i, y + ((i * 7) % 9), 0.5, tall * 0.8)
    ctx.fillStyle = radial(ctx, x, y + tall, width * 5, [
        [0, rgba('#dceefd', 0.5)],
        [1, rgba('#dceefd', 0)],
    ])
    ctx.fillRect(x - width * 5, y + tall - width * 5, width * 10, width * 10)
}

function castle(ctx: Ctx, x: number, base: number, u: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    ctx.fillStyle = radial(ctx, 0, -46, 74, [
        [0, rgba('#ffcf86', 0.2)],
        [1, rgba('#ffcf86', 0)],
    ])
    ctx.fillRect(-74, -120, 148, 148)
    fill(ctx, '#436480', 'M-66 26L-52 2L-44 -8L-28 -20H30L42 -10L50 0L68 26Z')
    for (const [at, foot, tall, half] of [
        [-34, -12, 38, 5],
        [35, -10, 34, 5],
        [-12, -20, 56, 6],
        [16, -20, 74, 6.6],
    ] as const)
        turret(ctx, at, foot, tall, half)
    fill(
        ctx,
        '#4a6d8c',
        'M-30 -16V-40H-27V-43H-24V-40H-21V-43H-18V-40H-4V-34H10V-46L17 -56L24 -46V-16Z',
    )
    fill(ctx, '#35536f', 'M8 -46L17 -60L26 -46Z')
    rect(ctx, '#4a6d8c', -36, -24, 70, 10)
    for (let i = -36; i < 34; i += 5) rect(ctx, '#4a6d8c', i, -26.4, 2.8, 3)
    turret(ctx, 27, -14, 30, 5.6)
    turret(ctx, -24, -14, 24, 5)
    for (const [wx, wy] of [
        [-26, -34],
        [-22, -34],
        [-14, -28],
        [-9, -28],
        [-4, -28],
        [1, -28],
        [13.4, -40],
        [16.6, -40],
        [19.8, -40],
        [13.4, -30],
        [19.8, -30],
    ] as const) {
        fill(
            ctx,
            LAMP,
            `M${wx - 0.8} ${wy + 4}V${wy + 1}L${wx} ${wy}L${wx + 0.8} ${wy + 1}V${wy + 4}Z`,
        )
    }
    fill(ctx, '#24405c', 'M-4 -14V-19Q-1 -23 2 -19V-14Z')
    ctx.restore()
}

function turret(ctx: Ctx, x: number, y: number, tall: number, half: number) {
    ctx.fillStyle = hGradient(ctx, x - half, x + half, [
        [0, '#7295b0'],
        [0.35, '#547896'],
        [1, '#3c5b78'],
    ])
    ctx.fillRect(x - half, y - tall, half * 2, tall + 6)
    rect(ctx, '#4a6d8c', x - half - 1.2, y - tall, half * 2 + 2.4, 3)
    const tip = y - tall - half * 3.6
    fill(ctx, '#35536f', `M${x - half - 2} ${y - tall}L${x} ${tip}L${x + half + 2} ${y - tall}Z`)
    fill(ctx, '#5c809c', `M${x - half - 2} ${y - tall}L${x} ${tip}L${x - half * 0.3} ${y - tall}Z`)
    line(ctx, '#35536f', `M${x} ${tip}v-4`, 0.6)
    fill(ctx, '#d9b36a', `M${x} ${tip - 4}l5 1.4l-5 1.4Z`)
    for (let wy = y - tall + 7; wy < y - 6; wy += 11)
        rect(ctx, rgba(LAMP, 0.9), x - 0.8 + ((wy * 3) % 2), wy, 1.5, 3)
}

function ridge(ctx: Ctx, w: number, { color, foot, base, swell, trees }: Ridge, rng: Rng) {
    const phase = rng() * 9
    const height = (x: number) =>
        base + swell * Math.sin(x / 88 + phase) + swell * 0.4 * Math.sin(x / 29 + phase * 2)
    for (let x = -4; x < w + 6; x += 2 + rng() * trees * 0.3)
        fir(ctx, x, height(x) + 3, trees * (0.45 + rng() * 0.75), color, rng)
    ctx.beginPath()
    ctx.moveTo(0, base * 2)
    for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, height(x))
    ctx.lineTo(w + 8, base * 2)
    ctx.fillStyle = vGradient(ctx, base - swell, base + trees * 1.6 + 16, [
        [0, color],
        [1, foot],
    ])
    ctx.fill()
}

function fir(ctx: Ctx, x: number, y: number, tall: number, color: string, rng: Rng) {
    let left = ''
    let right = ''
    const tiers = 6
    for (let i = 1; i <= tiers; i++) {
        const at = y - tall + (tall * i) / tiers
        const half = tall * (0.05 + i * 0.032) * (0.75 + rng() * 0.4)
        right += `L${x + half} ${at}L${x + half * 0.4} ${at - tall * 0.035}`
        left = `L${x - half * 0.4} ${at - tall * 0.035}L${x - half} ${at}` + left
    }
    fill(ctx, color, `M${x} ${y - tall}${right}L${x} ${y}${left}Z`)
}

function fog(ctx: Ctx, w: number, top: number, bottom: number, color: string, alpha: number) {
    ctx.fillStyle = vGradient(ctx, top, bottom, [
        [0, rgba(color, 0)],
        [0.7, rgba(color, alpha)],
        [1, rgba(color, 0)],
    ])
    ctx.fillRect(0, top, w, bottom - top)
}

function lanternPath(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < w / 34; i++) {
        const x = (i + 0.2 + rng() * 0.6) * 34
        const y = h * (0.905 + 0.022 * Math.sin(i * 0.8) + rng() * 0.012)
        ctx.fillStyle = radial(ctx, x, y, 9, [
            [0, rgba(LAMP, 0.5)],
            [1, rgba(LAMP, 0)],
        ])
        ctx.fillRect(x - 9, y - 9, 18, 18)
        disc(ctx, '#ffe9b8', x, y, 0.9)
    }
}

function treeHouse(ctx: Ctx, x: number, tall: number, rng: Rng) {
    const bark = '#13264a'
    fill(
        ctx,
        bark,
        `M${x - 26} 0Q${x - 10} -14 ${x - 8} ${-tall * 0.5}Q${x - 10} ${-tall * 0.8} ${x - 30} ${-tall}Q${x - 6} ${-tall * 0.9} ${x} ${-tall * 0.74}Q${x + 6} ${-tall * 0.95} ${x + 26} ${-tall * 1.05}Q${x + 9} ${-tall * 0.8} ${x + 8} ${-tall * 0.5}Q${x + 12} -14 ${x + 30} 0Z`,
    )
    for (const [cx, cy, size] of [
        [-30, -1, 24],
        [26, -1.06, 27],
        [-4, -1.12, 28],
        [-40, -0.86, 15],
        [40, -0.88, 16],
    ] as const)
        for (let i = 0; i < 90; i++) {
            const angle = rng() * Math.PI * 2
            const reach = Math.sqrt(rng()) * size
            const [px, py] = [
                x + cx + Math.cos(angle) * reach,
                tall * cy + Math.sin(angle) * reach * 0.6,
            ]
            const light = py < tall * cy - size * 0.16 ? '#2f5486' : '#234272'
            disc(ctx, i < 50 ? bark : light, px, py, i < 50 ? 4.4 : 1.2 + rng() * 1.8)
        }
    for (const [side, at] of [
        [1, 0.32],
        [-1, 0.56],
    ] as const) {
        const [px, py] = [x + side * 11, -tall * at]
        fill(ctx, '#1b3560', `M${px - 9} ${py}H${px + 9}L${px + 6} ${py + 3}H${px - 6}Z`)
        rect(ctx, '#1b3560', px - 5, py - 9, 10, 9)
        fill(
            ctx,
            '#2a4a7c',
            `M${px - 8} ${py - 8}Q${px - 2} ${py - 11} ${px} ${py - 18}Q${px + 2} ${py - 11} ${px + 8} ${py - 8}Z`,
        )
        fill(
            ctx,
            LAMP,
            `M${px - 1.8} ${py - 1}V${py - 5}Q${px} ${py - 8} ${px + 1.8} ${py - 5}V${py - 1}Z`,
        )
    }
}
