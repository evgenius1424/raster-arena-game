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
        [0, '#65b1c7'],
        [0.26, '#c7ddd5'],
        [0.52, '#ffdea5'],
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
    // Somma's worn saddle and the younger cone share a skirt of sea haze.
    const ridge =
        'M92 310L235 285L309 262L364 241L390 223L415 204L427 205L440 201L458 218L468 221L503 192L510 191L523 194L533 193L555 215L583 233L640 252V312Z'
    c.fillStyle = vGradient(c, 193, 308, [
        [0, '#7896a3'],
        [0.58, '#96aab1'],
        [1, '#e1c4aa'],
    ])
    c.fill(new Path2D(ridge))
    fill(
        c,
        '#ffd09299',
        'M248 282L364 241L415 204L427 205L440 201L408 217L384 240L401 222L358 250L371 239L326 263Z M405 250L468 221L503 192L510 191L493 216L476 223L445 245L459 229Z',
    )
    fill(
        c,
        '#56778840',
        'M520 194L547 237L590 263L556 248L545 241L569 266L521 231L536 238L515 208L503 225L511 196Z M440 202L455 219L438 216L409 242Z',
    )
    fill(c, '#fff0ce6e', 'M310 237Q365 231 413 235L564 229L609 232L490 237L444 236Z')
    for (let i = 0; i < 275; i++) {
        const x = rng() * 640,
            y = 302 + rng() * 9
        rect(c, i % 3 ? '#ddb39b' : '#fbe1b9', x, y - rng() * 5, 2 + rng() * 9, 312 - y + 5)
    }
    c.fillStyle = vGradient(c, 310, 480, [
        [0, '#a5cbca'],
        [0.28, '#88bdc2'],
        [1, '#69acb6'],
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
            fill(c, '#fff1cd', 'M-1 -26L-2 -3H-15ZM1 -21L9 -4H1Z')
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
                v < -2 ? '#8a9e77' : v < 1 ? '#6c8c75' : '#507974',
                x + u,
                y + v + u * u * 0.025,
                1 + rng() * 4,
            )
        }
    }
}
function house(c: Ctx, x: number, y: number, w: number, h: number, s: number, rng: Rng) {
    const top = y - h
    const color = ['#efbb90', '#edc995', '#e2a38a', '#f7d4a9', '#d69e88'][Math.floor(rng() * 5)]!
    rect(c, color, x, top, w, h + 6)
    rect(c, '#586e8559', x + w * 0.64, top, w * 0.36, h + 6)
    rect(c, '#ab756c', x - s, top, w + s * 2, s * 1.6)
    rect(c, '#fff1c8', x, top - s, w, s)
    if (rng() < 0.36) rect(c, color, x + w * 0.7, top - 5 * s, 2 * s, 5 * s)
    for (let j = top + 4 * s; j < y - 2 * s; j += 6 * s)
        for (let i = x + 2 * s; i < x + w - 2 * s; i += 4 * s) {
            rect(c, rng() < 0.11 ? '#ffedbc' : '#65697b73', i, j, 1.7 * s, 3 * s)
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
