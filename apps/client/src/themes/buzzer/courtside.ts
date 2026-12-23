import type { Rng } from '../../core/random'
import { createArt, disc, fill, radial, rect, rgba, shade } from '../canvas'
import type { Art, LiveMap, MapGrid, Stands } from '../types'
import type { Bowl } from './bowl'
import { onCourt } from './court'
import { SKINS } from './crowd'
import { ballSeams, circle, line, type Ctx } from './draw'
import { lettering } from './jumbotron'

type Crew = (ctx: Ctx, rng: Rng, side: number) => void

const CREW: [number, Crew][] = [
    [0.185, photographer],
    [0.213, photographer],
    [0.272, cheerleader],
    [0.31, cheerleader],
    [0.348, cheerleader],
    [0.38, coach],
    [0.4, benchPlayer],
    [0.414, benchPlayer],
    [0.428, benchPlayer],
    [0.442, benchPlayer],
    [0.5, scorers],
    [0.558, benchPlayer],
    [0.572, benchPlayer],
    [0.586, benchPlayer],
    [0.6, benchPlayer],
    [0.622, coach],
    [0.656, cheerleader],
    [0.694, cheerleader],
    [0.735, bear],
    [0.787, photographer],
    [0.815, photographer],
]
const KITS = [
    ['#a8424a', '#f0dcd0'],
    ['#3f68b4', '#dce6f8'],
]
const SHIRTS = ['#192340', '#231e35', '#33212f', '#1a2f3c', '#202848', '#352529', '#1e312f']
const HAIRS = ['#17131d', '#221a20', '#33231f', '#1c1a28', '#4a3324']

export function paintCourtside(
    ctx: Ctx,
    map: MapGrid,
    bowl: Bowl,
    rng: Rng,
    depth: number,
    live?: LiveMap,
) {
    const { w, unit, y } = bowl
    const dancers: Stands = { depth, fans: [], seats: [], hop: 4 * unit }
    for (const [at, paint] of CREW) {
        const x = w * at
        const foot = y(x, 0.664)
        const side = at < 0.5 ? 0 : 1
        ctx.save()
        ctx.translate(x, foot)
        ctx.scale(unit, unit)
        ctx.fillStyle = '#0a102466'
        ctx.beginPath()
        ctx.ellipse(0, 0.4, 7, 1.5, 0, 0, Math.PI * 2)
        ctx.fill()
        const dances = paint === cheerleader || paint === bear
        if (live && dances && (live.scenery || standsClear(map, x, foot, unit))) {
            dancers.seats.push({
                x,
                y: foot,
                look: dancers.fans.length,
                scale: unit,
                tint: 0xffffff,
            })
            dancers.fans.push(dancer(paint, rng, side))
        } else paint(ctx, rng, side)
        ctx.restore()
    }
    if (live && dancers.seats.length) live.stands = [...(live.stands ?? []), dancers]
}

export function paintBasket(ctx: Ctx, bowl: Bowl, side: number) {
    const foot = onCourt(bowl, 57, 25)
    ctx.save()
    ctx.translate(bowl.w / 2, 0)
    ctx.scale(-side, 1)
    ctx.translate(foot.x - bowl.w / 2, foot.y)
    ctx.scale(bowl.unit, bowl.unit)
    fill(ctx, '#0a102455', 'M-22 3H22L14 -5H-26Z')
    fill(ctx, '#1d3a74', 'M-19 -12H13L17 1H-22Z')
    fill(ctx, '#3a62ae', 'M-19 -12H13L10 -16H-15Z')
    line(ctx, '#5a84d0', 'M-19 -12H13', 0.8)
    for (const x of [-15, 11]) disc(ctx, '#0c1430', x, 1.6, 2.2)
    fill(ctx, '#244788', 'M-9 -14L-7 -56H5L8 -14Z')
    fill(ctx, '#3a62ae', 'M-9 -14L-7 -56H-3L-3 -14Z')
    line(ctx, '#17305f', 'M-8 -26H7M-7.500 -40H6', 0.7)
    fill(
        ctx,
        '#e8c06a',
        'M-.5 -38l1.400 3 3.200 .3 -2.400 2.100 .8 3.200 -3 -1.700 -3 1.700 .8 -3.200 -2.400 -2.100 3.200 -.3Z',
    )
    line(ctx, '#59698f', 'M-1 -56Q-2 -76 -22 -83L-44 -87', 8)
    line(ctx, '#aebbd6', 'M-1 -56Q-2 -76 -22 -83L-44 -87', 5.4)
    line(ctx, '#e3eaf8', 'M-3 -58Q-5 -75 -23 -81L-44 -85', 1.3)
    line(ctx, '#7585aa', 'M2 -48Q-14 -62 -44 -76', 2)
    const board = 'M-50 -113L-41 -119V-72L-50 -66Z'
    fill(ctx, '#8fb0d8', 'M-50 -113L-41 -119L-39 -118V-71L-41 -72L-50 -66Z')
    fill(ctx, '#c8dcf0b0', board)
    fill(ctx, '#ffffff50', 'M-50 -104L-41 -117V-108L-50 -92Z')
    line(ctx, '#f4f8ff', board, 1.5)
    line(ctx, '#e8553a', 'M-48 -90L-43 -93V-80L-48 -77Z', 1)
    fill(ctx, '#d9503a', 'M-50 -66L-41 -72V-69L-50 -63Z')
    rect(ctx, '#e8553a', -49, -124, 7, 4)
    line(ctx, '#ffd08a', 'M-48 -122H-43.500', 0.9)
    line(
        ctx,
        '#f2f4fa',
        'M-70 -75L-66 -60M-53 -75L-57 -60M-70 -75L-60 -59M-53 -75L-63 -59M-65 -74L-57 -61M-58 -74L-66 -61M-68.500 -69H-54.500M-67 -64H-56',
        0.75,
    )
    line(ctx, '#ef7030', 'M-52.500 -75.500L-48 -78', 2.4)
    ctx.beginPath()
    ctx.ellipse(-61.5, -75.5, 9, 2.3, 0, 0, Math.PI * 2)
    ctx.strokeStyle = '#7a2f14'
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.strokeStyle = '#ef7030'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.restore()
}

export function paintFrontRow(ctx: Ctx, bowl: Bowl, rng: Rng) {
    const { w, h, unit } = bowl
    ctx.save()
    ctx.fillStyle = '#10182e'
    ctx.fillRect(0, h * 0.945, w, h * 0.055)
    for (const [i, lift] of [14, 0].entries())
        for (let x = i * 11; x < w + 20; x += (21 + rng() * 9) * unit) {
            ctx.save()
            ctx.translate(x, h * 0.968 - (lift + 13 + rng() * 6) * unit)
            const s = unit * (i ? 1.08 : 0.94)
            const mirrored = rng() < 0.5 ? -1 : 1
            ctx.scale(s * mirrored, s)
            paintBackFan(ctx, rng, i ? 0 : 0.06, mirrored)
            ctx.restore()
        }
    ctx.restore()
}

function standsClear(map: MapGrid, x: number, foot: number, unit: number) {
    for (let y = foot - 40 * unit; y <= foot; y += map.tileH / 2)
        for (const side of [-13, 0, 13])
            if (map.solid(Math.floor((x + side * unit) / map.tileW), Math.floor(y / map.tileH)))
                return false
    return true
}

function dancer(paint: Crew, rng: Rng, side: number): Art {
    const density = 4
    const { canvas, ctx } = createArt(32, 44, density)
    const pivot = { x: 16, y: 42 }
    ctx.translate(pivot.x, pivot.y)
    paint(ctx, rng, side)
    return { canvas, density, pivot }
}

function paintBackFan(ctx: Ctx, rng: Rng, haze: number, mirrored: number) {
    const shirt = shade(pick(SHIRTS, rng), haze)
    const hair = shade(pick(HAIRS, rng), haze)
    const skin = shade(pick(SKINS, rng), -0.7)
    const pose = Math.floor(rng() * 12)
    const style = Math.floor(rng() * 6)
    const rim = '#d9a86a88'
    if (pose < 2) {
        line(ctx, shirt, 'M10 13L14 0', 5)
        line(ctx, skin, 'M14 0L12.500 -12', 3.6)
        disc(ctx, skin, 12.3, -14, 2.5)
    }
    if (pose === 1) {
        line(ctx, shirt, 'M-10 13L-14 1', 5)
        line(ctx, skin, 'M-14 1L-13 -11', 3.6)
        disc(ctx, skin, -12.8, -13, 2.5)
    }
    if (pose === 2) {
        line(ctx, shirt, 'M10 13L12.500 1', 5)
        fill(
            ctx,
            '#a87a34',
            'M8 2V-19Q9.700 -21 11.400 -19V-8.500Q15 -10.500 18.500 -8V1Q13 5 8 2Z',
        )
        line(ctx, '#6d4c22', 'M11.400 -8.500V-3.500M13.800 -5.500H18.500M13.800 -2.500H18.500', 0.8)
    }
    if (pose === 3) {
        line(ctx, skin, 'M10 13L12 -5', 3.8)
        rect(ctx, '#0a0e1c', 6.5, -16, 14, 8.4)
        rect(ctx, '#26407a', 7.5, -15, 12, 6.4)
        rect(ctx, '#b88956', 7.5, -11.4, 12, 2.8)
        line(ctx, '#efe2c8', 'M13.500 -11.400V-8.600', 0.5)
        disc(ctx, '#e8553a', 18.3, -14, 0.6)
    }
    if (pose === 4) {
        line(ctx, skin, 'M-9 12L-10 -8M9 12L10 -8', 3.4)
        rect(ctx, '#777267', -14, -21, 28, 12)
        ctx.save()
        ctx.scale(mirrored, 1)
        ctx.textAlign = 'center'
        lettering(ctx, '#5c2630', pick(['NOISE!', 'DUNK!', 'HI MOM', '0:01'], rng), 0, -12, 8.4, 25)
        ctx.restore()
    }
    if (style === 3) fill(ctx, hair, 'M-7 -1Q-7 -8 0 -8Q7 -8 7 -1L8 12H-8Z')
    ctx.fillStyle = shirt
    ctx.beginPath()
    ctx.roundRect(-11.5, 7.5, 23, 42, 7.5)
    ctx.fill()
    line(ctx, rim, 'M-10.700 12Q-9.500 8 -4 7.700M10.700 12Q9.500 8 4 7.700', 0.8)
    if (rng() < 0.4) {
        ctx.save()
        ctx.scale(mirrored, 1)
        ctx.textAlign = 'center'
        lettering(
            ctx,
            rgba('#d8c8a8', 0.32),
            pick(['1', '7', '00', '88', '12'], rng),
            0,
            24,
            11,
            15,
        )
        ctx.restore()
        ctx.restore()
    }
    rect(ctx, skin, -2.6, 4, 5.2, 5)
    disc(ctx, skin, 0, 0, 6.1)
    fill(ctx, hair, 'M-6.500 1Q-6.800 -7 0 -7Q6.800 -7 6.500 1Q5 5.600 0 5.400Q-5 5.600 -6.500 1Z')
    if (style === 0) disc(ctx, hair, 0, -8.6, 3)
    if (style === 1)
        for (const [x, y] of [
            [-6, -2],
            [-4, -6.5],
            [0, -8],
            [4, -6.5],
            [6, -2],
        ] as const)
            disc(ctx, hair, x, y, 3.6)
    if (style === 2) {
        fill(ctx, shade(shirt, 0.16), 'M-6.900 -.5Q-7 -7.700 0 -7.700Q7 -7.700 6.900 -.5Z')
        line(ctx, shade(shirt, -0.3), 'M-3 -.8Q0 -4 3 -.8M0 -7.500V-3', 0.7)
    }
    if (style === 3) line(ctx, shade(hair, 0.14), 'M-3 -5Q-5 4 -4.500 11M2 -6Q3 3 2.500 11', 0.6)
    if (style === 4) line(ctx, shade(shirt, 0.25), 'M-6.300 -1.600H6.300', 2)
    line(ctx, rim, style === 1 ? 'M-7 -8Q0 -13.500 7 -8' : 'M-5 -5.600Q0 -9.300 5 -5.600', 0.8)
}

function cheerleader(ctx: Ctx, rng: Rng, side: number) {
    const [kit, trim] = KITS[side]!
    const skin = pick(SKINS, rng)
    const hair = pick(['#3b2620', '#241a20', '#7c4a2c', '#b98a4a'], rng)
    const low = rng() < 0.35
    line(ctx, skin, 'M-2 -11L-3 -2M2 -11L3.400 -2', 2.1)
    line(ctx, trim!, 'M-3 -3V-.8M3.400 -3V-.8', 2.1)
    rect(ctx, '#e8e4dc', -5, -1, 3.4, 1.5)
    rect(ctx, '#e8e4dc', 2, -1, 3.4, 1.5)
    fill(ctx, hair, 'M-3.500 -27Q-6 -20 -4 -18.500L4 -18.500Q6 -20 3.500 -27Z')
    line(
        ctx,
        skin,
        low ? 'M-3 -20L-7.500 -24M3 -20L8 -29' : 'M-3 -20L-7.500 -29M3 -20L7.500 -29',
        1.7,
    )
    fill(ctx, kit!, 'M-3.200 -21H3.200L2.600 -14L5 -9H-5L-2.600 -14Z')
    line(ctx, trim!, 'M-4.700 -9.600H4.700M-2 -20.500L0 -17.600L2 -20.500', 0.8)
    line(ctx, shade(kit!, -0.3), 'M-2 -13L-3 -10M0 -13V-10M2 -13L3 -10', 0.5)
    disc(ctx, skin, 0, -25, 3.1)
    fill(
        ctx,
        hair,
        'M-3.400 -24.500Q-3.600 -28.800 0 -28.800Q3.600 -28.800 3.400 -24.500Q2 -27 -1 -26.700Q-3 -26.500 -3.400 -24.500',
    )
    disc(ctx, trim!, 0, -29.2, 1)
    line(ctx, '#3a1c22', 'M-1.300 -25v.7M1.300 -25v.7M-1 -23.300Q0 -22.500 1 -23.300', 0.55)
    for (const [x, y] of low
        ? ([
              [-8, -25],
              [8.4, -31],
          ] as const)
        : ([
              [-8, -31],
              [8, -31],
          ] as const))
        pompom(ctx, x, y, side, rng)
}

function pompom(ctx: Ctx, x: number, y: number, side: number, rng: Rng) {
    const tones = side ? ['#dfe8fa', '#7fa2e0', '#b4c8f0'] : ['#e87aa4', '#f4c0d2', '#c8486e']
    for (let i = 0; i < 22; i++) {
        const a = rng() * Math.PI * 2
        const r = 2 + rng() * 2
        line(ctx, tones[i % 3]!, `M${x} ${y}l${Math.cos(a) * r} ${Math.sin(a) * r}`, 0.8)
    }
}

function bear(ctx: Ctx) {
    const fur = '#94603a'
    line(ctx, fur, 'M-3.500 -10V-2M3.500 -10V-2', 5)
    line(ctx, fur, 'M-6 -22L-11.500 -30M6 -22L11 -29', 4.4)
    disc(ctx, '#c9986a', -11.8, -30.6, 2)
    disc(ctx, '#c9986a', 11.3, -29.6, 2)
    ctx.fillStyle = fur
    ctx.beginPath()
    ctx.roundRect(-7.5, -25, 15, 19, 6.5)
    ctx.fill()
    fill(ctx, '#c25a3a', 'M-6.500 -23H6.500V-10H-6.500Z')
    line(ctx, '#f0dcc0', 'M-6 -11H6M-3 -23Q0 -19 3 -23', 0.8)
    ctx.textAlign = 'center'
    lettering(ctx, '#f0dcc0', '1', 0, -12.6, 8, 8)
    for (const x of [-5, 5]) {
        disc(ctx, fur, x, -36, 2.7)
        disc(ctx, '#c9986a', x, -36, 1.4)
    }
    disc(ctx, fur, 0, -31, 6.8)
    ctx.fillStyle = '#c9986a'
    ctx.beginPath()
    ctx.ellipse(0, -28.8, 3.7, 2.9, 0, 0, Math.PI * 2)
    ctx.fill()
    disc(ctx, '#241418', 0, -30.2, 1.2)
    disc(ctx, '#241418', -2.8, -32.4, 0.8)
    disc(ctx, '#241418', 2.8, -32.4, 0.8)
    line(ctx, '#241418', 'M-1.600 -28Q0 -26.400 1.600 -28', 0.6)
    line(ctx, '#c25a3a', 'M-6.500 -34Q0 -36.500 6.500 -34', 1.6)
}

function benchPlayer(ctx: Ctx, rng: Rng, side: number) {
    const [kit, trim] = KITS[side]!
    const skin = pick(SKINS, rng)
    line(ctx, '#6e7ba0', 'M-3 -7V0M3 -7V0', 0.8)
    rect(ctx, '#202a48', -3.8, -16, 7.6, 9)
    fill(ctx, kit!, 'M-3.400 -15.500Q0 -17.500 3.400 -15.500L3.800 -6H-3.800Z')
    line(ctx, trim!, 'M0 -16.300V-9M-3 -14L-3.300 -8M3 -14L3.300 -8', 0.5)
    line(ctx, shade(kit!, -0.25), 'M-2.200 -7V-2.500M2.200 -7V-2.500', 2.2)
    rect(ctx, '#e8e4dc', -3.8, -1.8, 3, 1.6)
    rect(ctx, '#e8e4dc', 0.9, -1.8, 3, 1.6)
    line(ctx, skin, 'M-3 -10L0 -7.500L3 -10', 1.3)
    disc(ctx, skin, 0, -18.8, 2.5)
    fill(
        ctx,
        '#241a20',
        'M-2.600 -19Q-2.600 -21.800 0 -21.800Q2.600 -21.800 2.600 -19Q0 -20.600 -2.600 -19',
    )
    if (rng() < 0.5) line(ctx, trim!, 'M-2.500 -20.200H2.500', 0.8)
    if (rng() < 0.4) line(ctx, '#d8d4c8', 'M-2.400 -16Q0 -14.500 2.400 -16L2.600 -12', 1.2)
}

function coach(ctx: Ctx, rng: Rng, side: number) {
    const skin = pick(SKINS, rng)
    line(ctx, '#232a42', 'M-1.600 -12V-1M1.800 -12V-1', 2.4)
    fill(ctx, '#39425f', 'M-3.800 -23Q0 -24.500 3.800 -23L3.400 -10.500H-3.400Z')
    fill(ctx, '#e4dfd4', 'M-1.200 -23.500H1.200L0 -18Z')
    line(ctx, KITS[side]![0]!, 'M0 -23V-18', 0.8)
    line(
        ctx,
        '#39425f',
        side ? 'M-3.400 -21L-7 -24M3.400 -21L4.600 -15' : 'M3.400 -21L7 -24M-3.400 -21L-4.600 -15',
        1.9,
    )
    disc(ctx, skin, side ? -7.6 : 7.6, -24.6, 1)
    rect(ctx, '#d9d2bf', side ? 3 : -6.6, -16, 3.6, 4.8)
    disc(ctx, skin, 0, -26.8, 2.7)
    fill(ctx, '#6c6a74', 'M-2.800 -27Q-2.800 -30 0 -30Q2.800 -30 2.800 -27Q0 -28.600 -2.800 -27')
}

function scorers(ctx: Ctx, rng: Rng) {
    for (const x of [-24, -12, 0, 12, 24]) {
        const skin = pick(SKINS, rng)
        rect(ctx, x === 0 ? '#c8c2b4' : '#3a4460', x - 3, -17, 6, 8)
        disc(ctx, skin, x, -19.6, 2.6)
        fill(
            ctx,
            '#2a2028',
            `M${x - 2.7} -19.600Q${x} -24.500 ${x + 2.7} -19.600Q${x} -21.500 ${x - 2.7} -19.600`,
        )
        if (x % 24)
            line(
                ctx,
                '#11182c',
                `M${x - 2.8} -19.500A2.800 2.800 0 0 1 ${x + 2.8} -19.500M${x + 2.6} -18.500l-1.800 1.300`,
                0.7,
            )
        rect(ctx, '#11182c', x + 3.6, -14.6, 5, 3.6)
        rect(ctx, '#8fb8e0', x + 4.1, -14.1, 4, 2.4)
    }
    rect(ctx, '#a87a4a', -34, -11.4, 68, 1.6)
    rect(ctx, '#0b1020', -33, -9.8, 66, 9.8)
    rect(ctx, '#7c2c35', -32, -8.8, 21, 7.6)
    rect(ctx, '#243f78', 11, -8.8, 21, 7.6)
    ctx.textAlign = 'center'
    lettering(ctx, '#ffe2c0', 'HOME', -21.5, -3.2, 5.6, 19)
    lettering(ctx, '#dbe7ff', 'AWAY', 21.5, -3.2, 5.6, 19)
    disc(ctx, '#d9692e', 0, -5, 3.3)
    line(ctx, '#3a170c', `${circle(0, -5, 3.3)}${ballSeams(0, -5, 3.3)}`, 0.5)
    line(ctx, '#f0b04e', 'M-9 -7l2 2l-2 2M9 -7l-2 2l2 2', 0.9)
}

function photographer(ctx: Ctx, rng: Rng, side: number) {
    const skin = pick(SKINS, rng)
    ctx.scale(side ? -1 : 1, 1)
    line(ctx, '#2b3148', 'M-3 -4L3 -6L5 -1', 3)
    fill(ctx, '#565c60', 'M-5 -14Q-1 -16 2 -13.500L1 -4H-5.500Z')
    line(ctx, '#33383e', 'M-3 -11H0M-3 -8H0', 1)
    disc(ctx, skin, 0, -17, 2.7)
    fill(ctx, '#2a2430', 'M-2.900 -17Q-3 -20.200 0 -20.200Q2.500 -20.200 2.800 -18.200H-1Z')
    line(ctx, '#565c60', 'M0 -12L5 -13.500', 1.8)
    rect(ctx, '#0d1222', 2.6, -18.2, 4.6, 3.6)
    rect(ctx, '#c9cdd6', 7.2, -17.6, 4.6, 2.5)
    if (rng() < 0.5) return
    ctx.fillStyle = radial(ctx, 6, -20, 9, [
        [0, '#eef4ffb0'],
        [0.3, '#dce8ff48'],
        [1, '#dce8ff00'],
    ])
    ctx.fillRect(-3, -29, 18, 18)
}

function pick<T>(list: T[], rng: Rng) {
    return list[Math.floor(rng() * list.length)]!
}
