import { disc, fill, rect, vGradient } from '../canvas'

export type Ctx = CanvasRenderingContext2D

export function stroke(c: Ctx, d: string, color: string, width = 0.55) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(new Path2D(d))
}

export function binding(c: Ctx, w: number, h: number) {
    for (const side of [0, 1]) {
        c.save()
        if (side) {
            c.translate(w, h)
            c.rotate(Math.PI)
        }
        band(c, w, 16, '#412329')
        c.translate(0, h)
        c.rotate(-Math.PI / 2)
        rowan(c, h)
        c.restore()
    }
    for (const x of [0, w])
        for (const y of [0, h]) {
            c.save()
            c.translate(x, y)
            c.scale(x ? -1 : 1, y ? -1 : 1)
            const d = 'M0 0H44Q30 3 28 14Q16 17 13 40Q10 19 0 15Z'
            fill(c, '#301d22', d)
            stroke(c, d, '#bf9057', 1)
            for (const s of [-1, 1]) {
                c.save()
                c.translate(13, 17)
                c.scale(s, 1)
                stroke(c, 'M0 17C0 3 15 1 11 -9C8 -16 0 -12 3 -7Q6 -4 7 -8', '#e3b571', 0.9)
                fill(c, '#b67a46', 'M1 7Q0 -2 9 -3Q5 -1 1 7')
                c.restore()
            }
            jewel(c, 13, 13, 1.3)
            c.restore()
        }
}

export function band(c: Ctx, w: number, h: number, color: string) {
    c.fillStyle = vGradient(c, 0, h, [
        [0, '#1c151b'],
        [0.2, color],
        [0.78, color],
        [1, '#130f14'],
    ])
    c.fillRect(0, 0, w, h)
    for (const y of [1, h - 2]) {
        rect(c, '#b68954', 0, y, w, 0.7)
        rect(c, '#63402c', 0, y + 1, w, 0.5)
    }
    const n = Math.max(1, Math.round(w / (h * 2.7)))
    for (let i = 0; i < n; i++) {
        c.save()
        c.translate(((i + 0.5) * w) / n, h / 2)
        c.scale(w / n / 48, h / 17)
        for (const s of [-1, 1]) {
            c.save()
            c.scale(s, 1)
            stroke(c, 'M0 0C11 -10 23 10 24 0 M4 -1C13 -9 20 -4 17 0 Q15 2 14 -1', '#d1a462', 0.66)
            fill(c, '#bd8847', 'M4 1Q11 -2 16 4 Q10 2 8 4 Q5 5 4 1')
            stroke(c, 'M5 1Q10 1 12 3M6 4Q13 7 19 2', '#f6cd83', 0.38)
            disc(c, '#c75331', 21, -2.5, 1.45)
            disc(c, '#ffcb83', 20.6, -3, 0.5)
            c.restore()
        }
        jewel(c, 0, 0, 0.82)
        c.restore()
    }
}

function jewel(c: Ctx, x: number, y: number, k: number) {
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    const d = 'M0 -6Q1 -3 5 0Q1 3 0 6Q-1 3 -5 0Q-1 -3 0 -6'
    fill(c, '#872f22', d)
    stroke(c, d, '#edc473', 0.76)
    disc(c, '#ef9439', 0, 0, 1.9)
    disc(c, '#fff0ac', -0.6, -0.7, 0.78)
    c.restore()
}

function rowan(c: Ctx, h: number) {
    c.fillStyle = vGradient(c, 0, 28, [
        [0, '#16151a'],
        [0.46, '#1f3330'],
        [1, '#171b20'],
    ])
    c.fillRect(0, 0, h, 28)
    for (const y of [1, 3, 25, 27]) rect(c, '#a67744', 0, y, h, 0.45)
    const count = Math.round(h / 63)
    for (let i = 0; i < count; i++) {
        c.save()
        c.translate((i * h) / count, 14)
        c.scale(h / count / 64, i % 2 ? 1 : -1)
        stroke(c, 'M0 0C18 23 43 -23 64 0 M3 -1C20 19 41 -18 60 -3', '#cd9654', 0.83)
        stroke(
            c,
            'M12 6C27 7 28 -9 16 -9C6 -9 8 2 14 0C19 -2 14 -7 13 -4 M36 -3Q41 9 52 8Q62 6 56 1Q53 -1 52 3',
            '#ce9e5e',
            0.64,
        )
        for (const [x, y, a] of [
            [4, 4, 0.28],
            [8, -6, -0.46],
            [21, 4, -0.78],
            [29, -3, -0.6],
            [42, -6, 0.4],
            [51, -6, 0.8],
            [48, 7, -2.5],
            [35, 0, 1.8],
        ] as const) {
            c.save()
            c.translate(x, y)
            c.rotate(a)
            fill(c, '#a26b33', 'M0 0Q6 -6 11 -2Q8 -2 6 0Q3 2 0 0')
            stroke(c, 'M0 0Q5 -3 10 -2', '#eac075', 0.47)
            c.restore()
        }
        for (const [x, y] of [
            [26, 6],
            [31, 6],
            [29, 2],
            [5, -4],
            [60, 5],
        ] as const) {
            disc(c, '#521a17', x, y, 2.4)
            disc(c, '#b13c23', x, y, 1.9)
            disc(c, '#f1ae56', x - 0.5, y - 0.6, 0.69)
        }
        c.restore()
    }
}
