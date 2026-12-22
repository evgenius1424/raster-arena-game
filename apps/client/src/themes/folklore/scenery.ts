import type { Rng } from '../../core/random'
import { disc, fill, hGradient, radial, rect, rgba, shade, vGradient } from '../canvas'

type Ctx = CanvasRenderingContext2D
type Ridge = (x: number) => number

const LINE = '#f0d9a0'
const FARTHEST = '#5d8488'
const FAR = '#527679'
const MIDDLE = '#486a6d'
const NEAR = '#456469'
const WINDOW = '#ffdc94'
const LARGEST = 620
const WALL = '#7d8884'
const DOMES = {
    gold: { color: '#c39a4e', pattern: 'ribs' },
    blue: { color: '#41679a', pattern: 'stars' },
    green: { color: '#4b8468', pattern: 'swirl' },
    red: { color: '#a5584a', pattern: 'swirl' },
} as const

type Dome = (typeof DOMES)[keyof typeof DOMES]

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
    paintTown(ctx, w * 0.53, middle(w * 0.53) + size * 0.006, size * 0.115)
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
    ctx.save()
    ctx.translate(x, foot)
    ctx.scale(height / 100, height / 100)
    rect(ctx, WALL, -88, -15, 176, 21)
    for (let i = -88; i < 88; i += 8) rect(ctx, WALL, i, -19, 4.6, 5)
    rect(ctx, rgba(LINE, 0.4), -88, -13, 176, 1)
    for (const [at, width, top, dome] of [
        [-70, 17, 27, DOMES.green],
        [-22, 15, 50, DOMES.blue],
        [22, 15, 50, DOMES.red],
        [70, 17, 27, DOMES.blue],
        [-45, 20, 38, DOMES.red],
        [45, 20, 38, DOMES.green],
        [0, 27, 62, DOMES.gold],
    ] as const)
        paintTower(ctx, at, width, top, dome)
    ctx.restore()
}

function paintTower(ctx: Ctx, x: number, width: number, height: number, dome: Dome) {
    const half = width / 2
    ctx.fillStyle = hGradient(ctx, x - half, x + half, [
        [0, shade(WALL, 0.22)],
        [1, shade(WALL, -0.12)],
    ])
    ctx.fillRect(x - half, -height, width, height)
    for (const y of [-height + 12, -height + 27]) {
        if (y > -16) continue
        fill(
            ctx,
            WINDOW,
            `M${x - 1.8} ${y + 6} V${y + 1} Q${x} ${y - 2.4} ${x + 1.8} ${y + 1} V${y + 6}Z`,
        )
    }
    const gable = width / 3
    for (let i = 0; i < 3; i++) {
        const left = x - half + i * gable
        const arch = `M${left} ${-height + 3} Q${left} ${-height - 2.4} ${left + gable / 2} ${-height - 5} Q${left + gable} ${-height - 2.4} ${left + gable} ${-height + 3}Z`
        fill(ctx, shade(WALL, 0.3), arch)
        ctx.strokeStyle = rgba(LINE, 0.55)
        ctx.lineWidth = 0.7
        ctx.stroke(new Path2D(arch))
    }
    const drum = half * 0.52
    const neck = -height - 3 - half * 0.7
    rect(ctx, shade(WALL, 0.16), x - drum, neck, drum * 2, half * 0.7 + 1)
    rect(ctx, rgba(LINE, 0.7), x - drum - 0.8, neck, drum * 2 + 1.6, 1.2)
    paintDome(ctx, x, neck, half * 0.92, dome)
}

function paintDome(ctx: Ctx, x: number, foot: number, r: number, { color, pattern }: Dome) {
    const tip = foot - r * 2.9
    const outline = new Path2D(
        `M${x - r * 0.56} ${foot} C${x - r * 1.2} ${foot - r * 0.4} ${x - r * 1.25} ${foot - r * 1.15} ${x - r * 0.62} ${foot - r * 1.65} C${x - r * 0.25} ${foot - r * 1.95} ${x - r * 0.08} ${foot - r * 2.3} ${x} ${tip} C${x + r * 0.08} ${foot - r * 2.3} ${x + r * 0.25} ${foot - r * 1.95} ${x + r * 0.62} ${foot - r * 1.65} C${x + r * 1.25} ${foot - r * 1.15} ${x + r * 1.2} ${foot - r * 0.4} ${x + r * 0.56} ${foot}Z`,
    )
    ctx.save()
    ctx.clip(outline)
    ctx.fillStyle = hGradient(ctx, x - r, x + r, [
        [0, shade(color, -0.16)],
        [0.35, shade(color, 0.24)],
        [1, shade(color, -0.3)],
    ])
    ctx.fillRect(x - r * 1.3, tip, r * 2.6, r * 3)
    ctx.strokeStyle = rgba(LINE, 0.62)
    ctx.lineWidth = 0.8
    if (pattern === 'ribs')
        for (const k of [-0.8, -0.35, 0.1, 0.55])
            ctx.stroke(
                new Path2D(
                    `M${x + k * r * 0.6} ${foot} Q${x + k * r * 1.9} ${foot - r} ${x} ${tip}`,
                ),
            )
    if (pattern === 'swirl')
        for (let i = -3; i < 4; i++)
            ctx.stroke(
                new Path2D(
                    `M${x - r * 1.2} ${foot + i * r * 0.55} Q${x} ${foot + i * r * 0.55 - r * 0.2} ${x + r * 1.2} ${foot + i * r * 0.55 - r * 1.3}`,
                ),
            )
    if (pattern === 'stars')
        for (const [dx, dy] of [
            [-0.5, 0.5],
            [0.2, 0.45],
            [-0.15, 0.95],
            [0.6, 0.95],
            [-0.65, 1.15],
            [0.1, 1.5],
        ] as const)
            disc(ctx, '#f6dc98', x + dx * r, foot - dy * r, 0.95)
    ctx.restore()
    ctx.strokeStyle = rgba(LINE, 0.5)
    ctx.lineWidth = 0.8
    ctx.stroke(outline)
    rect(ctx, LINE, x - 0.4, tip - r * 0.55, 0.8, r * 0.6)
    disc(ctx, LINE, x, tip - r * 0.6, 1.3)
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
