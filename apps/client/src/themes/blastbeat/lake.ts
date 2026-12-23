import type { Rng } from '../../core/random'
import { disc, fill, hGradient, radial, rect, rgba, vGradient } from '../canvas'
import type { MapGrid } from '../types'
import { emblem } from './abbey'
import { circle, line, type Ctx } from './draw'

const SHORE = 0.62
const ROAD = 0.9

export function paintLake(ctx: Ctx, map: MapGrid, rng: Rng) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const water = h * SHORE
    ctx.fillStyle = vGradient(ctx, 0, water, [
        [0, '#0c1f1c'],
        [0.35, '#1d4a3e'],
        [0.75, '#4a8464'],
        [1, '#86ad7e'],
    ])
    ctx.fillRect(0, 0, w, water)
    for (let i = 0; i < 70; i++)
        disc(ctx, rgba('#e8f6d8', 0.2 + rng() * 0.4), rng() * w, rng() * h * 0.3, 0.3 + rng() * 0.7)
    const [x, y, r] = [w * 0.6, h * 0.3, Math.min(w, h) * 0.17]
    paintMoon(ctx, x, y, r)
    paintClouds(ctx, w, h, rng)
    paintBats(ctx, x, y, r, rng)
    ridge(ctx, w, water, h * 0.1, '#5b8f6e', 5, rng)
    ridge(ctx, w, water + 2, h * 0.13, '#3a6b56', 7, rng)
    ridge(ctx, w, water + 4, h * 0.1, '#234a40', 9, rng)
    paintCabin(ctx, w * 0.25, water + 5, h / 480)
    ctx.fillStyle = vGradient(ctx, water, h, [
        [0, '#5d9474'],
        [0.12, '#37705a'],
        [0.5, '#1c463c'],
        [1, '#0c1f1c'],
    ])
    ctx.fillRect(0, water + 4, w, h)
    paintGlitter(ctx, w, h, x, water, rng)
    paintRower(ctx, w * 0.475, water + h * 0.065, (h / 480) * 1.1)
}

export function paintRoadside(ctx: Ctx, map: MapGrid, rng: Rng) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const u = h / 480
    const road = h * ROAD
    for (const [at, s] of [
        [0.03, 1.15],
        [0.13, 0.86],
        [0.9, 0.95],
        [0.99, 1.2],
    ] as const)
        pine(ctx, w * at, road + 8, h * 0.66 * s, '#143028', rng)
    fill(
        ctx,
        '#1a3a2e',
        `M0 ${h}V${road - 24 * u}Q${w * 0.2} ${road - 36 * u} ${w * 0.4} ${road - 16 * u}T${w * 0.8} ${road - 22 * u}T${w} ${road - 30 * u}V${h}Z`,
    )
    for (let x = 0; x < w; x += 3) {
        const y = road - 14 * u + Math.sin(x * 0.02) * 6 * u
        line(
            ctx,
            rng() < 0.3 ? '#3f6a4c' : '#234a38',
            `M${x} ${y}q${rng() * 3 - 1.5} -6 ${rng() * 6 - 3} ${-8 - rng() * 9}`,
            0.9,
        )
    }
    rect(ctx, '#26343a', 0, road - 4, w, h)
    rect(ctx, '#55686a', 0, road - 4, w, 1.2)
    for (let x = 14; x < w; x += 70) rect(ctx, '#b8bfa0', x, road + 16 * u, 34, 2.4)
    paintSign(ctx, w * 0.82, road, u)
    paintPhoneBox(ctx, w * 0.14, road, u)
    paintLoad(ctx, w * 0.67, road + 3, u)
    paintVan(ctx, w * 0.42, road + 5 * u, u * 1.25, rng)
}

function paintMoon(ctx: Ctx, x: number, y: number, r: number) {
    ctx.fillStyle = radial(ctx, x, y, r * 3, [
        [0, '#eaf6c890'],
        [0.33, '#b8e0a040'],
        [1, '#b8e0a000'],
    ])
    ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6)
    ctx.fillStyle = radial(ctx, x - r * 0.2, y - r * 0.2, r * 1.3, [
        [0, '#f1f5d2'],
        [0.7, '#d3e2ac'],
        [1, '#a4c48c'],
    ])
    ctx.fill(new Path2D(circle(x, y, r)))
    for (const [dx, dy, s] of [
        [-0.35, -0.3, 0.24],
        [0.3, 0.15, 0.3],
        [-0.15, 0.5, 0.18],
        [0.5, -0.4, 0.12],
    ] as const)
        disc(ctx, '#9cbc8440', x + dx * r, y + dy * r, s * r)
}

function paintClouds(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < 20; i++) {
        const [x, y, long, tall] = [
            rng() * w,
            h * (0.08 + rng() * 0.4),
            w * (0.1 + rng() * 0.2),
            2 + rng() * 4,
        ]
        ctx.fillStyle = rgba(rng() < 0.6 ? '#14342e' : '#b9d8a0', 0.08 + rng() * 0.13)
        ctx.beginPath()
        ctx.ellipse(x, y, long, tall, 0, 0, Math.PI * 2)
        ctx.ellipse(x + long * 0.3, y - tall, long * 0.5, tall, 0, 0, Math.PI * 2)
        ctx.fill()
    }
}

function paintBats(ctx: Ctx, x: number, y: number, r: number, rng: Rng) {
    for (let i = 0; i < 11; i++) {
        const [bx, by, s] = [
            x + (rng() - 0.6) * r * 4,
            y + (rng() - 0.5) * r * 1.8,
            2 + rng() * 3.4,
        ]
        fill(
            ctx,
            '#1b3a32',
            `M${bx} ${by}Q${bx + s} ${by - s * 1.3} ${bx + 2.4 * s} ${by - s * 0.5}Q${bx + 1.8 * s} ${by - s * 0.2} ${bx + 1.6 * s} ${by + s * 0.4}Q${bx + s} ${by} ${bx} ${by + s * 0.7}Q${bx - s} ${by} ${bx - 1.6 * s} ${by + s * 0.4}Q${bx - 1.8 * s} ${by - s * 0.2} ${bx - 2.4 * s} ${by - s * 0.5}Q${bx - s} ${by - s * 1.3} ${bx} ${by}Z`,
        )
    }
}

function ridge(
    ctx: Ctx,
    w: number,
    base: number,
    rise: number,
    tone: string,
    step: number,
    rng: Rng,
) {
    for (let x = -step; x < w + step; x += step * (0.5 + rng() * 0.6)) {
        const swell = 0.45 + 0.3 * Math.sin(x * 0.011 + step) + 0.12 * Math.sin(x * 0.03)
        pine(ctx, x, base, rise * swell * (0.7 + rng() * 0.6) + 5, tone, rng, step * 0.75)
    }
    rect(ctx, tone, 0, base - 3, w, 6)
}

function pine(
    ctx: Ctx,
    x: number,
    base: number,
    tall: number,
    tone: string,
    rng: Rng,
    half = tall * 0.17,
) {
    const tiers = Math.max(4, Math.round(tall / 13))
    let left = ''
    let right = ''
    for (let i = 1; i <= tiers; i++) {
        const y = base - tall + (tall * 0.94 * i) / tiers
        const reach = half * (i / tiers) ** 0.8 * (0.8 + rng() * 0.35)
        right += `L${x + reach} ${y}L${x + reach * 0.42} ${y - (tall / tiers) * 0.22}`
        left = `L${x - reach * 0.42} ${y - (tall / tiers) * 0.22}L${x - reach} ${y}` + left
    }
    fill(ctx, tone, `M${x} ${base - tall}${right}L${x + 1} ${base}H${x - 1}${left}Z`)
}

function paintCabin(ctx: Ctx, x: number, base: number, u: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    ctx.fillStyle = radial(ctx, 6, -14, 46, [
        [0, '#ffd07a70'],
        [1, '#ffd07a00'],
    ])
    ctx.fillRect(-40, -60, 92, 62)
    fill(ctx, '#142e28', 'M-24 0V-20H28V0ZM-30 -18L-4 -40H10L34 -18ZM16 -44H22V-30H16Z')
    for (let y = -17; y < 0; y += 4) line(ctx, '#23493c', `M-24 ${y}H28`, 0.7)
    rect(ctx, '#ffd98a', -16, -15, 10, 8)
    rect(ctx, '#ffd98a', 14, -15, 8, 8)
    line(ctx, '#142e28', 'M-11 -15V-7M-16 -11H-6M18 -15V-7M14 -11H22', 1)
    rect(ctx, '#0e211d', 0, -16, 8, 16)
    line(ctx, '#142e28', 'M-34 1H-70M-40 1V8M-52 1V8M-66 1V8', 2)
    for (let i = 0; i < 4; i++)
        disc(ctx, rgba('#cfe4c0', 0.13 - i * 0.02), 20 + i * 5, -50 - i * 9, 4 + i * 2.4)
    ctx.restore()
}

function paintGlitter(ctx: Ctx, w: number, h: number, x: number, water: number, rng: Rng) {
    for (let i = 0; i < 150; i++) {
        const t = rng() ** 1.4
        const y = water + 7 + t * h * 0.26
        const near = rng() < 0.65
        const cx = near ? x + (rng() - 0.5) * (30 + t * 110) : rng() * w
        const half = (3 + rng() * 12) * (0.6 + t)
        line(
            ctx,
            rgba('#e4f2c0', near ? 0.32 * (1 - t * 0.7) : 0.08),
            `M${cx - half} ${y}H${cx + half}`,
            0.7 + t,
        )
    }
}

function paintRower(ctx: Ctx, x: number, y: number, u: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(u, u)
    const ink = '#10271f'
    line(ctx, '#23483c', 'M22 -34L10 10', 1.7)
    fill(ctx, ink, 'M-9 0Q-13 -16 -6 -27Q-7 -38 3 -41Q8 -40 10 -34Q8 -31 8 -27Q14 -18 13 0Z')
    fill(ctx, '#07140f', 'M9.4 -35Q3 -37 2 -31Q2 -26 7.4 -25.6Z')
    fill(
        ctx,
        '#cdd8b0',
        'M9.4 -34.6Q4.6 -36 4 -31.6Q4 -29.6 5.6 -29L6 -26.8H9L9.4 -29Q10.800 -31 9.400 -34.6Z',
    )
    disc(ctx, ink, 6.4, -31.8, 0.9)
    disc(ctx, ink, 9.1, -31.8, 0.7)
    line(ctx, ink, 'M4 -21Q12 -20 19 -24M5 -16Q12 -12 15 -9', 3.4)
    fill(ctx, ink, 'M-34 -5Q0 3 36 -7Q32 7 18 8H-18Q-30 7 -34 -5Z')
    fill(ctx, ink, 'M-27 -3L-24 -20Q-26 -26 -20 -26Q-14 -26 -16 -20L-15 -3Z')
    line(ctx, ink, 'M-20 -25L-20 -40', 2.6)
    line(
        ctx,
        rgba('#e4f2c0', 0.5),
        'M-34 -5Q0 3 36 -7M-6 -28Q-7 -38 3 -41M-9 -4Q-12 -16 -6 -26',
        0.8,
    )
    line(ctx, rgba('#e4f2c0', 0.2), 'M-40 10H-6M4 12H44M-20 15H16', 1)
    ctx.restore()
}

function paintSign(ctx: Ctx, x: number, base: number, u: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    rect(ctx, '#5c6e68', -17, -46, 3, 46)
    rect(ctx, '#5c6e68', 14, -46, 3, 46)
    rect(ctx, '#0f1f1c', -34, -78, 68, 36)
    rect(ctx, '#2c6a62', -32.6, -76.6, 65.2, 33.2)
    line(ctx, '#b4cfb8', 'M-31 -75H31V-45H-31Z', 0.9)
    ctx.fillStyle = '#d2e2c8'
    ctx.font = '700 10px Rajdhani, "Liberation Sans", Arial'
    ctx.textAlign = 'center'
    ctx.fillText('VENUE', -10, -61.5)
    ctx.fillText('666', 20, -61.5)
    ctx.fillText('HOME', -11, -49.5)
    ctx.fillText('667', 20, -49.5)
    ctx.restore()
}

function paintPhoneBox(ctx: Ctx, x: number, base: number, u: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    ctx.fillStyle = radial(ctx, 0, -38, 60, [
        [0, '#e8f4c050'],
        [1, '#e8f4c000'],
    ])
    ctx.fillRect(-60, -98, 120, 98)
    rect(ctx, '#0f1f1c', -17, -74, 34, 74)
    rect(ctx, '#7c3a34', -16, -73, 32, 72)
    rect(ctx, '#d8e4b4', -12, -62, 24, 48)
    rect(ctx, '#2a3a36', -5, -48, 10, 14)
    line(ctx, '#2a3a36', 'M4 -40Q9 -30 4 -24', 1)
    line(ctx, '#7c3a34', 'M-12 -46H12M-12 -30H12M0 -62V-14', 1.6)
    rect(ctx, '#efe8c8', -13, -71, 26, 5.4)
    ctx.restore()
}

function paintLoad(ctx: Ctx, x: number, base: number, u: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    const box = (bx: number, by: number, s: number) => {
        rect(ctx, '#121f1e', bx, by, s, s)
        rect(ctx, '#3f544c', bx + 2, by + 2, s - 4, s - 4)
        for (const dx of [0.3, 0.7])
            for (const dy of [0.3, 0.7]) disc(ctx, '#22332f', bx + dx * s, by + dy * s, s * 0.16)
    }
    box(-30, -30, 30)
    box(3, -30, 30)
    box(-16, -60, 30)
    rect(ctx, '#121f1e', -14, -70, 26, 10)
    rect(ctx, '#a8a070', -12, -67.5, 22, 4)
    fill(ctx, '#121f1e', 'M36 0L42 -34L45 -36L46 -48H50L50 -36L53 -33L56 0Z')
    disc(ctx, '#8a3c38', 72, -14, 14)
    disc(ctx, '#c8ccae', 72, -14, 11.4)
    ctx.translate(72, -14)
    emblem(ctx, '#24413a')
    ctx.restore()
}

function paintVan(ctx: Ctx, x: number, base: number, u: number, rng: Rng) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(u, u)
    ctx.fillStyle = 'rgba(6,14,14,.5)'
    ctx.beginPath()
    ctx.ellipse(0, 1, 76, 5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = hGradient(ctx, 72, 190, [
        [0, '#ffeeaa50'],
        [1, '#ffeeaa00'],
    ])
    ctx.fill(new Path2D('M72 -20L190 -34V14L72 -12Z'))
    const body = 'M-72 -8V-52Q-72 -60 -64 -60H26Q34 -60 38 -53L48 -34L68 -30Q73 -28 73 -22V-8Z'
    ctx.fillStyle = vGradient(ctx, -60, -6, [
        [0, '#c9cfb6'],
        [0.5, '#a3ae98'],
        [1, '#66786c'],
    ])
    ctx.fill(new Path2D(body))
    line(ctx, '#0f1c1a', body, 1.4)
    rect(ctx, '#8a4038', -71.4, -30, 143, 5)
    fill(ctx, '#24403c', 'M14 -54H26Q30 -54 33 -49L41 -35H14Z')
    fill(ctx, '#24403c', 'M-14 -54H9V-35H-14Z')
    line(ctx, '#7fa890', 'M17 -38L25 -52M-10 -38L-2 -52', 1.2)
    line(ctx, '#4c5c54', 'M-18 -58V-9M11.500 -58V-9M43 -33V-9', 0.9)
    ctx.save()
    ctx.translate(-45, -43)
    ctx.scale(1.35, 1.35)
    emblem(ctx, '#4a2028')
    ctx.restore()
    fill(ctx, '#92a08c', 'M44 -35L62 -66L67 -65L52 -33Z')
    line(ctx, '#0f1c1a', 'M44 -35L62 -66L67 -65L52 -33ZM60 -31L62 -52', 1)
    for (let i = 0; i < 16; i++) {
        const [px, py, r] = [58 + rng() * 10 + i * 1.5, -38 - i * 5.5, 7 + i * 1.5]
        ctx.fillStyle = radial(ctx, px, py, r, [
            [0, rgba('#e6f0d4', 0.3 - i * 0.015)],
            [1, rgba('#e6f0d4', 0)],
        ])
        ctx.fillRect(px - r, py - r, r * 2, r * 2)
    }
    for (const wx of [-46, 46]) {
        disc(ctx, '#0f1c1a', wx, -8, 12)
        disc(ctx, '#7f8d84', wx, -8, 5.6)
        disc(ctx, '#33443f', wx, -8, 2.4)
    }
    rect(ctx, '#33443f', -75, -11, 20, 3.4)
    rect(ctx, '#33443f', 60, -11, 15, 3.4)
    ctx.fillStyle = radial(ctx, 71, -20, 24, [
        [0, '#fff6c8d0'],
        [1, '#fff6c800'],
    ])
    ctx.fillRect(47, -44, 48, 48)
    disc(ctx, '#fffbe0', 71, -20, 3)
    disc(ctx, '#ff9a4a', -71.4, -18, 2.6)
    for (let i = 0; i < 9; i++)
        disc(ctx, '#7a5236', -66 + rng() * 128, -12 - rng() * 5, 0.8 + rng() * 1.6)
    rect(ctx, '#22332f', -60, -69, 74, 8)
    for (const [bx, bw] of [
        [-56, 18],
        [-36, 26],
        [-7, 16],
    ] as const) {
        rect(ctx, '#121f1e', bx, -77, bw, 12)
        rect(ctx, '#93a090', bx, -77, bw, 1.4)
    }
    ctx.restore()
}
