import { createArt, disc, fill, rect, radial, vGradient, hGradient } from '../canvas'
import type { BreezeArt, LiveMap, MapGrid } from '../types'
import { stroke, type Ctx } from './ornament'

type Random = () => number

export function landscape(c: Ctx, map: MapGrid, r: Random, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const town = opening(map, 0.69, Math.floor(map.rows * 0.54), Math.floor(map.rows * 0.69))
    c.fillStyle = vGradient(c, 0, h, [
        [0, '#0e1222'],
        [0.28, '#22223a'],
        [0.53, '#573446'],
        [0.66, '#884548'],
        [1, '#291d31'],
    ])
    c.fillRect(0, 0, w, h)
    c.fillStyle = radial(c, town, h * 0.57, h * 0.48, [
        [0, '#fdac6550'],
        [1, '#b0382500'],
    ])
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 420; i++) {
        const x = w * r(),
            y = r() * h * 0.54
        disc(c, '#f8ce8566', x, y, 0.15 + r() * 0.45)
        if (i % 26 === 0) stroke(c, `M${x - 1.6} ${y}h3.2m-1.6 -2v4`, '#ffdb9566', 0.4)
    }
    for (let i = 0; i < 9; i++) {
        c.save()
        c.translate(r() * w, h * (0.05 + 0.49 * r()))
        c.scale(0.65 + r(), 0.5 + r() * 0.6)
        stroke(
            c,
            'M-63 2Q-44 4 -33 -3C-24 -10 -21 -1 -26 0C-30 1 -29 -4 -26 -3M-34 -2C-29 -17 -16 -12 -15 -6C-11 -31 17 -24 12 -11C10 -4 -2 -5 1 -12Q4 -17 7 -12Q7 -10 5 -10M13 -12 Q19 -14 22 -6Q32 -8 34 -3 Q47 2 72 -1 M-48 5Q-16 0 0 3T52 4',
            '#ffcb792d',
        )
        c.restore()
    }
    for (let i = 0; i < 4; i++) {
        const color = ['#70404a', '#473040', '#282639', '#111c29'][i]!
        const ridge = (x: number) =>
            h *
            (0.56 +
                i * 0.087 +
                0.04 * Math.sin(x * 0.014 + i * 2) +
                0.018 * Math.cos(0.029 * x + i))
        if (i === 2) {
            const base = ridge(town) + 9
            city(c, town, base)
            if (live) {
                const { canvas, ctx } = createArt(36, 40, density)
                ctx.translate(18, 40)
                ctx.scale(1.18, 1.18)
                fill(ctx, '#ffb53866', 'M-8 0C-24 -16 -3 -20 0 -33C3 -20 24 -16 8 0Z')
                for (const rib of [-2, -1, 0])
                    stroke(ctx, `M0 -32 C${rib} -19 ${rib * 8} -12 ${rib * 3} 0`, '#ffdc82', 1.25)
                live.dome = {
                    canvas,
                    density,
                    pivot: { x: 18, y: 40 },
                    x: town + 7,
                    y: base - 44,
                    depth: live.scenery ? 0.48 : 1,
                }
            }
        }
        for (let x = 0; x < w; x++) {
            const y = ridge(x)
            rect(c, color, x, y, 1.1, h - y)
            if (r() < 0.27) fir(c, x, y + 2, 3 + r() * (6 + i * i * 4), color, r)
        }
    }
    for (let i = 0; i < 2; i++) {
        c.save()
        c.translate(i ? w : 0, h)
        c.scale(i ? -1 : 1, 1)
        for (let x = 7; x < 224; x += 9 + r() * 12)
            fir(c, x, 0, (250 - x) * (0.38 + r() * 0.42), '#0c141e', r)
        c.restore()
    }
}

// Keep the plume in a gap even when the distant hills move with the camera.
export function paintBird(c: Ctx, map: MapGrid, density: number, breeze?: BreezeArt[]) {
    firebird(c, opening(map, 0.46, 1, 5), 50, density, breeze)
}

function fir(c: Ctx, x: number, y: number, h: number, color: string, r: Random) {
    c.save()
    c.translate(x, y)
    c.scale(h, h)
    c.fillStyle = color
    c.beginPath()
    c.moveTo(0, -1)
    for (const s of [-1, 1]) {
        c.moveTo(0, -1)
        for (let j = 1; j <= 10; j++) {
            const a = j * 0.1 - 1,
                b = s * (0.038 + j * 0.014) * (0.55 + 0.55 * r())
            c.lineTo(b, a)
            c.lineTo(b * 0.32, a - 0.033)
        }
        c.lineTo(0, 0.1)
    }
    c.fill()
    c.restore()
}

function city(c: Ctx, x: number, y: number) {
    c.save()
    c.translate(x, y)
    for (const [a, b, k] of [
        [-60, -14, 0.57],
        [43, -12, 0.74],
        [-25, -28, 0.86],
        [7, -44, 1.18],
        [26, -20, 0.72],
        [-9, -11, 0.66],
    ] as const) {
        c.save()
        c.translate(a, b)
        c.scale(k, k)
        c.fillStyle = hGradient(c, -10, 10, [
            [0, '#90534a'],
            [0.37, '#70404a'],
            [1, '#3a2739'],
        ])
        c.fillRect(-10, 0, 20, 68)
        for (const v of [-7, -2, 3]) {
            rect(c, '#362433', v, 5, 2.4, 8)
            rect(c, '#f49b5b', v + 0.5, 6, 1, 6)
        }
        for (const v of [0, 2, 16, 19]) rect(c, '#b7734f', -11, v, 22, 0.95)
        const d = 'M-8 0C-24 -16 -3 -20 0 -33C3 -20 24 -16 8 0Z'
        c.fillStyle = hGradient(c, -14, 14, [
            [0, '#583041'],
            [0.28, '#d78b50'],
            [0.55, '#ac5841'],
            [1, '#482337'],
        ])
        c.fill(new Path2D(d))
        stroke(c, d, '#e5a056', 0.8)
        for (let i = -2; i <= 2; i++)
            stroke(c, `M0 -32 C${i} -19 ${i * 8} -12 ${i * 3} 0`, '#e8ad64', 0.55)
        stroke(c, 'M0 -32V-44M-3 -41H3M-2 -37L2 -35', '#f4bd6f', 0.8)
        c.restore()
    }
    c.restore()
}

function opening(map: MapGrid, preferred: number, first: number, last: number) {
    const target = preferred * map.cols
    let best = target,
        cost = Infinity
    for (let i = 3; i < map.cols - 2; i++) {
        let score = Math.abs(target - i)
        for (let col = i - 2; col <= i + 1; col++)
            for (let row = first; row <= last; row++)
                if (map.solid(col, row) || map.reserved?.(col, row)) score += col === i ? 6 : 2
        if (score < cost) {
            best = i
            cost = score
        }
    }
    return (best + 0.5) * map.tileW
}

function firebird(c: Ctx, x: number, y: number, density: number, breeze?: BreezeArt[]) {
    c.save()
    c.translate(x, y)
    c.fillStyle = radial(c, -9, 0, 52, [
        [0, '#ef5c2040'],
        [1, '#e6451800'],
    ])
    c.fillRect(-62, -52, 106, 104)
    c.restore()
    // Paint each vane in its own local frame. Gold follows the same bend as the engraving.
    function layer(kind: 'plume' | 'wing' | 'breast', offset: number, delay: number) {
        const width = kind === 'plume' ? 92 : 84
        const height = kind === 'plume' ? 76 : 52
        const pin = kind === 'plume' ? 18 : 32
        const base = createArt(width, height, density)
        const warm = createArt(width, height, density)
        for (const art of [base, warm]) art.ctx.translate(width / 2 - offset, pin)
        base.ctx.globalAlpha = 0.56
        if (breeze)
            breeze.push({
                kind,
                x: x + offset,
                y,
                pin,
                density,
                delay,
                canvas: base.canvas,
                gold: warm.canvas,
            })
        return {
            ink: base.ctx,
            gold: warm.ctx,
            finish() {
                if (!breeze)
                    c.drawImage(base.canvas, x + offset - width / 2, y - pin, width, height)
            },
        }
    }
    const rim = '#e6984e'
    for (let i = 0; i < 5; i++) {
        const { ink: c, gold, finish } = layer('plume', -40, 1350 + (4 - i) * 430)
        for (const brush of [c, gold]) {
            brush.rotate(0.19 * i - 0.32)
            brush.scale(1.05 - 0.12 * Math.abs(i - 2), 1)
        }
        const d = 'M1 1 C-39 -2 -36 38 -78 19 C-39 49 -24 9 1 4'
        fill(c, i % 2 ? '#7b3230' : '#a4492b', d)
        stroke(c, d, rim, 0.6)
        stroke(c, 'M-3 3C-37 5 -34 39 -71 23', '#f7a43a', 0.6)
        fill(c, '#eeaa4d', 'M-44 25Q-57 32 -64 26Q-57 23 -44 25')
        fill(c, '#803228', 'M-48 26Q-58 29 -61 26Q-55 25 -48 26')
        stroke(c, 'M-18 6C-30 6 -29 17 -38 16C-45 14 -37 8 -36 13', rim)
        fill(gold, '#ffa828', d)
        stroke(gold, 'M-3 3C-37 5 -34 39 -71 23', '#ffe08b', 1.1)
        for (let j = 0; j < 6; j++) {
            const a = -40 - j * 4.4,
                b = 24.5 + j * 0.85 - j * j * 0.17
            const barb = `M${a} ${b}q-2 2 -5 ${2.6 - j * 0.5}`
            stroke(c, barb, '#e3964c', 0.48)
            stroke(gold, barb, '#ffe59a', 1)
        }
        finish()
    }
    for (const s of [-1, 1]) {
        const { ink: c, gold, finish } = layer('wing', 0, s < 0 ? 540 : 820)
        gold.scale(s, 1)
        gold.rotate(s === 1 ? 0.36 : -0.06)
        c.scale(s, 1)
        c.rotate(s === 1 ? 0.36 : -0.06)
        for (let i = 0; i < 8; i++) {
            const a = 29 - i * 1.6,
                b = -26 + i * 4
            const d = `M0 0 Q11 ${b + 6} ${a} ${b} Q${a - 4} ${b + 8} 1 5Z`
            fill(gold, i % 2 ? '#ffb332' : '#ffce58', d)
            stroke(gold, `M4 1Q11 ${b + 8} ${a - 4} ${b + 3}`, '#ffeb9c', 1)
            fill(c, i % 2 ? '#b45328' : '#983727', d)
            stroke(c, d, rim, 0.75)
            stroke(c, `M4 1Q11 ${b + 8} ${a - 4} ${b + 3}`, '#e7802e', 0.7)
        }
        for (let i = 0; i < 4; i++)
            stroke(c, `M2 3q${4 + i * 3} -12 ${7 + i * 2} -8q1 3 -3 2`, '#f3bf5e', 0.85)
        finish()
    }
    const { ink, gold, finish } = layer('breast', 0, 0)
    const neck = 'M-10 7Q5 9 5 -5C5 -11 9 -10 12 -11Q9 -12 8 -14Q1 -18 0 -7Q-2 0 -10 7'
    fill(gold, '#ffda63', 'M-10 7Q5 9 5 -5L1 -6Q-2 0 -10 7')
    fill(ink, '#da6127', neck)
    stroke(ink, neck, '#ffd472', 1)
    stroke(ink, 'M2 -13Q3 -18 -3 -20 M4 -14Q6 -21 3 -22 M5 -14Q10 -17 9 -20', '#edab50', 0.7)
    disc(ink, '#331824', 5.5, -12, 1)
    stroke(ink, 'M-7 6Q3 3 2 -6', '#ffce63', 1)
    finish()
}
