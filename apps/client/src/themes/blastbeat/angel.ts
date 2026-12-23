import { disc, hGradient, radial, rgba, shade, vGradient } from '../canvas'
import { line, type Ctx } from './draw'
import { briar, rose } from './flora'

const INK = '#1a1520'
const STONE = '#665b76'
const LIT = '#9f8faf'
const GLOW = '#e08a80'

type Point = [number, number]

export function weepingAngel(ctx: Ctx, x: number, base: number, size: number) {
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(size, size)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.fillStyle = radial(ctx, 0, -92, 118, [
        [0, '#f0808066'],
        [0.45, '#b0507033'],
        [1, '#b0507000'],
    ])
    ctx.fillRect(-120, -212, 240, 240)
    for (const side of [-1, 1]) wing(ctx, side)
    plinth(ctx)
    dress(ctx)
    for (const side of [-1, 1]) arm(ctx, side)
    hands(ctx)
    head(ctx)
    wires(ctx)
    ctx.restore()
}

function wing(ctx: Ctx, side: number) {
    ctx.save()
    ctx.scale(side, 1)
    const under = 'M16 -136Q22 -168 32 -172Q48 -168 56 -132Q63 -92 47 -48L22 -84Q18 -110 16 -136Z'
    ctx.fillStyle = INK
    ctx.fill(new Path2D(under))
    const long: [Point, Point, number][] = [
        [[21, -112], [21, -76], 4.6],
        [[26, -114], [26, -69], 5],
        [[32, -116], [31, -61], 5.4],
        [[38, -118], [36, -52], 5.8],
        [[45, -120], [42, -43], 6.2],
        [[52, -124], [48, -34], 6.8],
    ]
    for (const [from, to, w] of long) feather(ctx, from, to, w, '#514860')
    const mid: [Point, Point, number][] = [
        [[21, -130], [20, -98], 4.6],
        [[27, -134], [26, -95], 5],
        [[34, -138], [33, -93], 5.4],
        [[41, -140], [41, -92], 5.6],
        [[48, -140], [49, -92], 5.8],
        [[53, -138], [56, -96], 5],
    ]
    for (const [from, to, w] of mid) feather(ctx, from, to, w, '#5c516b')
    for (const [y, xs] of [
        [-122, [21, 27, 33, 39, 45, 51]],
        [-133, [21, 27, 33, 39, 45, 50]],
        [-143, [22, 28, 34, 40, 45]],
        [-152, [25, 31, 37, 42]],
    ] as const)
        for (const x of xs) feather(ctx, [x, y - 9], [x + 0.8, y + 5], 4, '#685d78')
    const crest =
        'M15 -136Q20 -146 23 -160Q26 -174 34 -173Q48 -169 57 -132Q48 -152 38 -160Q31 -165 28 -156Q24 -142 17 -133Z'
    ctx.fillStyle = vGradient(ctx, -174, -132, [
        [0, '#8c7d9d'],
        [1, '#5d536c'],
    ])
    ctx.fill(new Path2D(crest))
    line(ctx, INK, crest, 1)
    line(ctx, rgba(GLOW, 0.85), 'M23 -161Q26 -174 34 -173Q48 -169 57 -132Q62 -100 53 -50', 1)
    line(ctx, rgba('#ffd8cc', 0.7), 'M25 -166Q28 -173 34 -172Q43 -169 50 -153', 0.7)
    ctx.restore()
}

function feather(ctx: Ctx, [ax, ay]: Point, [bx, by]: Point, w: number, tone: string) {
    const long = Math.hypot(bx - ax, by - ay)
    ctx.save()
    ctx.translate(ax, ay)
    ctx.rotate(Math.atan2(by - ay, bx - ax) - Math.PI / 2)
    const path = `M${-w * 0.5} 0Q${-w * 0.95} ${long * 0.55} ${-w * 0.3} ${long * 0.9}Q0 ${long * 1.04} ${w * 0.35} ${long * 0.88}Q${w * 0.8} ${long * 0.5} ${w * 0.5} 0Z`
    ctx.fillStyle = vGradient(ctx, 0, long, [
        [0, shade(tone, -0.55)],
        [0.5, tone],
        [1, shade(tone, 0.28)],
    ])
    ctx.fill(new Path2D(path))
    line(ctx, INK, path, 0.7)
    line(ctx, rgba(INK, 0.6), `M0 ${long * 0.2}Q${-w * 0.1} ${long * 0.6} 0 ${long * 0.92}`, 0.4)
    line(
        ctx,
        rgba(LIT, 0.45),
        `M${-w * 0.45} ${long * 0.45}Q${-w * 0.5} ${long * 0.75} ${-w * 0.2} ${long * 0.92}`,
        0.5,
    )
    ctx.restore()
}

function plinth(ctx: Ctx) {
    for (const [half, y, tall, tone] of [
        [33, -3, 7, '#5b506a'],
        [38, 3, 40, '#42394f'],
    ] as const) {
        ctx.fillStyle = hGradient(ctx, -half, half, [
            [0, shade(tone, 0.25)],
            [0.4, tone],
            [1, shade(tone, -0.4)],
        ])
        ctx.fillRect(-half, y, half * 2, tall)
        line(ctx, INK, `M${-half} ${y}H${half}V${y + tall}H${-half}Z`, 1)
        line(ctx, rgba(GLOW, 0.6), `M${-half + 1} ${y + 1}H${half - 1}`, 0.6)
    }
}

function dress(ctx: Ctx) {
    const body =
        'M-7 -139Q-20 -138 -24 -128Q-22 -112 -17 -104Q-16 -96 -20 -88Q-25 -66 -24 -44Q-24 -22 -27 0Q2 5 30 0Q27 -20 25 -40Q26 -64 20 -88Q16 -96 17 -104Q22 -112 23 -128Q19 -138 6 -139Z'
    ctx.save()
    ctx.fillStyle = hGradient(ctx, -26, 28, [
        [0, '#8b7c98'],
        [0.3, STONE],
        [0.66, '#766985'],
        [1, '#423850'],
    ])
    const shape = new Path2D(body)
    ctx.fill(shape)
    ctx.clip(shape)
    ctx.fillStyle = vGradient(ctx, -140, 4, [
        [0, '#1a152000'],
        [0.3, '#1a152050'],
        [0.4, '#1a152000'],
        [0.8, '#1a152010'],
        [1, '#a0304880'],
    ])
    ctx.fillRect(-32, -142, 66, 148)
    ctx.fillStyle = radial(ctx, 11, -46, 19, [
        [0, '#b2a0bfb0'],
        [0.6, '#9787a550'],
        [1, '#9787a500'],
    ])
    ctx.fillRect(-10, -68, 42, 44)
    for (const [path, w] of [
        ['M-13 -88Q-20 -50 -20 2', 2.2],
        ['M-7 -87Q-13 -48 -12 3', 1.8],
        ['M-1 -86Q-7 -50 -4 3', 2.4],
        ['M5 -86Q-2 -58 1 -34Q4 -16 4 3', 2.6],
        ['M12 -87Q19 -72 20 -58Q21 -36 14 -22Q12 -10 14 3', 2.4],
        ['M17 -82Q25 -52 22 -24L23 2', 1.8],
        ['M8 -30Q12 -24 18 -28', 1.4],
        ['M-14 -132Q-4 -120 8 -101', 2],
        ['M-19 -124Q-8 -110 4 -97', 1.8],
        ['M15 -130Q10 -112 -6 -96', 1.6],
        ['M-17 -98Q0 -90 18 -99', 1.8],
    ] as const)
        fold(ctx, path, w)
    ctx.restore()
    line(ctx, INK, body, 1.2)
    line(ctx, rgba(GLOW, 0.75), 'M-20 -86Q-24 -66 -23 -44Q-23 -22 -26 -1', 0.8)
    line(ctx, rgba(GLOW, 0.75), 'M20 -86Q25 -64 24 -40Q26 -20 29 -1', 0.8)
    line(ctx, INK, 'M-17 -97Q0 -89 17 -97M-18 -93Q0 -85 18 -93', 0.8)
}

function fold(ctx: Ctx, path: string, w: number) {
    line(ctx, rgba(INK, 0.16), path, w * 1.9)
    line(ctx, rgba(INK, 0.28), path, w)
    line(ctx, rgba(INK, 0.7), path, w * 0.3)
    ctx.save()
    ctx.translate(-w * 0.95, 0)
    line(ctx, rgba('#c4b0d0', 0.3), path, w * 0.4)
    ctx.restore()
}

function arm(ctx: Ctx, side: number) {
    ctx.save()
    ctx.scale(side, 1)
    const light = side < 0 ? '#92829f' : '#796c88'
    const sleeve = 'M11 -138Q22 -138 25 -124Q28 -112 27 -106Q21 -101 14 -106Q15 -122 11 -138Z'
    const fore =
        'M26 -108Q28 -98 22 -96Q16 -97 10 -104L1.600 -117L4.400 -122Q12 -114 18 -108Q22 -106 26 -108Z'
    for (const path of [fore, sleeve]) {
        ctx.fillStyle = vGradient(ctx, -138, -96, [
            [0, light],
            [1, shade(light, -0.35)],
        ])
        ctx.fill(new Path2D(path))
        line(ctx, INK, path, 1)
    }
    fold(ctx, 'M19 -135Q22 -122 19 -106', 1.5)
    fold(ctx, 'M15 -132Q19 -118 16 -107', 1.2)
    line(ctx, rgba(LIT, 0.7), 'M20 -99Q14 -101 5 -115', 0.7)
    line(ctx, rgba(GLOW, 0.8), 'M20 -136Q25 -132 26 -120L27.400 -106Q28 -99 23 -96.600', 0.8)
    ctx.restore()
}

function hands(ctx: Ctx) {
    for (const side of [-1, 1]) {
        const s = (x: number) => x * side
        const palm = `M0 -134Q${s(2)} -134.600 ${s(2.6)} -130L${s(4.6)} -122Q${s(4.6)} -117 ${s(1.6)} -115.600H0Z`
        ctx.fillStyle = side < 0 ? '#a897b5' : '#7a6d8a'
        ctx.fill(new Path2D(palm))
        line(ctx, INK, palm, 0.7)
        line(ctx, rgba(INK, 0.6), `M${s(1.4)} -132L${s(2)} -124M${s(3.6)} -124L${s(2.4)} -119`, 0.4)
    }
}

function head(ctx: Ctx) {
    ctx.save()
    ctx.translate(0, -152)
    const back =
        'M-1 -20Q-13 -20 -14.500 -8Q-13.600 -3 -16 2Q-14 7 -16.500 12Q-12 17 -8 14L8 14Q13 17 15.500 12Q13.600 7 15.500 2Q13 -3 14 -8Q12.500 -20 -1 -20Z'
    ctx.fillStyle = hGradient(ctx, -16, 16, [
        [0, '#847592'],
        [0.5, '#5e546e'],
        [1, '#4a4058'],
    ])
    ctx.fill(new Path2D(back))
    line(ctx, INK, back, 1)
    ctx.fillStyle = hGradient(ctx, -5, 6, [
        [0, '#7a6d88'],
        [1, '#51475f'],
    ])
    ctx.fill(new Path2D('M-4.600 6H4.600L6 15Q0 19 -6 15Z'))
    fold(ctx, 'M-4 9Q0 12 4 9', 1.4)
    ctx.fillStyle = hGradient(ctx, -8, 8, [
        [0, '#b2a0be'],
        [0.55, '#92829f'],
        [1, '#665a75'],
    ])
    const face = 'M-8.200 -6Q-8 -14 0 -15Q8 -14 8 -6Q8 2 4.200 7Q0 11 -4.200 7Q-8 2 -8.200 -6Z'
    ctx.fill(new Path2D(face))
    line(ctx, INK, face, 0.7)
    for (const x of [-3.7, 3.7]) {
        ctx.fillStyle = radial(ctx, x, -2.6, 3.4, [
            [0, '#2a2030d0'],
            [0.5, '#2a203070'],
            [1, '#2a203000'],
        ])
        ctx.fillRect(x - 3.4, -6, 6.8, 6.8)
    }
    line(
        ctx,
        INK,
        'M-5.800 -2.600Q-3.700 -.9 -1.700 -2.200M1.700 -2.200Q3.700 -.9 5.800 -2.600',
        0.8,
    )
    line(
        ctx,
        rgba(INK, 0.7),
        'M-6 -5.200Q-3.800 -6.600 -1.500 -5.600M1.500 -5.600Q3.800 -6.600 6 -5.200',
        0.6,
    )
    line(ctx, rgba(INK, 0.7), 'M-.9 -4.600Q-1 -1 -1.200 1Q0 2 1.200 1', 0.5)
    line(ctx, '#4a2834', 'M-2 4.200Q-1 3.600 0 4Q1 3.600 2 4.200Q0 5.600 -2 4.200Z', 0.7)
    line(ctx, '#2a1c2a', 'M-4 -1.400Q-4.800 1 -4.300 4.600M3.900 -1.400Q4.700 .4 4.300 2.600', 0.8)
    const locks =
        'M0 -20.500Q-13 -20 -13.600 -8Q-12 -3 -14 2Q-12.600 6 -14 11Q-9.500 9 -9.500 4Q-10.500 0 -8.600 -4Q-8.600 -11 0 -15.500Q8.600 -11 8.400 -4Q10 0 9.200 4Q9 9 13.400 11Q12 6 13.400 2Q11.500 -3 13 -8Q12.600 -20 0 -20.500Z'
    ctx.fillStyle = hGradient(ctx, -14, 14, [
        [0, '#9383a0'],
        [0.5, '#766985'],
        [1, '#554a63'],
    ])
    ctx.fill(new Path2D(locks))
    line(ctx, INK, locks, 0.8)
    line(
        ctx,
        rgba(INK, 0.65),
        'M0 -20V-16M-2 -19Q-10 -15 -11 -6T-11.600 7M-4 -19Q-13 -14 -12.400 -4M2 -19Q10 -15 10.700 -6T11.200 7M4 -19Q12.500 -14 11.800 -4',
        0.6,
    )
    line(
        ctx,
        rgba('#cdb9d9', 0.6),
        'M-3 -18Q-10 -14 -10.200 -7T-12.400 5M3 -18Q8 -15 9.400 -9',
        0.5,
    )
    line(ctx, rgba(GLOW, 0.9), 'M-13.600 -9Q-12.600 -20 0 -20.500Q12.600 -20 13 -8', 0.8)
    ctx.restore()
}

function wires(ctx: Ctx) {
    briar(
        ctx,
        [
            [19, -99],
            [8, -90],
            [-8, -82],
            [-23, -78],
            [-28, -72],
        ],
        1,
    )
    briar(
        ctx,
        [
            [20, -90],
            [10, -80],
            [-6, -69],
            [-20, -60],
            [-28, -50],
            [-22, -37],
            [-4, -25],
            [14, -15],
            [30, -6],
        ],
        1.1,
    )
    briar(
        ctx,
        [
            [18, -92],
            [24, -76],
            [25, -62],
            [30, -50],
            [27, -38],
            [38, -25],
            [50, -24],
            [60, -17],
        ],
        0.9,
    )
    briar(
        ctx,
        [
            [-31, -2],
            [-24, -13],
            [-10, -9],
            [4, -12],
        ],
        0.9,
    )
    line(ctx, INK, 'M59 -18.500L66 -13', 5.4)
    line(ctx, '#c9c4d2', 'M59.500 -18L65.500 -13.400', 3)
    line(ctx, INK, 'M66 -13L70 -10', 2.8)
    line(ctx, '#e8d6a0', 'M66 -13L69.600 -10.300', 1.3)
    for (const side of [-1, 1])
        briar(
            ctx,
            [
                [58 * side, -118],
                [54 * side, -138],
                [48 * side, -148],
                [39 * side, -143],
                [35 * side, -152],
            ],
            0.8,
        )
    for (const [x, y, r] of [
        [-49, -150, 6],
        [50, -146, 5],
        [-14, -80, 5.4],
        [-26, -53, 4.4],
        [26, -59, 5],
        [2, -22, 6.2],
        [31, -7, 5],
        [-28, -5, 6.4],
    ] as const)
        rose(ctx, x, y, r)
    disc(ctx, rgba('#dbcced', 0.5), -4.3, -146.6, 0.5)
}
