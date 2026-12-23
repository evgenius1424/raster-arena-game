import type { Rng } from '../../core/random'
import { disc, fill, glow, rect, rgba, stroke, vGradient } from '../canvas'

type Ctx = CanvasRenderingContext2D

const HEIGHT = 480
const SILL = 292
const HEAD = 74
const BAY = 92
const BLINDS = [46, 30, 62, 38, 88, 34, 54]

export function paintWindows(ctx: Ctx, w: number, h: number, rng: Rng) {
    const { scale, width } = frame(ctx, w, h)
    ctx.fillStyle = vGradient(ctx, 0, HEIGHT, [
        [0, '#38323f'],
        [0.62, '#4e424c'],
        [1, '#2b2a36'],
    ])
    ctx.fillRect(0, 0, width, HEIGHT)
    paintSky(ctx, width, rng)
    paintBusinessPark(ctx, width, rng)
    paintWall(ctx, width)
    paintCeiling(ctx, width)
    paintSunbeams(ctx, width)
    ctx.restore()
    return scale
}

export function paintFloor(ctx: Ctx, w: number, h: number, rng: Rng) {
    const { width } = frame(ctx, w, h)
    paintCorner(ctx, width - 178, 158)
    paintWhiteboard(ctx, 66, 172)
    paintBanner(ctx, width * 0.452, 68)
    for (const [i, y] of [322, 366, 424].entries()) {
        ctx.fillStyle = vGradient(ctx, y - 40, y + 60, [
            [0, rgba('#23222e', 0)],
            [0.5, rgba('#23222e', 0.36)],
            [1, rgba('#1f1f2a', 0.62)],
        ])
        ctx.fillRect(0, y - 40, width, 200)
        if (i === 0) paintCrew(ctx, width * 0.525, y + 4)
        paintCubicles(ctx, width, y, 0.62 + i * 0.3, i, rng)
    }
    ctx.fillStyle = vGradient(ctx, 400, HEIGHT, [
        [0, rgba('#1b1a25', 0)],
        [1, rgba('#1b1a25', 0.6)],
    ])
    ctx.fillRect(0, 400, width, 80)
    ctx.restore()
}

function frame(ctx: Ctx, w: number, h: number) {
    const scale = h / HEIGHT
    ctx.save()
    ctx.scale(scale, scale)
    return { scale, width: w / scale }
}

function paintSky(ctx: Ctx, w: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, HEAD, SILL, [
        [0, '#6a5c78'],
        [0.35, '#97707e'],
        [0.68, '#cd8f78'],
        [0.88, '#e8b083'],
        [1, '#e9b98c'],
    ])
    ctx.fillRect(0, HEAD, w, SILL - HEAD)
    for (let i = 0; i < 16; i++) {
        const x = rng() * w,
            y = 120 + rng() * 96,
            len = 40 + rng() * 90
        fill(
            ctx,
            y > 170 ? '#f3c39a40' : '#b98a8c40',
            `M${x - len} ${y}Q${x - len * 0.3} ${y - 5} ${x} ${y - 3}T${x + len} ${y}Q${x} ${y + 4} ${x - len} ${y}Z`,
        )
    }
    const sun = w * 0.45
    glow(ctx, sun, 236, 150, '#ffd9a0', 0.55)
    disc(ctx, '#ffe9c4', sun, 236, 17)
}

function paintBusinessPark(ctx: Ctx, w: number, rng: Rng) {
    let hills = `M0 ${SILL}V250`
    for (let x = 0; x <= w + 60; x += 60)
        hills += `Q${x + 30} ${232 + rng() * 14} ${x + 60} ${246 + rng() * 6}`
    fill(ctx, '#b27a74', `${hills}V${SILL}Z`)
    for (let x = -10; x < w; ) {
        const bw = 34 + rng() * 46,
            bh = 14 + rng() * 26
        const y = 276 - bh
        rect(ctx, '#87616a', x, y, bw, bh + 20)
        rect(ctx, '#d79c80', x, y, bw, 0.9)
        rect(ctx, '#87616a', x + bw * 0.6, y - 4, 9, 4)
        for (let fy = y + 4; fy < 272; fy += 6) {
            rect(ctx, '#6c4e5c', x + 3, fy, bw - 6, 2.6)
            for (let fx = x + 4; fx < x + bw - 6; fx += 5)
                if (rng() < 0.22) rect(ctx, '#ffd79a', fx, fy, 3, 2.6)
        }
        x += bw + 6 + rng() * 26
    }
    const tower = w * 0.66
    stroke(
        ctx,
        `M${tower - 8} 276L${tower - 5} 226M${tower + 8} 276L${tower + 5} 226M${tower} 276V226M${tower - 7} 256H${tower + 7}M${tower - 7} 256L${tower + 6} 240M${tower + 7} 256L${tower - 6} 240`,
        '#7a5563',
        1.4,
    )
    fill(
        ctx,
        '#7a5563',
        `M${tower - 13} 214Q${tower} 203 ${tower + 13} 214V224Q${tower} 233 ${tower - 13} 224Z`,
    )
    stroke(ctx, `M${tower - 11} 214Q${tower} 205 ${tower + 11} 214`, '#dca184', 0.9)
    for (let x = 6; x < w; x += 15 + rng() * 26) {
        const r = 5 + rng() * 5
        rect(ctx, '#5b4452', x - 0.6, 276, 1.2, 10)
        disc(ctx, '#6d505c', x, 276 - r * 0.4, r)
        disc(ctx, '#7c5a62', x - r * 0.3, 274 - r * 0.6, r * 0.6)
    }
    rect(ctx, '#594656', 0, 282, w, 12)
    for (let x = 8; x < w; x += 19) {
        if (rng() < 0.3) continue
        fill(
            ctx,
            ['#7d6470', '#94706e', '#6a5a70', '#a5807a'][Math.floor(rng() * 4)]!,
            `M${x} 289v-3q0 -1.4 2 -1.6l1.8 -2.4q.4 -.6 1.4 -.6h4q1 0 1.6 .7l1.8 2.3q2.2 .2 2.2 2v2.6Z`,
        )
        disc(ctx, '#3f3342', x + 3.4, 289, 1.4)
        disc(ctx, '#3f3342', x + 11.2, 289, 1.4)
        rect(ctx, '#f2c398', x + 5.2, 282, 4, 0.7)
    }
}

function paintWall(ctx: Ctx, w: number) {
    const bays = Math.ceil(w / BAY)
    for (let i = 0; i < bays; i++) {
        const x = i * BAY
        const drop = BLINDS[i % BLINDS.length]!
        const skew = i === 4 ? 16 : 0
        for (let y = HEAD + 8; y < HEAD + 8 + drop; y += 4) {
            const t = (y - HEAD) / drop
            stroke(ctx, `M${x + 5} ${y}L${x + BAY - 5} ${y + skew * t}`, '#5c4b56', 2.5)
            stroke(
                ctx,
                `M${x + 5} ${y + 1.4}L${x + BAY - 5} ${y + 1.4 + skew * t}`,
                '#f0b98a80',
                0.5,
            )
        }
        stroke(
            ctx,
            `M${x + 18} ${HEAD + 8}V${HEAD + 8 + drop}M${x + BAY - 18} ${HEAD + 8}V${HEAD + 8 + drop}`,
            '#4a3c48',
            0.7,
        )
        stroke(ctx, `M${x + 10} ${HEAD + 8}V${HEAD + drop + 36}`, '#4a3c4890', 0.6)
        rect(ctx, '#453b47', x - 4, HEAD - 6, 8, SILL - HEAD + 8)
        rect(ctx, '#c08c7a', x + 3.2, HEAD, 0.8, SILL - HEAD)
        rect(ctx, '#453b47', x, 206, BAY, 2.6)
        rect(ctx, '#c08c7a90', x + 4, 208.4, BAY - 8, 0.6)
    }
    rect(ctx, '#463c48', 0, HEAD - 8, w, 14)
    rect(ctx, '#b0827690', 0, HEAD + 5.6, w, 0.7)
    rect(ctx, '#5b4d56', 0, SILL, w, 5)
    rect(ctx, '#d8a284', 0, SILL, w, 1)
    ctx.fillStyle = vGradient(ctx, SILL, 340, [
        [0, '#4d444f'],
        [1, '#383542'],
    ])
    ctx.fillRect(0, SILL + 5, w, 48)
    for (let x = 6; x < w; x += BAY) {
        rect(ctx, '#3c3742', x + 8, SILL + 12, BAY - 28, 20)
        for (let k = x + 11; k < x + BAY - 22; k += 3.4) rect(ctx, '#584d58', k, SILL + 14, 1.4, 16)
    }
}

function paintCeiling(ctx: Ctx, w: number) {
    ctx.fillStyle = vGradient(ctx, 0, HEAD, [
        [0, '#2f2c3a'],
        [1, '#4b434e'],
    ])
    ctx.fillRect(0, 0, w, HEAD - 6)
    const mid = w / 2
    const lines = [0, 26, 44, 56, HEAD - 8]
    const at = (k: number, y: number) => mid + k * (64 - (y / HEAD) * 34)
    for (const y of lines) rect(ctx, '#645864', 0, y, w, 0.8)
    const reach = Math.ceil(w / 60) + 2
    for (let k = -reach; k <= reach; k++)
        stroke(ctx, `M${at(k, 0)} 0L${at(k, HEAD - 8)} ${HEAD - 8}`, '#645864', 0.7)
    for (let row = 0; row < 4; row++)
        for (let k = -reach; k < reach; k++) {
            if ((k + row * 2 + 40) % 5) continue
            const y = lines[row]! + 1.4,
                b = lines[row + 1]! - 1
            const path = `M${at(k, y) + 2} ${y}H${at(k + 1, y) - 2}L${at(k + 1, b) - 2} ${b}H${at(k, b) + 2}Z`
            fill(ctx, row === 1 && k === 1 ? '#6f6a72' : '#c9d2c6b0', path)
            const m = (at(k, y) + at(k + 1, y)) / 2,
                n = (at(k, b) + at(k + 1, b)) / 2
            stroke(ctx, `M${m} ${y}L${n} ${b}`, '#8d918f', 0.6)
            glow(ctx, m, (y + b) / 2, 34, '#dcebd8', 0.12)
        }
    fill(ctx, '#5b4a44', `M${at(-3, 28) + 6} 30q14 -4 18 3q-3 9 -12 8q-10 -2 -6 -11Z`)
}

function paintSunbeams(ctx: Ctx, w: number) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let x = -40; x < w; x += BAY) {
        ctx.fillStyle = vGradient(ctx, 180, 470, [
            [0, '#ffb87a00'],
            [0.3, '#ffb87a24'],
            [1, '#ff9a6a00'],
        ])
        for (let k = 0; k < 4; k++) ctx.fill(new Path2D(`M${x + k * 20} 180h13l64 290h-22Z`))
    }
    ctx.restore()
}

function paintCubicles(ctx: Ctx, w: number, y: number, s: number, row: number, rng: Rng) {
    const pitch = 104 * s
    ctx.save()
    ctx.globalAlpha = 0.74
    for (let x = -pitch * (0.3 + row * 0.22), i = 0; x < w; x += pitch, i++) {
        const u = (n: number) => n * s
        const kind = (i * 3 + row * 2) % 5
        ctx.save()
        ctx.translate(x, y)
        rect(ctx, '#34343f', u(2), u(-6), u(100), u(80))
        monitor(ctx, u, kind)
        if (kind === 1 || kind === 4) worker(ctx, u, kind)
        chair(ctx, u, 76)
        if (kind === 2) plant(ctx, u, 14)
        if (kind === 0) pile(ctx, u, 12)
        ctx.fillStyle = vGradient(ctx, 0, u(60), [
            [0, '#57636c'],
            [1, '#3a424d'],
        ])
        ctx.fillRect(0, u(18), u(101), u(60))
        rect(ctx, '#8a8a8e', 0, u(16.6), u(101), u(1.8))
        rect(ctx, '#d3a487', 0, u(16.4), u(101), u(0.6))
        rect(ctx, '#7a7c82', u(-1.4), u(-12), u(3), u(92))
        ctx.fillStyle = '#4b5661'
        ctx.fillRect(u(1.6), u(-12), u(17), u(30))
        rect(ctx, '#a08a84', u(-1.4), u(-13), u(20), u(1.4))
        for (let k = 0; k < 3; k++)
            if (rng() < 0.7)
                rect(
                    ctx,
                    ['#c9b562', '#c8bfae', '#b27a80'][k]!,
                    u(4 + (k % 2) * 7),
                    u(-8 + k * 7),
                    u(4.6),
                    u(4.8),
                )
        if (kind === 3) {
            rect(ctx, '#bdb4a4', u(40), u(26), u(18), u(13))
            stroke(
                ctx,
                `M${u(43)} ${u(30)}L${u(47)} ${u(32)}L${u(50)} ${u(31)}L${u(55)} ${u(37)}`,
                '#a5484a',
                u(0.9),
            )
        }
        ctx.restore()
    }
    ctx.restore()
}

function monitor(ctx: Ctx, u: (n: number) => number, kind: number) {
    const x = 30
    rect(ctx, '#23242e', u(x), u(-6), u(27), u(19))
    glow(ctx, u(x + 13.5), u(3), u(30), '#a8d0dc', 0.16)
    rect(ctx, kind === 1 ? '#5d8a68' : '#7f9fae', u(x + 1.6), u(-4.4), u(23.8), u(14.6))
    if (kind === 1)
        for (let i = 0; i < 6; i++)
            rect(ctx, '#dcd8cc', u(x + 3 + i * 3.7), u(-3), u(2.8), u(3.4 + ((i * 3) % 4) * 1.6))
    else
        for (let i = 0; i < 4; i++)
            rect(ctx, '#bccdd2', u(x + 3.4), u(-2.4 + i * 2.8), u(8 + ((i * 7) % 5) * 2.4), u(0.9))
    rect(ctx, '#23242e', u(x + 11), u(13), u(5), u(5))
}

function chair(ctx: Ctx, u: (n: number) => number, x: number) {
    fill(
        ctx,
        '#2c2c38',
        `M${u(x - 7)} ${u(20)}V${u(2)}Q${u(x)} ${u(-5)} ${u(x + 7)} ${u(2)}V${u(20)}Z`,
    )
    stroke(ctx, `M${u(x - 6)} ${u(3)}Q${u(x)} ${u(-3)} ${u(x + 6)} ${u(3)}`, '#8c6f70', u(0.8))
}

function worker(ctx: Ctx, u: (n: number) => number, kind: number) {
    const x = 74
    disc(ctx, '#2a2733', u(x), u(-7), u(5.4))
    fill(
        ctx,
        '#33303d',
        `M${u(x - 10)} ${u(20)}Q${u(x - 9)} ${u(0)} ${u(x)} ${u(-1)}Q${u(x + 9)} ${u(0)} ${u(x + 10)} ${u(20)}Z`,
    )
    if (kind === 1)
        fill(
            ctx,
            '#2a2733',
            `M${u(x - 6)} ${u(-8)}Q${u(x)} ${u(-17)} ${u(x + 6)} ${u(-7)}L${u(x + 6)} ${u(0)}H${u(x - 6)}Z`,
        )
    stroke(
        ctx,
        `M${u(x - 5)} ${u(-9)}Q${u(x - 2)} ${u(-13)} ${u(x + 3)} ${u(-12)}`,
        '#c08a78',
        u(0.8),
    )
}

function plant(ctx: Ctx, u: (n: number) => number, x: number) {
    for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.34
        const l = 17 - Math.abs(i - 4)
        stroke(
            ctx,
            `M${u(x + 8)} ${u(15)}Q${u(x + 8 + Math.cos(a) * l * 0.6)} ${u(12 + Math.sin(a) * l)} ${u(x + 8 + Math.cos(a) * l)} ${u(14 + Math.sin(a) * l)}`,
            i % 2 ? '#5b7262' : '#4a6058',
            u(2),
        )
    }
}

function pile(ctx: Ctx, u: (n: number) => number, x: number) {
    for (let i = 0; i < 9; i++)
        rect(
            ctx,
            i % 3 ? '#a89f92' : '#8a7f78',
            u(x + 6 + ((i * 5) % 3) * 0.8),
            u(15 - i * 2),
            u(13),
            u(1.6),
        )
}

function paintCorner(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 0.82
    rect(ctx, '#3f3843', 0, 0, 130, 152)
    rect(ctx, '#c08c7a', 0, 0, 130, 1)
    ctx.fillStyle = vGradient(ctx, 14, 100, [
        [0, '#c79a76'],
        [1, '#a87a68'],
    ])
    ctx.fillRect(8, 14, 76, 86)
    ctx.save()
    ctx.translate(8, -26)
    fill(
        ctx,
        '#3c3240',
        'M14 126Q24 72 42 70Q38 66 38 58Q38 46 47 46Q56 46 56 57Q56 66 52 70Q70 73 80 126Z',
    )
    fill(
        ctx,
        '#c98f74',
        'M39.6 57Q40 49 47.4 49.6Q54.6 49 54.8 57Q54.6 66.6 47.4 67.4Q40.4 66.6 39.6 57Z',
    )
    fill(ctx, '#c9b8a8', 'M41 72L47 78L53 72L51 68H43Z')
    fill(ctx, '#8f3f46', 'M45.6 76H48.6L50.6 100L47 106L43.6 100Z')
    fill(ctx, '#d8d0cc', 'M38.4 57Q36 43 48 42.6Q59 43 56.4 56Q54 50.4 48 51.4Q41 50.4 38.4 57Z')
    ctx.restore()
    for (let i = 0; i < 21; i++) {
        const sy = 17 + i * 4
        const pull = i === 3 ? -4 : i === 4 ? 3.4 : i === 2 ? -1.6 : i === 5 ? 1.4 : 0
        stroke(ctx, `M8 ${sy}H42Q54 ${sy + pull * 1.7} 66 ${sy}H84`, '#5f5058', 2.1)
        stroke(
            ctx,
            `M8 ${sy + 1.2}H42Q54 ${sy + 1.2 + pull * 1.7} 66 ${sy + 1.2}H84`,
            '#d8a98a90',
            0.4,
        )
    }
    for (const ex of [51.6, 57.6]) {
        disc(ctx, '#efe2cf', ex, 31, 1.7)
        disc(ctx, '#231f2a', ex - 0.5, 31, 0.8)
    }
    stroke(ctx, 'M20 14V100M72 14V100', '#4b3e48', 0.7)
    stroke(ctx, 'M7 13H85V101H7Z', '#5f525c', 2.2)
    rect(ctx, '#6b5248', 94, 14, 30, 138)
    rect(ctx, '#86685a', 95.4, 15.4, 27.2, 136)
    stroke(ctx, 'M99 66H119V142H99Z', '#6b5248', 1.2)
    rect(ctx, '#b88a78', 99, 20, 20, 38)
    disc(ctx, '#d8b48a', 98.6, 88, 1.8)
    rect(ctx, '#d9cbb0', 97.4, 60, 23.2, 5)
    text(ctx, 'ACTING BOSS', 109, 63.7, 3.1, '#4a3a38')
    ctx.restore()
}

function paintWhiteboard(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 0.78
    rect(ctx, '#6f6670', -2, -2, 104, 66)
    ctx.fillStyle = vGradient(ctx, 0, 62, [
        [0, '#cdbfb4'],
        [1, '#b5a5a0'],
    ])
    ctx.fillRect(0, 0, 100, 62)
    text(ctx, 'MORALE', 24, 9.4, 7, '#6a4a58')
    stroke(ctx, 'M9 14V52H58', '#4a4452', 1)
    stroke(ctx, 'M11 19L19 22L26 20L33 31L40 29L48 44L55 49', '#b0444a', 1.8)
    stroke(ctx, 'M55 49l-5 -.6M55 49l-.8 -5', '#b0444a', 1.5)
    text(ctx, 'PIZZA', 44, 23, 4, '#4a6a86')
    stroke(ctx, 'M38 24L29 21.4', '#4a6a86', 0.7)
    text(ctx, 'IDEAS', 80, 12, 5, '#4a6a5a')
    for (const [i, s] of ['1. more', '2. less', '3. pizza'].entries())
        text(ctx, s, 80, 22 + i * 8, 4.6, '#4a4452')
    stroke(ctx, 'M70 20.6H90', '#b0444a', 0.8)
    rect(ctx, '#6f6670', 0, 62, 100, 3)
    for (const [i, c] of ['#b0444a', '#4a6a86', '#4a6a5a'].entries())
        rect(ctx, c, 58 + i * 12, 61, 9, 1.6)
    ctx.restore()
}

function paintBanner(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 0.8
    ctx.scale(0.72, 0.72)
    const letters = 'GOODBYE GAR'
    const half = 92
    const sag = (t: number) => 20 * (1 - t * t) + 4
    let rope = `M${-half - 10} -12`
    for (let i = 0; i <= 20; i++) {
        const t = i / 10 - 1
        rope += `L${t * half} ${sag(t) - 4}`
    }
    stroke(ctx, `${rope}L${half + 10} -12`, '#6d5a5c', 0.8)
    const pitch = 15.4
    for (const [i, c] of [...letters, 'Y'].entries()) {
        if (c === ' ') continue
        const last = i === letters.length
        const at = last ? half - 5 : -half + 6 + i * pitch
        const t = at / half
        ctx.save()
        ctx.translate(at, sag(t) - 4)
        ctx.rotate(-t * 0.22)
        const w = last ? 7.4 : 13.6
        fill(
            ctx,
            ['#a9807a', '#8f8d86', '#b39a72', '#76868c'][i % 4]!,
            `M${-w / 2} 0H${w / 2}V15L0 19.4L${-w / 2} 15Z`,
        )
        ctx.scale(last ? 0.55 : 1, 1)
        text(ctx, c, 0, 12.4, 11, '#f2e2cc')
        ctx.restore()
    }
    ctx.restore()
}

function paintCrew(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    const body = '#2b2833'
    const rim = '#c98f7a'
    stroke(ctx, 'M-22 -34L-8 -46L52 -74', body, 1.6)
    stroke(ctx, 'M-8 -46.8L52 -74.8', rim, 0.5)
    fill(ctx, '#3a3540', 'M50 -78Q60 -80 64 -74Q62 -68 53 -69Q48 -72 50 -78Z')
    stroke(ctx, 'M51 -77.4Q58 -79 62.6 -75', rim, 0.8)
    fill(ctx, body, 'M-34 14Q-33 -30 -28 -34Q-23 -38 -18 -34Q-12 -28 -12 14Z')
    stroke(ctx, 'M-27 -30L-22 -36M-18 -30L-8 -45', body, 5)
    disc(ctx, body, -23, -42, 6)
    stroke(ctx, 'M-29 -43Q-28 -49.6 -22 -49.4Q-17 -49 -17 -43', '#4a4450', 1.8)
    disc(ctx, '#4a4450', -23, -41.6, 2.4)
    fill(ctx, body, 'M8 14Q8 -24 14 -28Q21 -32 27 -27Q32 -20 32 14Z')
    disc(ctx, body, 21, -36, 6.2)
    fill(ctx, body, 'M13.6 -36Q14 -44 22 -43.4Q28 -42 28 -37L33 -36.4V-35Z')
    fill(ctx, '#37333f', 'M11 -47H31V-36H11Z')
    fill(ctx, '#37333f', 'M31 -45.6L40 -48.6V-34.6L31 -37.4Z')
    disc(ctx, '#6f94a4', 38.6, -41.6, 2.2)
    stroke(ctx, 'M13 -47V-51H27V-47M11.6 -46.4H30.4', rim, 0.8)
    disc(ctx, '#ff5a50', 27.6, -44, 1.1)
    glow(ctx, 27.6, -44, 7, '#ff5a50', 0.5)
    stroke(ctx, 'M26 -24Q36 -26 34 -35', body, 4.4)
    ctx.restore()
}

function text(ctx: Ctx, s: string, x: number, y: number, size: number, color: string) {
    ctx.fillStyle = color
    ctx.font = `700 ${size}px "Trebuchet MS", "DejaVu Sans", sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText(s, x, y)
}
