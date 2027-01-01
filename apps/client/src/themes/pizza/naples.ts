import type { Rng } from '../../core/random'
import { createArt, disc, fill, rect, vGradient, glow } from '../canvas'
import type { LiveMap, MapGrid } from '../types'
import { line, type Ctx } from './draw'

export function paintBay(c: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    c.save()
    c.scale(w / 640, h / 480)
    c.fillStyle = vGradient(c, 0, 480, [
        [0, '#74b8b8'],
        [0.26, '#deeadc'],
        [0.52, '#ffe6ba'],
        [0.64, '#ffbc81'],
        [0.645, '#92c6c7'],
        [1, '#64a4b0'],
    ])
    c.fillRect(0, 0, 640, 480)
    glow(c, 162, 200, 238, '#ffcb78', 0.64)
    for (const [x, y, s] of [
        [85, 99, 0.9],
        [386, 82, 1.3],
        [520, 161, 0.65],
    ] as const) {
        c.save()
        c.translate(x, y)
        c.scale(s, s * 0.72)
        fill(
            c,
            '#fff5d981',
            'M-80 2Q-53 -2 -32 -3Q-27 -12 -15 -10C-6 -21 8 -14 12 -9Q34 -14 47 -4L106 1Q80 4 25 3L-2 6Z',
        )
        fill(
            c,
            '#fffce68c',
            'M-26 -7Q-26 -12 -15 -10C-6 -21 8 -14 12 -9Q30 -14 40 -6Q21 -10 14 -6Q0 -13 -14 -7Z',
        )
        c.restore()
    }
    glow(c, 167, 202, 90, '#fff5b3', 0.78)
    disc(c, '#fffbd9', 167, 202, 24)
    fill(c, '#fff2cdbd', 'M75 213L153 210L183 212L235 211L185 215L157 214Z')
    for (const [x, y, s] of [
        [263, 141, 1],
        [276, 132, 0.6],
        [290, 144, 0.75],
    ] as const) {
        c.save()
        c.translate(x, y)
        c.scale(s, s)
        line(c, '#647f85', 'M-6 -2Q-2 -2 0 1Q2 -2 6 -1', 1)
        c.restore()
    }
    fill(
        c,
        '#d7b49c',
        'M0 245L34 241L54 251L124 269L154 264L196 275L240 272L278 281L320 269L640 214V310H0Z',
    )
    vesuvius(c, map)
    for (let i = 0; i < 275; i++) {
        const x = rng() * 640,
            y = 302 + rng() * 9
        rect(c, i % 3 ? '#ddb39b' : '#fbe1b9', x, y - rng() * 5, 2 + rng() * 9, 312 - y + 5)
    }
    c.fillStyle = vGradient(c, 310, 480, [
        [0, '#afd5c2'],
        [0.28, '#98cdb8'],
        [1, '#74bda4'],
    ])
    c.fillRect(0, 310, 640, 170)
    for (let i = 0; i < 470; i++) {
        const y = rng(),
            x = rng() * 640
        rect(
            c,
            i % 3 ? '#e1eee344' : '#377c9130',
            x,
            311 + y * 166,
            1 + rng() * (8 + 22 * y),
            0.4 + y * 0.85,
        )
    }
    for (let i = 0; i < 160; i++) {
        const y = rng() * 140
        rect(
            c,
            '#ffebbaaa',
            214 + (rng() - 0.5) * (45 + y * 0.87),
            310 + y,
            2 + rng() * 18,
            0.4 + rng() * 1.1,
        )
    }
    for (const [x, y, s] of [
        [413, 348, 1],
        [343, 391, 0.7],
    ] as const) {
        c.save()
        c.translate(x, y)
        c.scale(s, s)
        if (s === 1) {
            fill(c, '#fffaec', 'M-1 -26L-2 -3H-15ZM1 -21L9 -4H1Z')
            line(c, '#c28760', 'M-12 -6H-3', 1.2)
        } else {
            rect(c, '#fff1d2', -8, -7, 14, 6)
            rect(c, '#6e939d', -5, -6, 9, 3)
            line(c, '#fff4d4', 'M-2 -7V-13', 1.5)
        }
        fill(c, '#567d8b', 'M-17 -2H14L10 1H-12Z')
        c.restore()
        const { canvas, ctx } = createArt(30, 8, density)
        line(ctx, '#fff0cbb0', 'M4 1H24M9 4H18M6 7H12', 1)
        const px = (x * w) / 640,
            py = ((y + 5) * h) / 480
        if (live && (live.scenery || clearWater(map, px, py)))
            (live.breeze ??= []).push({
                kind: 'ripple',
                x: px,
                y: py,
                pin: 4,
                canvas,
                density,
                depth: 0.35,
            })
        else c.drawImage(canvas, x - 15, y + 1, 30, 8)
    }
    waterfront(c, rng)
    c.restore()
}

// On a single layer a moving reflection must never slide over the masonry.
function clearWater(map: MapGrid, x: number, y: number) {
    for (let i = Math.floor((x - 18) / map.tileW); i <= Math.floor((x + 18) / map.tileW); i++)
        for (let j = Math.floor((y - 4) / map.tileH); j <= Math.floor((y + 4) / map.tileH); j++)
            if (map.solid(i, j)) return false
    return true
}

function waterfront(c: Ctx, rng: Rng) {
    fill(c, '#99acaa', 'M0 233Q93 268 148 291T318 325Q238 339 0 354Z')
    fill(c, '#f3c794', 'M0 284L305 325C267 333 229 327 228 345Q226 355 176 361L111 383L62 480H0Z')
    for (let row = 0; row < 8; row++) {
        const end = [297, 241, 222, 184, 147, 119, 82, 69][row]!
        const y0 = 328 + row * 18
        for (let x = 0; x < end;) {
            const s = 0.45 + row * 0.18
            const y = y0 - (end - x) * 0.1
            const width = Math.min(end - x, (9 + rng() * 16) * s)
            house(c, x, y, width, (11 + rng() * 22) * s, s, rng)
            x += width
        }
        if (row < 6) {
            fill(c, '#c9977c', `M0 ${y0 - 5}L${end} ${y0}l-9 5H0Z`)
            line(c, '#ffe4b2', `M0 ${y0 - 5}L${end} ${y0}`, 1.3)
            for (let i = 0; i < 12; i++) {
                const a = end - rng() * 26
                rect(c, '#fbd8a152', a, y0 + 6 + rng() * 9, rng() * 8, 1)
            }
        }
        if (row === 4) dome(c, 132, 368)
    }
    fill(c, '#668e97', 'M30 480Q57 414 138 390L198 377L190 391L159 403Q100 417 98 480Z')
    fill(c, '#edc498', 'M0 410Q65 388 122 389L197 376L166 394Q125 402 92 430L84 480H0Z')
    line(c, '#fff2ca', 'M91 431Q113 404 166 394L197 376', 2)
    for (let i = 0; i < 22; i++) {
        const x = rng() * 98 + 89,
            y = 426 - (x - 89) * 0.88 + (x - 89) ** 2 * 0.003
        disc(c, '#789689', x, y, 3 + rng() * 5)
    }
    fill(c, '#607e7c', 'M48 480L64 429L42 410L66 424L70 395L72 424L111 402L79 425L70 443L62 480Z')
    for (let i = 0; i < 11; i++) {
        const x = i * 12,
            y = 396 + Math.abs(x - 66) * 0.16 + 4 * Math.sin(i * 1.6)
        for (let j = 0; j < 35; j++) {
            const u = rng() * 28 - 14,
                v = rng() * 11 - 5
            disc(
                c,
                v < -2 ? '#86a56b' : v < 1 ? '#669369' : '#4e8162',
                x + u,
                y + v + u * u * 0.025,
                1 + rng() * 4,
            )
        }
    }
}
function house(c: Ctx, x: number, y: number, w: number, h: number, s: number, rng: Rng) {
    const top = y - h
    const color = ['#f5d6b3', '#fff0d4', '#e7a18d', '#f9e3ce', '#e6bca7'][Math.floor(rng() * 5)]!
    rect(c, color, x, top, w, h + 6)
    rect(c, '#586e8559', x + w * 0.64, top, w * 0.36, h + 6)
    rect(c, '#b86d5e', x - s, top, w + s * 2, s * 1.6)
    rect(c, '#fff1c8', x, top - s, w, s)
    if (rng() < 0.36) rect(c, color, x + w * 0.7, top - 5 * s, 2 * s, 5 * s)
    for (let j = top + 4 * s; j < y - 2 * s; j += 6 * s)
        for (let i = x + 2 * s; i < x + w - 2 * s; i += 4 * s) {
            rect(c, rng() < 0.11 ? '#ffedbc' : '#37655391', i, j, 1.7 * s, 3 * s)
            if (s > 1 && rng() < 0.34) {
                rect(c, '#965e5755', i - s, j + 2 * s, 3.8 * s, 1.7 * s)
                rect(c, '#ffe0ab', i - s, j + 2 * s, 3.8 * s, 0.55 * s)
            }
        }
}
function dome(c: Ctx, x: number, y: number) {
    c.save()
    c.translate(x, y)
    rect(c, '#efd2a6', -11, 0, 22, 17)
    fill(c, '#789d99', 'M-12 0Q-12 -13 0 -18Q12 -13 12 0Z')
    line(c, '#ffe2a6', 'M-8 0Q-8 -14 0 -18Q4 -13 4 0M0 -18V-24M-2 -22H2', 1.2)
    rect(c, '#fff1c7', -13, 0, 26, 2)
    for (let i = -9; i < 10; i += 5) rect(c, '#af8072', i, 5, 2.6, 6)
    c.restore()
}

function vesuvius(c: Ctx, map: MapGrid) {
    // Leave room for the mouth of the crater between platforms.
    let center = 380,
        best = Infinity
    for (let x = 306; x < 478; x += 4) {
        let cost = Math.abs(x - 382) * 0.04
        for (let dx = -32; dx <= 32; dx += 8)
            for (let y = 121; y < 176; y += 6)
                if (
                    map.solid(
                        Math.floor(((x + dx) * map.cols) / 640),
                        Math.floor((y * map.rows) / 480),
                    )
                )
                    cost += y > 135 && y < 155 ? 5 : 1
        if (cost < best) {
            best = cost
            center = x
        }
    }
    c.save()
    c.translate(center, 144)
    glow(c, 0, 0, 99, '#ff994a', 0.6)
    fill(
        c,
        '#f9ba82a6',
        'M-16 0C-8 -14 -40 -18 -27 -36C-21 -48 1 -42 8 -53C20 -73 39 -71 48 -68Q61 -83 83 -74C96 -89 126 -89 146 -73L180 -68C137 -61 118 -73 91 -60Q72 -55 54 -57C30 -44 38 -34 9 -29Q-4 -23 12 0Z',
    )
    fill(
        c,
        '#fff1c8b3',
        'M-26 -21Q-38 -41 -7 -43C11 -44 7 -77 48 -68Q61 -83 83 -74Q113 -102 146 -73L202 -68Q165 -65 126 -70Q105 -77 85 -66Q60 -74 48 -59Q25 -62 20 -48Q10 -38 -3 -38Q-23 -37 -26 -21Z',
    )
    fill(c, '#ffebaeab', 'M-9 0C-2 -18 -32 -23 -9 -31Q-18 -23 4 -14L10 0Z')
    fill(c, '#c7aa97', 'M25 168Q59 88 93 71L106 73L114 69Q143 84 164 101Q220 136 360 152V168Z')
    const cone = 'M-340 168Q-144 137 -68 65Q-36 37 -18 0Q-5 -3 18 0C54 78 151 133 350 168Z'
    c.fillStyle = vGradient(c, 0, 166, [
        [0, '#a4817e'],
        [0.46, '#bfa197'],
        [1, '#e1b599'],
    ])
    c.fill(new Path2D(cone))
    c.save()
    c.clip(new Path2D(cone))
    fill(
        c,
        '#df895b',
        'M-245 151L-110 48L-13 -2L-5 0Q-21 24 -41 39L-36 39L-71 74L-65 71L-102 99L-62 78L-129 122Z',
    )
    fill(c, '#ffc075', 'M-202 138Q-36 59 -20 -10L-12 0L-29 28L-41 37L-44 46L-79 74L-61 62L-96 92Z')
    fill(
        c,
        '#7359613c',
        'M9 0L33 47L26 42L56 80L121 115L70 79L79 81L42 46L31 26ZM-2 0L-12 53L-10 45L-43 97L-15 69L-21 84L-3 59Z',
    )
    for (let i = -9; i <= 9; i++) {
        const a = i / 10,
            end = 55 + Math.sin(i * 37) * 26
        const flank = (y: number) => a * (18 + y * (0.44 + y * 0.005))
        fill(
            c,
            i % 2 ? '#ffc08052' : '#683d442a',
            `M${18 * a} 0 Q${flank(18)} 24 ${flank(end)} ${end} Q${flank(20) + 3} 25 ${18 * a + 2} 0Z`,
        )
    }
    c.fillStyle = vGradient(c, 0, 66, [
        [0, '#ffdf84'],
        [0.4, '#ff954c'],
        [1, '#ef764a'],
    ])
    c.fill(
        new Path2D(
            'M-20 0H19L30 24L19 13L23 24L36 42L23 29L15 14L10 11L13 30L7 16L4 13L5 34L14 56L7 48L1 32L-1 15L-7 25L-5 12L-11 17L-23 42L-35 54L-23 36L-16 16L-30 30Z',
        ),
    )
    line(c, '#ffe9a4', 'M-24 36L-11 9L-4 6M2 5L3 25L7 40M13 5L19 19', 1.25)
    c.restore()
    fill(c, '#fff0aa', 'M-18 0Q-3 -4 18 0L13 3L-2 2L-14 4Z')
    glow(c, 0, 0, 36, '#ffb543', 0.48)
    c.fillStyle = vGradient(c, 75, 166, [
        [0, '#ffdfb025'],
        [1, '#e5c4a8'],
    ])
    c.fillRect(-520, 75, 940, 93)
    fill(c, '#fff2cf66', 'M-214 85L-105 80L-28 83L-59 86ZM41 104L193 98L255 102L118 105Z')
    c.restore()
}
