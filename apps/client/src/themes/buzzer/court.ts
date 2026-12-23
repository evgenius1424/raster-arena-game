import type { Rng } from '../../core/random'
import { fill, radial, rect, rgba, shade, vGradient } from '../canvas'
import type { Point } from '../types'
import type { Bowl } from './bowl'
import { ballSeams, circle, line, type Ctx } from './draw'
import { lettering } from './jumbotron'

const NEAR = 0.872
const VANISH = 0.29
const RECEDE = 0.54
const HALF = 0.44
const FEET = 47
const DEEP = 50
const PLANK = 1.7
const REACH = 0.378
const MAPLE = ['#ac7f50', '#b28655', '#a7794c', '#b88c5b', '#a17548', '#ae8253']
const LINE = '#f4ead6'
const KEY = '#2c5296'
const APRON = '#24447f'

export function onCourt({ w, h }: Bowl, feet: number, deep: number): Point & { scale: number } {
    const z = 1 + (RECEDE * deep) / DEEP
    return {
        x: w / 2 + ((feet / FEET) * w * HALF) / z,
        y: h * VANISH + (h * (NEAR - VANISH)) / z,
        scale: 1 / z,
    }
}

export function paintSidelines(ctx: Ctx, bowl: Bowl) {
    const { w, h, edge } = bowl
    ctx.fillStyle = vGradient(ctx, h * 0.65, h, [
        [0, shade(APRON, -0.28)],
        [0.4, APRON],
        [1, shade(APRON, -0.4)],
    ])
    ctx.fill(new Path2D(`${edge(0.655)}V${h}H0Z`))
    line(ctx, '#0d1530', edge(0.656), 1.6)
    ctx.save()
    ctx.clip(new Path2D(`${edge(0.655)}V${h}H0Z`))
    line(ctx, '#d99a52', outline(bowl, FEET + 4.4, -4, DEEP + 4), 1)
    ctx.globalAlpha = 0.2
    for (let x = -w * 0.2; x < w * 1.2; x += 26)
        line(ctx, '#14285a', `M${w / 2 + (x - w / 2) * 0.65} ${h * 0.655}L${x} ${h}`, 0.6)
    ctx.restore()
}

export function paintCourt(ctx: Ctx, bowl: Bowl, rng: Rng) {
    const { w, h, unit } = bowl
    const floor = new Path2D(outline(bowl, FEET, 0, DEEP))
    ctx.save()
    ctx.clip(floor)
    paintPlanks(ctx, bowl, rng)
    for (const side of [1, -1]) paintEnd(ctx, bowl, side)
    paintCentre(ctx, bowl)
    paintWords(ctx, bowl)
    paintGloss(ctx, bowl, rng)
    ctx.restore()
    line(ctx, LINE, outline(bowl, FEET, 0, DEEP), 1.7 * unit)
    ctx.fillStyle = vGradient(ctx, h * 0.8, h * 0.9, [
        [0, '#0c122600'],
        [1, '#0c122666'],
    ])
    ctx.fillRect(0, h * 0.8, w, h * 0.2)
}

function paintPlanks(ctx: Ctx, bowl: Bowl, rng: Rng) {
    for (let deep = DEEP; deep > 0; deep -= PLANK) {
        const top = onCourt(bowl, 0, deep).y
        const foot = onCourt(bowl, 0, deep - PLANK).y
        for (let feet = -FEET - rng() * 12; feet < FEET; ) {
            const next = feet + 7 + rng() * 9
            const from = onCourt(bowl, feet, deep).x
            const to = onCourt(bowl, next, deep).x
            const tone = shade(MAPLE[Math.floor(rng() * MAPLE.length)]!, rng() * 0.1 - 0.06)
            rect(ctx, tone, from, top, to - from + 0.4, foot - top + 0.3)
            rect(ctx, '#7c553088', from, top, 0.5, foot - top)
            if (rng() < 0.6) {
                const at = from + rng() * (to - from) * 0.5
                const y = top + (foot - top) * (0.3 + rng() * 0.4)
                line(
                    ctx,
                    '#8a603a55',
                    `M${at} ${y}q${(to - from) * 0.2} -.7 ${(to - from) * 0.42} 0`,
                    0.35,
                )
            }
            feet = next
        }
        rect(ctx, '#7c553055', 0, foot - 0.2, bowl.w, 0.4)
    }
}

function paintEnd(ctx: Ctx, bowl: Bowl, side: number) {
    const at = (feet: number, deep: number) => {
        const { x, y } = onCourt(bowl, side * (FEET - feet), deep)
        return `${x.toFixed(1)} ${y.toFixed(1)}`
    }
    const arc = (feet: number, r: number, from: number, to: number) => {
        let path = ''
        for (let i = 0; i <= 36; i++) {
            const a = (from + ((to - from) * i) / 36) * Math.PI
            path += `${i ? 'L' : 'M'}${at(feet + Math.cos(a) * r, 25 + Math.sin(a) * r)}`
        }
        return path
    }
    const key = `M${at(0, 17)}L${at(19, 17)}L${at(19, 33)}L${at(0, 33)}Z`
    const thick = 1.25 * bowl.unit
    fill(ctx, KEY, key)
    ctx.save()
    ctx.clip(new Path2D(key))
    ctx.globalAlpha = 0.18
    for (let deep = 17; deep < 33; deep += PLANK)
        line(ctx, '#0f2150', `M${at(0, deep)}L${at(19, deep)}`, 0.5)
    ctx.restore()
    line(ctx, LINE, key, thick)
    line(ctx, LINE, arc(19, 6, -0.5, 0.5), thick)
    ctx.save()
    ctx.setLineDash([4 * bowl.unit, 3 * bowl.unit])
    line(ctx, rgba(LINE, 0.65), arc(19, 6, 0.5, 1.5), thick * 0.8)
    ctx.restore()
    line(ctx, LINE, arc(5.25, 4, -0.5, 0.5), thick * 0.8)
    line(
        ctx,
        LINE,
        `M${at(0, 3)}L${at(14, 3)}${arc(5.25, 23.75, -REACH, REACH).replace('M', 'L')}L${at(14, 47)}L${at(0, 47)}`,
        thick,
    )
    for (const feet of [7, 8, 11, 14])
        line(ctx, LINE, `M${at(feet, 17)}L${at(feet, 16)}M${at(feet, 33)}L${at(feet, 34)}`, thick)
}

function paintCentre(ctx: Ctx, bowl: Bowl) {
    const top = onCourt(bowl, 0, DEEP)
    const foot = onCourt(bowl, 0, 0)
    const { x, y, scale } = onCourt(bowl, 0, 25)
    line(ctx, LINE, `M${top.x} ${top.y}V${foot.y}`, 1.4 * bowl.unit)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale((bowl.w * HALF * scale) / FEET, (foot.y - top.y) / DEEP)
    fill(ctx, '#22396f', circle(0, 0, 9.6))
    line(ctx, LINE, circle(0, 0, 9.6), 0.32)
    line(ctx, '#d99a52', circle(0, 0, 6.7), 0.24)
    ctx.textAlign = 'center'
    for (const [text, turn] of [
        ['BUZZER', -1],
        ['BEATER', 1],
    ] as const)
        for (const [i, letter] of [...text].entries()) {
            ctx.save()
            ctx.rotate((i - (text.length - 1) / 2) * 0.3 * -turn)
            lettering(ctx, LINE, letter, 0, turn < 0 ? -7.3 : 9, 2.3, 3)
            ctx.restore()
        }
    for (const x of [-8.8, 7.4]) fill(ctx, '#f0b04e', `M${x} 0l.7 -.9l.7 .9l-.7 .9Z`)
    fill(ctx, '#c75a2a', circle(0, 0, 5.6))
    ctx.save()
    ctx.clip(new Path2D(circle(0, 0, 5.6)))
    fill(ctx, '#a83f3a', 'M-6 -6H0V6H-6Z')
    fill(ctx, '#3563b4', 'M0 -6H6V6H0Z')
    ctx.restore()
    line(ctx, LINE, `${circle(0, 0, 5.6)}${ballSeams(0, 0, 5.6)}`, 0.36)
    fill(ctx, '#ffd27a', 'M1.4 -5L-2.7 .8H-.3L-1.4 5L2.8 -1H.4Z')
    line(ctx, '#22396f', 'M1.4 -5L-2.7 .8H-.3L-1.4 5L2.8 -1H.4Z', 0.3)
    ctx.restore()
}

function paintWords(ctx: Ctx, bowl: Bowl) {
    for (const [text, feet, deep] of [
        ['RASTER', -27, 1.6],
        ['ARENA', 27, 1.6],
    ] as const) {
        const { x, y, scale } = onCourt(bowl, feet, deep)
        ctx.save()
        ctx.translate(x, y)
        ctx.transform(1, 0, feet * -0.006, 0.62, 0, 0)
        ctx.globalAlpha = 0.75
        ctx.textAlign = 'center'
        lettering(ctx, '#2c4c8c', text, 0, 0, 19 * scale * bowl.unit, 200)
        ctx.restore()
    }
}

function paintGloss(ctx: Ctx, bowl: Bowl, rng: Rng) {
    const { w, h, unit } = bowl
    ctx.save()
    for (let i = 0; i < 9; i++) {
        const { x, y } = onCourt(bowl, -40 + i * 10 + rng() * 3, 40 - (i % 2) * 14)
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(1, 1.5)
        const r = 17 * unit
        ctx.fillStyle = radial(ctx, 0, 0, r, [
            [0, '#fff3d838'],
            [0.4, '#fff3d818'],
            [1, '#fff3d800'],
        ])
        ctx.fillRect(-r, -r, r * 2, r * 2)
        ctx.restore()
    }
    ctx.fillStyle = vGradient(ctx, h * 0.66, h * 0.73, [
        [0, '#1a203a80'],
        [1, '#1a203a00'],
    ])
    ctx.fillRect(0, h * 0.66, w, h * 0.08)
    for (let i = 0; i < 26; i++) {
        const { x, y } = onCourt(bowl, (rng() - 0.5) * 88, rng() * 46)
        line(
            ctx,
            '#6e482a40',
            `M${x} ${y}q${3 + rng() * 5} ${rng() * 2 - 1} ${6 + rng() * 9} ${rng()}`,
            0.6,
        )
    }
    ctx.restore()
}

function outline(bowl: Bowl, feet: number, near: number, far: number) {
    const corners = [
        [-feet, near],
        [-feet, far],
        [feet, far],
        [feet, near],
    ] as const
    return `M${corners
        .map(([a, b]) => {
            const { x, y } = onCourt(bowl, a, b)
            return `${x} ${y}`
        })
        .join('L')}Z`
}
