import type { Rng } from '../../core/random'
import { disc, fill, glow, hGradient, radial, rect, shade, vGradient } from '../canvas'
import type { Design } from '../props'
import { basil, circle, line, pepperoni, type Ctx } from './draw'
import { C } from './palette'

export const FURNITURE = [woodOven, scooter, boxTower, tomatoCrate, oilJar]

export const HANGING: Design[] = [
    salamis(),
    copperPan(),
    caciocavallo(),
    garlicBraid(),
    cloth(),
    chilies(),
]

export function pendant(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    line(ctx, '#1d0d10', 'M0 -9V-4', 0.9)
    disc(ctx, '#fff0c4', 0, 2, 2.6)
    ctx.fillStyle = hGradient(ctx, -8, 8, [
        [0, '#e2614a'],
        [0.4, '#b5382a'],
        [1, '#641a18'],
    ])
    const shadePath = 'M-2 -4.6H2Q2.6 -2.4 7.4 1.6H-7.4Q-2.6 -2.4 -2 -4.6Z'
    ctx.fill(new Path2D(shadePath))
    line(ctx, '#1d0d10', shadePath, 0.7)
    line(ctx, '#ffd9a0', 'M-7 1.8H7', 0.9)
    line(ctx, '#f3a08a', 'M-1.4 -3.6Q-2.2 -1.6 -5 .6', 0.7)
    ctx.restore()
}

function woodOven(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    glow(ctx, 0, -14, 46, '#ff9a48', 0.34)
    rect(ctx, '#3a1d19', 9, -54, 9, 26)
    rect(ctx, '#7a4636', 8, -56, 11, 3)
    const dome = 'M-26 -8Q-27 -38 0 -39Q27 -38 26 -8Z'
    ctx.fillStyle = radial(ctx, -9, -31, 44, [
        [0, '#d98a62'],
        [0.4, '#b0533a'],
        [1, '#5a2420'],
    ])
    ctx.fill(new Path2D(dome))
    ctx.save()
    ctx.clip(new Path2D(dome))
    for (let row = 0; row < 11; row++)
        for (let col = 0; col < 22; col++) {
            const tone = ['#e0a17a', '#c0694a', '#8f3d2e', '#efc59a', '#a54a35'][
                (col * 3 + row * 2) % 5
            ]!
            ctx.globalAlpha = 0.5
            rect(ctx, tone, -27 + col * 2.6 + (row % 2) * 1.3, -39 + row * 2.8, 2, 2.2)
        }
    ctx.globalAlpha = 1
    line(ctx, '#ffe0b880', 'M-22 -20Q-18 -36 -2 -37.6', 1.2)
    ctx.restore()
    line(ctx, C.ink, dome, 1)
    rect(ctx, '#8f7563', -30, -8.6, 60, 8.6)
    rect(ctx, '#d6bfa3', -30, -8.6, 60, 1.6)
    line(ctx, '#4b3a33', 'M-30 -4H30M-18 -7V-4M4 -7V-4M20 -7V-4M-24 -4V0M-6 -4V0M13 -4V0', 0.6)
    for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i / 8) * Math.PI
        ctx.save()
        ctx.translate(Math.cos(a) * 14, -9 + Math.sin(a) * 18)
        ctx.rotate(Math.atan2(Math.sin(a) * 14, Math.cos(a) * 18))
        rect(ctx, i % 2 ? '#d9a878' : '#c08a5f', -2.6, -2.5, 5.2, 5)
        line(ctx, '#4b2a24', 'M-2.6 -2.5H2.6V2.5H-2.6Z', 0.5)
        ctx.restore()
    }
    const mouth = 'M-11.4 -8.6V-10Q-11 -24.6 0 -25Q11 -24.6 11.4 -10V-8.6Z'
    ctx.fillStyle = radial(ctx, 0, -10, 17, [
        [0, '#ffcf6e'],
        [0.35, '#e8702c'],
        [1, '#2a0d10'],
    ])
    ctx.fill(new Path2D(mouth))
    fill(
        ctx,
        '#f0843a',
        'M-9 -8.8Q-9 -15 -6 -13Q-5 -20 -2 -14Q0 -21 2.4 -14.6Q5 -18 6 -12.6Q9 -14 9 -8.8Z',
    )
    fill(
        ctx,
        '#ffe39a',
        'M-6 -8.8Q-5.6 -13 -3.6 -11Q-1.8 -15.6 0 -11.4Q2 -14.6 3 -11Q5.4 -12 5.6 -8.8Z',
    )
    line(ctx, '#3a1c14', 'M-8 -9.6L-1 -11M7 -9.8L1.6 -11.2', 1.8)
    ctx.restore()
}

function scooter(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x - 1, y)
    for (const wheel of [-15, 17]) {
        disc(ctx, '#1b1418', wheel, -5.4, 5.4)
        disc(ctx, '#b9b0a4', wheel, -5.4, 2.9)
        disc(ctx, '#5d5450', wheel, -5.4, 1.2)
    }
    const body =
        'M-23 -13Q-24 -19 -15 -19.4L-3 -18Q0 -10 5 -8.6L10 -10L14 -26L17 -26.4L20.6 -11Q22 -8 23 -7L21 -9.8Q17 -12 13 -8L11 -4.4H-5Q-8 -4.4 -9 -7Q-12 -12.6 -18 -11.4Q-21.6 -10.6 -22 -7Q-23.4 -10 -23 -13Z'
    ctx.fillStyle = vGradient(ctx, -26, -4, [
        [0, '#7fb59a'],
        [0.5, '#4f8a72'],
        [1, '#2a5246'],
    ])
    ctx.fill(new Path2D(body))
    line(ctx, C.ink, body, 0.9)
    line(ctx, '#c9ecd4', 'M-21 -15.6Q-19.6 -18 -14 -18.2L-5 -17.2M14.4 -24L11.6 -11', 0.8)
    line(ctx, '#ddd0b4', 'M-4 -6H10', 1)
    fill(ctx, '#5b3424', 'M-17 -19.4Q-16 -22.4 -11 -22L-2 -20.6Q-1 -19 -3 -18Z')
    line(ctx, C.ink, 'M15.4 -26V-29.6L11.6 -30.6', 1.8)
    line(ctx, '#d9d2c4', 'M15.4 -26V-29.4L12 -30.4', 0.8)
    disc(ctx, '#d9d2c4', 17.6, -27, 2.3)
    disc(ctx, '#ffe7ac', 18.4, -27, 1.5)
    rect(ctx, C.ink, -28.5, -37.4, 17, 15.6)
    ctx.fillStyle = vGradient(ctx, -37, -22, [
        [0, '#d4503a'],
        [1, '#8a2820'],
    ])
    ctx.fillRect(-27.7, -36.6, 15.4, 14)
    rect(ctx, '#f4a48c', -27.7, -36.6, 15.4, 0.9)
    fill(ctx, '#fbe3ae', 'M-24.6 -32.8Q-20 -34.8 -15.4 -32.8L-20 -24.4Z')
    for (const [dx, dy] of [
        [-21.6, -31.2],
        [-18.2, -31],
        [-20, -28.4],
    ] as const)
        disc(ctx, '#b5382a', dx, dy, 0.9)
    ctx.restore()
}

function boxTower(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    for (let i = 0; i < 7; i++) {
        const top = -4.6 * (i + 1)
        const slide = [0, 1.4, -0.8, 0.6, -1.8, 0.4, -0.6][i]!
        ctx.fillStyle = vGradient(ctx, top, top + 4.6, [
            [0, '#f0d6a8'],
            [0.3, '#d9b27c'],
            [1, '#a97a4a'],
        ])
        ctx.fillRect(-14 + slide, top, 28, 4.6)
        rect(ctx, '#b8402c', -14 + slide, top + 1.7, 28, 1.1)
        line(ctx, '#5b3420', `M${-14 + slide} ${top}h28v4.6h-28Z`, 0.6)
    }
    ctx.translate(0, -32.4)
    fill(ctx, '#e5c08a', 'M-14 0H14L18 -21L-9 -24Z')
    fill(ctx, '#f6e2ba', 'M-12 -1H12.4L16 -19.4L-7.6 -22Z')
    line(ctx, '#5b3420', 'M-14 0H14L18 -21L-9 -24Z', 0.7)
    fill(ctx, '#b8402c', 'M-3 -16.6Q3 -19 9.4 -15.6L2 -4Z')
    fill(ctx, '#f6e2ba', circle(1, -13.6, 1.2) + circle(5, -13.2, 1.2) + circle(2.6, -9.6, 1.1))
    ctx.restore()
}

function tomatoCrate(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    for (const [tx, ty, r] of [
        [-12, -16, 4.6],
        [-4, -18.4, 5],
        [5, -17.6, 5],
        [12.4, -16, 4.4],
        [0.6, -22.4, 4.6],
    ] as const) {
        ctx.fillStyle = radial(ctx, tx - 1.4, ty - 1.6, r * 1.5, [
            [0, '#f58a62'],
            [0.4, '#cf3f28'],
            [1, '#7c1d14'],
        ])
        ctx.fill(new Path2D(circle(tx, ty, r)))
        line(ctx, C.ink, circle(tx, ty, r), 0.6)
        line(
            ctx,
            '#5b8a3c',
            `M${tx} ${ty - r + 0.6}l-2 -.6M${tx} ${ty - r + 0.6}l2 -.4M${tx} ${ty - r + 0.6}v1.6M${tx} ${ty - r + 0.4}l.6 -1.6`,
            0.9,
        )
    }
    basil(ctx, -8, -20, 4, 0.6)
    basil(ctx, 9.6, -20.4, 3.6, -0.7)
    rect(ctx, '#3b2116', -18, -15, 36, 15)
    for (const top of [-15, -9.8, -4.6]) {
        ctx.fillStyle = vGradient(ctx, top, top + 4.2, [
            [0, '#d9a468'],
            [1, '#9a6237'],
        ])
        ctx.fillRect(-18, top, 36, 4.2)
        line(ctx, '#6d4024', `M-14 ${top + 2}q8 -1.4 14 0t13 -.4`, 0.5)
    }
    for (const at of [-16.4, 16.4]) {
        rect(ctx, '#7a4a2a', at - 1.7, -15.6, 3.4, 15.6)
        for (const dy of [-13, -7.8, -2.6]) disc(ctx, '#e9d3a8', at, dy, 0.55)
    }
    fill(ctx, '#a8372a', 'M-6 -8.8H6L0 -1.8Z')
    ctx.restore()
}

function oilJar(ctx: Ctx, x: number, y: number) {
    ctx.save()
    ctx.translate(x, y)
    const jar =
        'M-4 -34H4L3.4 -29Q13.6 -24 12.6 -12Q11.6 -3 8 0H-8Q-11.6 -3 -12.6 -12Q-13.6 -24 -3.4 -29Z'
    ctx.fillStyle = hGradient(ctx, -13, 13, [
        [0, '#e9d3b0'],
        [0.4, '#cfa87e'],
        [1, '#6f4635'],
    ])
    ctx.fill(new Path2D(jar))
    ctx.save()
    ctx.clip(new Path2D(jar))
    rect(ctx, '#33618f', -14, -21, 28, 1.4)
    rect(ctx, '#33618f', -14, -7.4, 28, 1.4)
    for (let i = -2; i <= 2; i++) {
        basil(ctx, i * 5.6 - 1.4, -13.4, 2.6, -0.7, '#5c7f3e')
        disc(ctx, '#3a4527', i * 5.6 + 1.8, -12.6, 1.5)
        disc(ctx, '#93a563', i * 5.6 + 1.4, -13.1, 0.5)
    }
    ctx.restore()
    line(ctx, C.ink, jar, 0.8)
    line(ctx, C.ink, 'M-4 -31Q-11 -31 -9.6 -23.6M4 -31Q11 -31 9.6 -23.6', 2.4)
    line(ctx, '#cfa87e', 'M-4 -31Q-10.6 -31 -9.4 -24M4 -31Q10.6 -31 9.4 -24', 1.2)
    rect(ctx, '#8a5a38', -3.4, -37, 6.8, 3.6)
    ctx.restore()
}

function rope(ctx: Ctx, path: string) {
    line(ctx, '#3b2116', path, 1.5)
    line(ctx, '#d6b98a', path, 0.7)
}

function salamis(): Design {
    return {
        width: 34,
        length: 44,
        weight: 1.2,
        paint(ctx) {
            for (const [x, drop, tall, tone] of [
                [8, 8, 24, '#9c3a2c'],
                [18, 5, 32, '#b0452f'],
                [27.4, 9, 22, '#8f3328'],
            ] as const) {
                rope(ctx, `M${x} 0V${drop}`)
                ctx.fillStyle = hGradient(ctx, x - 4.4, x + 4.4, [
                    [0, shade(tone, 0.22)],
                    [0.4, tone],
                    [1, shade(tone, -0.42)],
                ])
                const link = `M${x} ${drop - 1}Q${x + 4.6} ${drop} ${x + 4.4} ${drop + 6}V${drop + tall - 6}Q${x + 4.4} ${drop + tall} ${x} ${drop + tall}Q${x - 4.4} ${drop + tall} ${x - 4.4} ${drop + tall - 6}V${drop + 6}Q${x - 4.6} ${drop} ${x} ${drop - 1}Z`
                ctx.fill(new Path2D(link))
                line(ctx, C.ink, link, 0.7)
                for (let y = drop + 4; y < drop + tall - 2; y += 5)
                    line(ctx, '#e3c9a0', `M${x - 4.4} ${y}Q${x} ${y + 2} ${x + 4.4} ${y}`, 0.6)
                line(ctx, '#e3c9a0', `M${x} ${drop}V${drop + tall - 1}`, 0.5)
                rope(ctx, `M${x} ${drop + tall}v3`)
            }
        },
    }
}

function caciocavallo(): Design {
    return {
        width: 32,
        length: 36,
        weight: 1.3,
        paint(ctx) {
            for (const [x, drop, size] of [
                [9, 9, 1],
                [22.4, 6, 1.16],
            ] as const) {
                rope(ctx, `M16 0L${x} ${drop}`)
                ctx.save()
                ctx.translate(x, drop)
                ctx.scale(size, size)
                const cheese =
                    'M0 -1.4Q3.4 -1.4 2.8 2.4Q2.4 4.6 1.6 5.6Q7 8 6.8 14.6Q6.4 21.6 0 21.8Q-6.4 21.6 -6.8 14.6Q-7 8 -1.6 5.6Q-2.4 4.6 -2.8 2.4Q-3.4 -1.4 0 -1.4Z'
                ctx.fillStyle = radial(ctx, -2.4, 10, 14, [
                    [0, '#fff0c2'],
                    [0.5, '#eebf6c'],
                    [1, '#a5682c'],
                ])
                ctx.fill(new Path2D(cheese))
                line(ctx, C.ink, cheese, 0.7)
                line(ctx, '#7c4a24', 'M-1.9 5.4H1.9', 1.4)
                line(ctx, '#fffbe6', 'M-4.6 12Q-4.4 9.4 -2.6 8.2', 0.9)
                ctx.restore()
            }
        },
    }
}

function garlicBraid(): Design {
    return {
        width: 20,
        length: 40,
        weight: 0.8,
        paint(ctx) {
            rope(ctx, 'M10 0V36')
            for (let i = 0; i < 7; i++) {
                const side = i % 2 ? 1 : -1
                const [x, y] = [10 + side * 3.4, 6 + i * 4.6]
                ctx.save()
                ctx.translate(x, y)
                ctx.rotate(side * -0.6)
                const bulb =
                    'M0 -5Q.8 -3 3 -1.4Q5 1 3 3.6Q1.6 4.6 0 4.2Q-1.6 4.6 -3 3.6Q-5 1 -3 -1.4Q-.8 -3 0 -5Z'
                ctx.fillStyle = radial(ctx, -1, 0, 5.6, [
                    [0, '#fffaf0'],
                    [0.6, '#e9d9c9'],
                    [1, '#a98a94'],
                ])
                ctx.fill(new Path2D(bulb))
                line(ctx, C.ink, bulb, 0.55)
                line(ctx, '#a57f93', 'M0 -3Q-1.8 0 -.8 3.8M0 -3Q1.8 0 .8 3.8', 0.5)
                ctx.restore()
            }
            line(ctx, '#7f8f4a', 'M10 36l-2 4M10 36v4M10 36l2 3.6', 0.7)
        },
    }
}

function chilies(): Design {
    return {
        width: 22,
        length: 32,
        weight: 0.7,
        paint(ctx) {
            rope(ctx, 'M11 0V10')
            for (let i = 0; i < 9; i++) {
                const side = i % 2 ? 1 : -1
                const y = 6 + i * 1.7
                ctx.save()
                ctx.translate(11 + side * 1.4, y)
                ctx.scale(side, 1)
                const pod = 'M0 0Q4 -.4 5.4 4Q6 8.4 3.6 12.4Q4 7.6 2.4 4.8Q1.2 2.6 0 0Z'
                fill(ctx, i % 3 ? '#c4301f' : '#9c2118', pod)
                line(ctx, C.ink, pod, 0.5)
                line(ctx, '#f28a66', 'M2.6 1.4Q4.4 3 4.6 6.4', 0.5)
                line(ctx, '#5b8a3c', 'M-1 -.4L1 .6', 1.1)
                ctx.restore()
            }
        },
    }
}

function copperPan(): Design {
    return {
        width: 26,
        length: 42,
        weight: 1.2,
        paint(ctx) {
            rope(ctx, 'M13 0V5')
            line(ctx, C.ink, circle(13, 7, 2), 2)
            line(ctx, '#d6a548', circle(13, 7, 2), 0.9)
            fill(ctx, C.ink, 'M11.4 8.6H14.6L15 21H11Z')
            rect(ctx, '#6f5a50', 12.2, 9.4, 1, 11)
            ctx.fillStyle = radial(ctx, 9, 25, 17, [
                [0, '#ffd3a8'],
                [0.35, '#d07f4c'],
                [1, '#6a2f1c'],
            ])
            ctx.fill(new Path2D(circle(13, 30, 11)))
            line(ctx, C.ink, circle(13, 30, 11), 0.8)
            line(ctx, '#8a4527', circle(13, 30, 8.4), 0.9)
            line(ctx, '#ffe3c4', 'M6.6 27Q8.4 22.6 12.6 21.8', 0.9)
        },
    }
}

function cloth(): Design {
    return {
        width: 28,
        length: 34,
        weight: 0.8,
        hem: 14,
        paint(ctx) {
            const shape = 'M1 1H27V29Q23.6 32.6 20.4 29.6Q17 26.8 14 30Q10.6 33 7.4 29.8Q4 27 1 30Z'
            ctx.save()
            ctx.clip(new Path2D(shape))
            rect(ctx, '#f1e2c8', 0, 0, 28, 34)
            for (let i = 0; i < 28; i += 6) {
                ctx.globalAlpha = 0.62
                rect(ctx, '#b8372a', i, 0, 3, 34)
                rect(ctx, '#b8372a', 0, i + 2, 28, 3)
                rect(ctx, '#b8372a', 0, i + 32, 28, 3)
            }
            ctx.globalAlpha = 1
            ctx.fillStyle = hGradient(ctx, 0, 28, [
                [0, '#3a0f1000'],
                [0.24, '#3a0f1050'],
                [0.4, '#3a0f1000'],
                [0.7, '#3a0f1058'],
                [1, '#3a0f1010'],
            ])
            ctx.fillRect(0, 0, 28, 34)
            ctx.restore()
            line(ctx, C.ink, shape, 0.7)
            line(ctx, '#3b2116', 'M0 1H28', 1.8)
            line(ctx, '#d29a5f', 'M0 .7H28', 0.7)
        },
    }
}

export function thrownPizza(ctx: Ctx, r: number, rng: Rng) {
    disc(ctx, C.crustDark, 0, 0, r)
    disc(ctx, C.crust, 0, 0, r * 0.96)
    disc(ctx, C.sauce, 0, 0, r * 0.8)
    disc(ctx, '#f7d27d', 0, 0, r * 0.76)
    for (let i = 0; i < 6; i++) {
        const a = i * 1.05
        pepperoni(ctx, Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.17, rng() * 6)
    }
}
