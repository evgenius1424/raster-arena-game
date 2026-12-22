import type { Rng } from '../../core/random'
import { disc, fill, radial, rect, rgba, shade, vGradient } from '../canvas'

type Ctx = CanvasRenderingContext2D
type Ridge = (x: number) => number

const LINE = '#f0d9a0'
const FARTHEST = '#5d8488'
const FAR = '#527679'
const MIDDLE = '#486a6d'
const NEAR = '#456469'
const WINDOW = '#ffdc94'
const LARGEST = 620

export function paintSky(ctx: Ctx, w: number, h: number, rng: Rng) {
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#223f58'],
        [0.38, '#3d6878'],
        [0.7, '#a3a98c'],
        [0.86, '#b5ab8a'],
        [1, '#8fa08f'],
    ])
    ctx.fillRect(0, 0, w, h)
    const size = Math.min(h, LARGEST)
    paintStars(ctx, w, h, rng)
    paintMoon(ctx, w * 0.47, h * 0.14, size * 0.018)
    const across = Math.max(2, Math.round(w / 420))
    for (let i = 0; i < across; i++) {
        const x = ((i + 0.25 + rng() * 0.5) * w) / across
        paintCloud(ctx, x, h * (0.16 + rng() * 0.3), size * (0.02 + rng() * 0.01), rng() < 0.5)
    }
    paintRidge(ctx, w, h, wave(rng, h * 0.68, size * 0.05, size * 0.8), FARTHEST)
    const far = wave(rng, h * 0.75, size * 0.04, size * 0.65)
    paintTrees(ctx, w, far, size * 0.018, FAR, rng)
    paintRidge(ctx, w, h, far, FAR)
}

export function paintLand(ctx: Ctx, w: number, h: number, rng: Rng) {
    const size = Math.min(h, LARGEST)
    const middle = wave(rng, h * 0.82, size * 0.03, size * 0.75)
    paintTown(ctx, w * 0.53, middle(w * 0.53) + size * 0.006, size * 0.1)
    paintTrees(ctx, w, middle, size * 0.026, MIDDLE, rng, w * 0.53, size * 0.11)
    paintRidge(ctx, w, h, middle, MIDDLE)
    const near = wave(rng, h * 0.9, size * 0.025, size * 0.9)
    paintHut(ctx, w * 0.68, near(w * 0.68) + 1, size * 0.062)
    paintTrees(ctx, w, near, size * 0.036, NEAR, rng, w * 0.68, size * 0.05)
    paintRidge(ctx, w, h, near, NEAR)
}

function wave(rng: Rng, y: number, height: number, length: number): Ridge {
    const [a, b] = [rng() * 7, rng() * 7]
    return (x) =>
        y +
        height *
            (Math.sin((x / length) * Math.PI * 2 + a) * 0.65 +
                Math.sin((x / length) * Math.PI * 4.6 + b) * 0.35)
}

function paintRidge(ctx: Ctx, w: number, h: number, ridge: Ridge, color: string) {
    let edge = ''
    for (let x = 0; x <= w + 8; x += 8) edge += `${x ? 'L' : 'M'}${x} ${ridge(x)}`
    ctx.fillStyle = vGradient(ctx, ridge(w / 2), h, [
        [0, color],
        [1, shade(color, 0.14)],
    ])
    ctx.fill(new Path2D(`${edge} V${h} H0Z`))
    ctx.strokeStyle = rgba(LINE, 0.22)
    ctx.lineWidth = 0.7
    ctx.stroke(new Path2D(edge))
}

function paintTrees(
    ctx: Ctx,
    w: number,
    ridge: Ridge,
    size: number,
    color: string,
    rng: Rng,
    clearing = 0,
    room = 0,
) {
    for (let x = rng() * size; x < w; x += size * (rng() < 0.16 ? 7 : 0.55 + rng() * 0.8)) {
        if (Math.abs(x - clearing) < room) continue
        const height = size * (0.7 + rng() * 0.6)
        const y = ridge(x) + 1
        if (rng() < 0.7) paintFir(ctx, x, y, height, color)
        else paintBirch(ctx, x, y, height, color)
    }
}

function paintFir(ctx: Ctx, x: number, y: number, height: number, color: string) {
    const half = height * 0.24
    fill(
        ctx,
        color,
        `M${x} ${y - height} L${x + half * 0.6} ${y - height * 0.55} H${x + half * 0.3} L${x + half} ${y} H${x - half} L${x - half * 0.3} ${y - height * 0.55} H${x - half * 0.6}Z`,
    )
}

function paintBirch(ctx: Ctx, x: number, y: number, height: number, color: string) {
    rect(ctx, rgba(LINE, 0.4), x - 0.4, y - height * 0.6, 0.8, height * 0.6)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, y - height * 0.7, height * 0.2, height * 0.32, 0, 0, Math.PI * 2)
    ctx.fill()
}

function paintStars(ctx: Ctx, w: number, h: number, rng: Rng) {
    for (let i = 0; i < (w * h) / 9000; i++) {
        const height = rng()
        disc(ctx, rgba(LINE, 0.6 * (1 - height)), rng() * w, height * h * 0.42, 0.4 + rng() * 0.5)
    }
}

function paintMoon(ctx: Ctx, x: number, y: number, r: number) {
    ctx.fillStyle = radial(ctx, x, y, r * 7, [
        [0, '#ffe9b448'],
        [0.35, '#ffe0a01c'],
        [1, '#ffe0a000'],
    ])
    ctx.fillRect(x - r * 7, y - r * 7, r * 14, r * 14)
    disc(ctx, '#f3dfae', x, y, r)
    ctx.strokeStyle = rgba(LINE, 0.55)
    ctx.lineWidth = 0.7
    for (let i = 0; i < 24; i++) {
        const angle = (i * Math.PI) / 12
        const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
        const reach = r * (i % 2 ? 1.5 : 1.75)
        ctx.stroke(
            new Path2D(
                `M${x + dx * r * 1.28} ${y + dy * r * 1.28} L${x + dx * reach} ${y + dy * reach}`,
            ),
        )
    }
}

function paintCloud(ctx: Ctx, x: number, y: number, size: number, flip: boolean) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(flip ? -size : size, size)
    ctx.strokeStyle = rgba(LINE, 0.34)
    ctx.lineWidth = 0.8 / size
    ctx.lineCap = 'round'
    ctx.stroke(
        new Path2D(
            'M-5 .5 Q-2.6 -.3 -1 .1 C.6 .4 1.5 -.4 1.1 -1.1 C.7 -1.8 -.4 -1.5 -.3 -.8 C-.2 -.4 .4 -.4 .5 -.8 M1.2 -.5 C1.9 -1.1 2.9 -.7 2.7 0 Q4 -.2 5.4 .4 M-3.2 1 Q0 .5 3.6 1',
        ),
    )
    ctx.restore()
}

function paintTown(ctx: Ctx, x: number, foot: number, height: number) {
    const wall = '#4f6365'
    const roof = '#6b5f5c'
    ctx.save()
    ctx.translate(x, foot)
    ctx.scale(height / 100, height / 100)
    rect(ctx, wall, -84, -14, 168, 20)
    for (const [at, width, top, onion] of [
        [-66, 18, 28, false],
        [-34, 20, 44, true],
        [0, 26, 60, true],
        [36, 20, 48, false],
        [68, 18, 30, true],
    ] as const) {
        const half = width / 2
        rect(ctx, wall, at - half, -top, width, top)
        const crown = onion
            ? `M${at - half * 0.5} ${-top} C${at - half * 1.5} ${-top - half} ${at - half * 0.6} ${-top - half * 1.9} ${at} ${-top - half * 2.9} C${at + half * 0.6} ${-top - half * 1.9} ${at + half * 1.5} ${-top - half} ${at + half * 0.5} ${-top}Z`
            : `M${at - half * 1.15} ${-top} L${at} ${-top - half * 3.2} L${at + half * 1.15} ${-top}Z`
        fill(ctx, roof, crown)
        ctx.strokeStyle = rgba(LINE, 0.45)
        ctx.lineWidth = 1.3
        ctx.stroke(new Path2D(`${crown} M${at - half} ${-top} H${at + half}`))
        rect(ctx, WINDOW, at - 1.6, -top + 9, 3.2, 6)
    }
    ctx.restore()
}

function paintHut(ctx: Ctx, x: number, foot: number, height: number) {
    const wood = '#34494d'
    ctx.save()
    ctx.translate(x, foot)
    ctx.scale(height / 100, height / 100)
    ctx.strokeStyle = wood
    ctx.lineWidth = 5
    ctx.stroke(new Path2D('M-12 -40 L-17 -22 L-11 0 M-19 0 H-3 M12 -40 L17 -22 L11 0 M3 0 H19'))
    rect(ctx, wood, -26, -70, 52, 32)
    fill(ctx, wood, 'M-38 -66 L0 -104 L38 -66Z')
    ctx.strokeStyle = rgba(LINE, 0.5)
    ctx.lineWidth = 2
    ctx.stroke(new Path2D('M-38 -66 L0 -104 L38 -66'))
    rect(ctx, WINDOW, -6, -62, 12, 13)
    ctx.restore()
}
