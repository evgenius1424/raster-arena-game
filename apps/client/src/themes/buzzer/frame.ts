import { disc, fill, rect, vGradient } from '../canvas'
import { ballSeams, circle, line, type Ctx } from './draw'

const GOLD = '#c9964e'
const LIGHT = '#f4d08c'
const LINK = 58

export function paintFrame(ctx: Ctx, w: number, h: number) {
    for (const side of [0, 1]) {
        ctx.save()
        if (side) {
            ctx.translate(w, h)
            ctx.rotate(Math.PI)
        }
        rail(ctx, w, 16)
        ctx.translate(0, h)
        ctx.rotate(-Math.PI / 2)
        rail(ctx, h, 28)
        ctx.restore()
    }
    for (const x of [0, w])
        for (const y of [0, h]) {
            ctx.save()
            ctx.translate(x, y)
            ctx.scale(x ? -1 : 1, y ? -1 : 1)
            corner(ctx)
            ctx.restore()
        }
}

function rail(ctx: Ctx, long: number, deep: number) {
    ctx.fillStyle = vGradient(ctx, 0, deep, [
        [0, '#0a1020'],
        [0.5, '#1c2a50'],
        [1, '#0c1328'],
    ])
    ctx.fillRect(0, 0, long, deep)
    for (const [y, tall, color] of [
        [0.8, 1.1, GOLD],
        [0.8, 0.4, LIGHT],
        [2.8, 0.4, '#7d5c34'],
        [deep - 3.2, 0.4, '#7d5c34'],
        [deep - 1.6, 1.1, GOLD],
        [deep - 1.6, 0.4, LIGHT],
    ] as const)
        rect(ctx, color, 0, y, long, tall)
    const count = Math.round(long / LINK / 2) * 2
    for (let i = 0; i < count; i++) {
        ctx.save()
        ctx.translate((i * long) / count, deep / 2)
        ctx.scale(long / count / LINK, 1)
        link(ctx, deep / 2 - 4)
        ctx.restore()
    }
    for (let i = 1; i < count; i++) medal(ctx, (i * long) / count, deep / 2, deep > 20 ? 6.6 : 4.4)
}

function link(ctx: Ctx, reach: number) {
    const wave = (k: number) =>
        `M0 0C10 ${-reach * k} 19 ${-reach * k} 29 0S48 ${reach * k} 58 0M0 0C10 ${reach * k} 19 ${reach * k} 29 0S48 ${-reach * k} 58 0`
    line(ctx, '#3f5a9c', wave(1.55), 2)
    line(ctx, '#86a3e0', wave(1.55), 0.5)
    line(ctx, GOLD, wave(0.95), 0.75)
    for (const x of [14.5, 43.5]) {
        fill(ctx, GOLD, `M${x} -3.200L${x + 2.6} 0L${x} 3.200L${x - 2.6} 0Z`)
        fill(ctx, '#fff0c4', `M${x} -1.700L${x + 1.2} 0L${x} 1.700L${x - 1.2} 0Z`)
        for (const y of [-1, 1]) disc(ctx, LIGHT, x, y * (reach + 0.6), 0.6)
    }
    fill(ctx, '#b8433c', 'M29 -2.600L31.600 0L29 2.600L26.400 0Z')
    line(ctx, LIGHT, 'M29 -2.600L31.600 0L29 2.600L26.400 0Z', 0.5)
    for (const x of [24, 34]) disc(ctx, LIGHT, x, 0, 0.7)
}

function medal(ctx: Ctx, x: number, y: number, r: number) {
    disc(ctx, '#0b1122', x, y, r + 1.4)
    line(ctx, GOLD, circle(x, y, r + 0.9), 0.8)
    disc(ctx, '#8f4420', x, y, r)
    disc(ctx, '#b35f2a', x - r * 0.12, y - r * 0.14, r * 0.82)
    disc(ctx, '#cf8040', x - r * 0.3, y - r * 0.36, r * 0.4)
    line(ctx, '#3c1a12', ballSeams(x, y, r * 0.97), r * 0.13)
}

function corner(ctx: Ctx) {
    const plate = 'M0 0H60Q50 2 47 9Q44 16 36 17Q29 19 28 28Q27 37 21 40Q14 44 13 54L0 62Z'
    fill(ctx, '#111a34', plate)
    line(ctx, GOLD, plate, 1.4)
    line(
        ctx,
        LIGHT,
        'M56 1.600Q49 3 45.500 9Q42 14.500 35 15.500Q27.500 17 26.500 27Q25.500 35 20 38.500Q13 42 11.500 52',
        0.45,
    )
    for (const [x, y, flip] of [
        [33, 7, 1],
        [8, 33, -1],
    ] as const) {
        ctx.save()
        ctx.translate(x, y)
        if (flip < 0) ctx.transform(0, 1, 1, 0, 0, 0)
        line(
            ctx,
            GOLD,
            'M-6 5C0 6 4 3 5 -1C5.500 -5 0 -5 .5 -1.500Q1.500 .5 3 -1M5 1Q11 1 13 -3Q14 -6 11 -5',
            0.9,
        )
        fill(ctx, LIGHT, 'M4 3Q9 5 15 0Q10 0 4 3')
        ctx.restore()
    }
    let rays = ''
    for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8
        const r = i % 2 ? 11.4 : 13.8
        rays += `M${14 + Math.cos(a) * 9} ${15 + Math.sin(a) * 9}L${14 + Math.cos(a) * r} ${15 + Math.sin(a) * r}`
    }
    line(ctx, GOLD, rays, 1)
    medal(ctx, 14, 15, 8.4)
}
