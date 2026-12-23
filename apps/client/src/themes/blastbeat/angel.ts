import { createRandom } from '../../core/random'
import { fill, hGradient, radial, rgba, vGradient } from '../canvas'
import { line, type Ctx } from './draw'
import { rose, vine } from './flora'

const DARK = '#2f2a42'
const STONE = '#645f7c'
const LIT = '#9d97b2'
const BLOOD = '#9c1f33'

export function weepingAngel(ctx: Ctx, x: number, base: number, size: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(size, size)
    ctx.fillStyle = radial(ctx, 0, -130, 130, [
        [0, '#c9506a48'],
        [0.5, '#8a4a8a24'],
        [1, '#8a4a8a00'],
    ])
    ctx.fillRect(-130, -260, 260, 260)
    for (const side of [-1, 1]) wing(ctx, side)
    robe(ctx)
    head(ctx)
    arms(ctx)
    const rng = createRandom(77)
    vine(
        ctx,
        [
            [-24, -4],
            [-10, -18],
            [16, -30],
            [20, -44],
            [-6, -56],
            [-19, -70],
            [-4, -84],
            [15, -95],
            [17, -110],
        ],
        rng,
        0.55,
        6,
    )
    for (const [rx, ry, r] of [
        [-54, -178, 6],
        [-62, -170, 5],
        [58, -176, 6.4],
        [-14, -160, 5],
    ] as const)
        rose(ctx, rx, ry, r, '#94203a')
    ctx.restore()
}

function wing(ctx: Ctx, side: number) {
    ctx.save()
    ctx.scale(side, 1)
    const arm = (t: number): [number, number] => {
        const k = 1 - t
        return [
            k * k * 9 + 2 * k * t * 34 + t * t * 80,
            k * k * -146 + 2 * k * t * -222 + t * t * -168,
        ]
    }
    for (const [count, long, grow, width, tone] of [
        [13, 62, 66, 6.6, '#4a4560'],
        [12, 40, 40, 6.2, '#59546f'],
        [11, 22, 20, 5.6, '#6b6582'],
    ] as const)
        for (let i = 0; i < count; i++) {
            const t = 0.06 + (i / (count - 1)) * 0.94
            const [fx, fy] = arm(t)
            feather(ctx, fx, fy, -0.05 - t * 0.34, long + grow * Math.sin(t * 1.9), width, tone)
        }
    let crest = 'M9 -146'
    for (let t = 0.1; t <= 1.01; t += 0.1) crest += `L${arm(t).join(' ')}`
    line(ctx, DARK, crest, 10)
    line(ctx, '#777190', crest, 8)
    ctx.translate(-1, -2.4)
    line(ctx, LIT, crest, 1.6)
    ctx.restore()
}

function feather(
    ctx: Ctx,
    x: number,
    y: number,
    lean: number,
    long: number,
    wide: number,
    tone: string,
) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(lean)
    const path = `M${-wide * 0.6} 0Q${-wide} ${long * 0.6} 0 ${long}Q${wide} ${long * 0.6} ${wide * 0.6} 0Z`
    ctx.fillStyle = vGradient(ctx, 0, long, [
        [0, DARK],
        [0.45, tone],
        [1, '#837d99'],
    ])
    ctx.fill(new Path2D(path))
    line(ctx, DARK, path, 0.9)
    line(ctx, rgba(LIT, 0.4), `M0 ${long * 0.25}V${long * 0.94}`, 0.5)
    ctx.restore()
}

function robe(ctx: Ctx) {
    const path =
        'M-8 -153Q-23 -150 -22 -132Q-20 -112 -17 -100Q-24 -50 -34 0H36Q26 -50 17 -100Q21 -114 22 -132Q23 -150 8 -153Z'
    ctx.fillStyle = hGradient(ctx, -34, 36, [
        [0, '#8c86a2'],
        [0.35, STONE],
        [0.7, '#4a4560'],
        [1, '#6e4a60'],
    ])
    ctx.fill(new Path2D(path))
    line(ctx, DARK, path, 1.4)
    line(
        ctx,
        DARK,
        'M-13 -100Q0 -94 14 -101M-10 -98Q-14 -50 -20 0M-4 -96Q-4 -44 -8 0M3 -96Q8 -50 6 0M10 -99Q16 -50 20 0M-16 -60Q-20 -30 -28 0',
        1.3,
    )
    line(
        ctx,
        rgba(LIT, 0.7),
        'M-12 -97Q-17 -50 -23 0M-6 -95Q-6 -44 -11 0M1.400 -95Q6 -50 3.600 0M-20 -140Q-20 -120 -15.500 -103M8 -97Q13 -50 17 0',
        0.8,
    )
}

function head(ctx: Ctx) {
    ctx.save()
    ctx.translate(1, -169)
    ctx.rotate(0.12)
    fill(
        ctx,
        '#4d4864',
        'M-14.500 20Q-19 -4 -12 -14Q0 -24 12 -14Q19 -4 14.500 20Q8 24 0 23Q-8 24 -14.500 20Z',
    )
    ctx.fillStyle = hGradient(ctx, -14, 14, [
        [0, '#8680a0'],
        [1, '#54506a'],
    ])
    ctx.fill(
        new Path2D(
            'M-13 19Q-17.500 -4 -11 -13Q0 -22 11 -13Q17.500 -4 13 19Q9 14 8.600 4L-8.600 4Q-9 14 -13 19Z',
        ),
    )
    line(
        ctx,
        DARK,
        'M0 -17Q-9 -14 -10.500 0T-12 17M0 -17Q9 -14 10.500 0T12 17M-4 -17Q-13 -10 -13.500 6M4 -17Q13 -10 13.500 6',
        0.9,
    )
    ctx.fillStyle = hGradient(ctx, -8, 8, [
        [0, '#b3adc4'],
        [0.6, '#8c86a2'],
        [1, '#68627c'],
    ])
    ctx.fill(new Path2D('M-7.800 -5Q-8 -13 0 -14.500Q8 -13 7.800 -5Q7.600 5 0 10Q-7 4 -7.800 -5Z'))
    line(
        ctx,
        DARK,
        'M-5.800 -3.600Q-3.600 -1.800 -1.600 -3.200M1.600 -3.200Q3.600 -1.800 5.800 -3.600M-6 -6.400Q-4 -7.800 -1.800 -6.800M1.800 -6.800Q4 -7.800 6 -6.400',
        0.9,
    )
    line(ctx, DARK, 'M-.4 -5L-.8 .6H.9M-2 4.400Q0 3.600 2 4.400', 0.7)
    line(ctx, BLOOD, 'M-3.800 -2.400Q-4.600 1 -4 6.400M3.800 -2.400Q4.400 0 4 3.600', 1.2)
    ctx.restore()
}

function arms(ctx: Ctx) {
    for (const side of [-1, 1]) {
        ctx.save()
        ctx.scale(side, 1)
        const sleeve =
            'M19 -146Q28 -128 22 -106Q20 -94 15 -88Q10 -98 4 -112L3 -124Q11 -128 15 -136Z'
        ctx.fillStyle = vGradient(ctx, -146, -88, [
            [0, '#8c86a2'],
            [0.6, STONE],
            [1, '#443f58'],
        ])
        ctx.fill(new Path2D(sleeve))
        line(ctx, DARK, sleeve, 1.2)
        line(ctx, DARK, 'M20 -128Q16 -112 14.500 -94M15 -124Q12 -112 11 -101', 0.9)
        ctx.restore()
    }
    fill(ctx, DARK, 'M-5.600 -112L-2.400 -141Q0 -145 2.400 -141L5.600 -112Q0 -108 -5.600 -112Z')
    fill(ctx, '#a39db6', 'M-4.400 -113L-1.700 -140Q0 -143 0 -139V-111Q-3 -111 -4.400 -113Z')
    fill(ctx, '#77718c', 'M4.400 -113L1.700 -140Q0 -143 0 -139V-111Q3 -111 4.400 -113Z')
}
