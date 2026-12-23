import type { Rng } from '../../core/random'
import { disc, fill, radial, rect, rgba, vGradient } from '../canvas'
import type { LiveMap, MapGrid, Point } from '../types'
import { createBowl, type Bowl } from './bowl'
import { paintCourt, paintSidelines } from './court'
import { paintBasket, paintCourtside, paintFrontRow } from './courtside'
import { addStands, createCrowd, paintTier, type Seat } from './crowd'
import { ballSeams, circle, line, type Ctx } from './draw'
import {
    BOARD,
    lettering,
    paintLastSecond,
    paintScoreboard,
    scoreboard,
    scoreboardSpot,
} from './jumbotron'

const UPPER = {
    top: 0.155,
    foot: 0.335,
    aisles: [0.07, 0.21, 0.36, 0.5, 0.64, 0.79, 0.93],
    dim: 0.58,
}
const LOWER = {
    top: 0.43,
    foot: 0.605,
    aisles: [0.05, 0.19, 0.335, 0.5, 0.665, 0.81, 0.95],
    dim: 0.45,
}
const HIGH_RIBBON = [0.335, 0.362] as const
const LOW_RIBBON = [0.402, 0.426] as const
const TUNNELS = [0.262, 0.738]
const ADS: [string, string, string][] = [
    ['RASTER ARENA', '#243f78', '#e6ecfa'],
    ['HOT HAND', '#7c2c35', '#ffd9a8'],
    ['MOP & SONS', '#1f5358', '#d6f0ea'],
    ['LOUDER!', '#8a4a22', '#ffeccc'],
    ['GOAT MILK', '#aaa495', '#2b365c'],
    ['LAST SECOND', '#4a2f63', '#f0dcff'],
    ['DEFENSE', '#7c2c35', '#ffeade'],
    ['SKY HOOK SODA', '#243f78', '#ffd58c'],
    ['AIR HORN CO', '#22314f', '#9fd0e8'],
    ['POP POP CORN', '#8a6a24', '#fff3d2'],
]
const BANNERS: [string, (ctx: Ctx, x: number, y: number) => void][] = [
    ['#6b2f3c', cupMark],
    ['#2d4a86', crownMark],
    ['#6b5328', ballMark],
    ['#26605a', boltMark],
    ['#533768', cupMark],
    ['#2d4a86', starMark],
]

export function paintRafters(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, live?: LiveMap) {
    const bowl = createBowl(map)
    const { w, h } = bowl
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#0b1122'],
        [0.2, '#151d36'],
        [1, '#1a2137'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintRoof(ctx, bowl, rng)
    const crowd = createCrowd(ctx, 3.9, rng)
    const seats = paintTier(ctx, bowl, crowd, UPPER, rng)
    paintRail(ctx, bowl, UPPER.foot)
    paintRibbon(ctx, bowl, HIGH_RIBBON, 0)
    paintSuites(ctx, bowl, rng)
    paintRibbon(ctx, bowl, LOW_RIBBON, 4)
    paintBanners(ctx, w, h)
    const spot = scoreboardSpot(map)
    paintScoreboard(ctx, spot)
    if (!live) return paintLastSecond(ctx, spot)
    live.scoreboard = scoreboard(spot, depth)
    const inView = ({ x, y }: Point) =>
        Math.abs(x - spot.x) > BOARD.width / 2 + 10 || Math.abs(y - spot.y) > BOARD.height / 2 + 10
    addStands(live, map, depth, crowd, seats.filter(inView), UPPER.dim)
}

export function paintBowl(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, live?: LiveMap) {
    const bowl = createBowl(map)
    const { w } = bowl
    const crowd = createCrowd(ctx, 4.5, rng)
    const seats = paintTier(ctx, bowl, crowd, LOWER, rng)
    paintSparkles(ctx, bowl, seats, rng)
    for (const at of TUNNELS) paintTunnel(ctx, bowl, at)
    paintBoards(ctx, bowl)
    paintSidelines(ctx, bowl)
    paintCourt(ctx, bowl, rng)
    paintCourtside(ctx, map, bowl, rng, depth, live)
    for (const side of [1, -1]) paintBasket(ctx, bowl, side)
    paintFrontRow(ctx, bowl, rng)
    const inView = ({ x }: Point) => {
        const across = Math.abs(x / w - 0.5)
        return across < 0.21 || across > 0.265
    }
    if (live) addStands(live, map, depth, crowd, seats.filter(inView), LOWER.dim)
}

function paintRoof(ctx: Ctx, { w, h, unit, edge }: Bowl, rng: Rng) {
    ctx.save()
    for (const [i, level] of [0.02, 0.05, 0.085, 0.125].entries()) {
        const low = edge(level + 0.012)
        line(ctx, '#2a3558', edge(level), 1.3)
        line(ctx, '#212b4a', low, 0.8)
        for (let x = (i % 2) * 6; x < w; x += 12)
            line(ctx, '#212b4a', `M${x} ${h * level}l6 ${h * 0.012}l6 ${-h * 0.012}`, 0.5)
    }
    for (let x = -w * 0.1; x <= w * 1.1; x += 38)
        line(ctx, '#202a48', `M${x} 0L${w / 2 + (x - w / 2) * 0.78} ${h * 0.155}`, 1)
    for (const level of [0.045, 0.105])
        for (let i = 0; i < 9; i++) {
            const x = w * (0.1 + i * 0.1) + rng() * 4
            const y = h * level
            const s = unit * (level < 0.1 ? 1.15 : 0.9)
            ctx.fillStyle = radial(ctx, x, y + 3, 17 * s, [
                [0, '#c6d8ff40'],
                [1, '#c6d8ff00'],
            ])
            ctx.fillRect(x - 17 * s, y - 14 * s, 34 * s, 34 * s)
            line(ctx, '#3b4870', `M${x} ${y - 6 * s}v4`, 1)
            fill(
                ctx,
                '#2b3657',
                `M${x - 5 * s} ${y - 2 * s}h${10 * s}l${2 * s} ${4 * s}h${-14 * s}Z`,
            )
            for (let bulb = -2; bulb <= 2; bulb++)
                disc(ctx, '#e8eeff', x + bulb * 2.5 * s, y + 2.6 * s, 0.95 * s)
        }
    for (const side of [-1, 1]) {
        const x = w * (0.5 + side * 0.13)
        line(ctx, '#3b4870', `M${x} 0V${h * 0.07}`, 0.8)
        for (let i = 0; i < 5; i++) {
            const at = x + side * i * i * 0.35
            rect(ctx, '#0b1020', at - 5, h * 0.07 + i * 6, 10, 5.4)
            line(
                ctx,
                '#3b4870',
                `M${at - 4} ${h * 0.07 + i * 6 + 1}h8M${at - 4} ${h * 0.07 + i * 6 + 3}h8`,
                0.5,
            )
        }
    }
    ctx.restore()
}

function paintRibbon(ctx: Ctx, bowl: Bowl, [top, foot]: readonly [number, number], shift: number) {
    const { w, y, near, band, edge } = bowl
    const panel = 58
    const from = -panel * 0.4
    const middle = (top + foot) / 2
    ctx.save()
    fill(ctx, '#0a0f1e', band(top - 0.003, foot + 0.004))
    for (let i = 0, x = from; x < w; x += panel, i++) {
        const [text, ground, ink] = ADS[(i + shift) % ADS.length]!
        fill(
            ctx,
            ground,
            band(top + 0.002, foot, Math.max(0, x + 0.6), Math.min(w, x + panel - 0.6)),
        )
        const at = x + panel / 2
        ctx.save()
        ctx.translate(at, y(at, middle))
        ctx.rotate(Math.atan2(y(at + 8, middle) - y(at - 8, middle), 16))
        ctx.textAlign = 'center'
        lettering(ctx, ink, text, 0, 2.7 * near(at), 7.4 * near(at), panel - 9)
        ctx.restore()
    }
    ctx.clip(new Path2D(band(top, foot)))
    ctx.globalAlpha = 0.22
    for (let i = 1; i < 6; i++) line(ctx, '#050812', edge(top + ((foot - top) * i) / 6), 0.6)
    ctx.restore()
    fill(ctx, rgba('#0c1226', 0.3), band(top, foot))
    line(ctx, '#5a6a96', edge(top - 0.002), 0.8)
}

function paintSuites(ctx: Ctx, { w, band, edge, y, near }: Bowl, rng: Rng) {
    fill(ctx, '#0d1324', band(HIGH_RIBBON[1], LOWER.top))
    for (let x = 3; x < w; x += 21) {
        const lit = rng()
        const tone = lit < 0.5 ? '#6a4a30' : lit < 0.8 ? '#4d3a34' : '#26304c'
        fill(ctx, tone, band(0.372, 0.396, x, Math.min(w, x + 18)))
        if (lit > 0.8) continue
        const s = near(x)
        const foot = y(x + 9, 0.396)
        disc(ctx, '#ffd694', x + 9, y(x + 9, 0.3745), 0.9)
        for (let i = 0; i < 3; i++) {
            if (rng() < 0.3) continue
            const at = x + 3.5 + i * 5.5
            disc(ctx, '#1d1722', at, foot - 5 * s, 1.5 * s)
            rect(ctx, '#1d1722', at - 1.9 * s, foot - 3.6 * s, 3.8 * s, 3.8 * s)
        }
        if (lit < 0.12) rect(ctx, '#7fb0d8', x + 11, y(x + 13, 0.377), 5, 3)
    }
    line(ctx, '#46527a', edge(0.397), 0.9)
    line(ctx, '#2a3454', edge(0.369), 0.7)
}

function paintRail(ctx: Ctx, { w, y, near, edge }: Bowl, level: number) {
    line(ctx, '#8795bd', edge(level - 0.012), 0.7)
    for (let x = 4; x < w; x += 16)
        line(ctx, '#66749d', `M${x} ${y(x, level - 0.012)}v${6 * near(x)}`, 0.6)
}

function paintTunnel(ctx: Ctx, { w, h, unit, y }: Bowl, at: number) {
    const x = w * at
    const foot = y(x, LOWER.foot)
    const wide = 15 * unit
    const tall = h * 0.066
    ctx.save()
    ctx.translate(x, foot)
    rect(ctx, '#39456b', -wide - 2, -tall - 2, wide * 2 + 4, tall + 2)
    ctx.fillStyle = vGradient(ctx, -tall, 0, [
        [0, '#7a5532'],
        [0.3, '#4b3428'],
        [1, '#17141f'],
    ])
    ctx.fillRect(-wide, -tall, wide * 2, tall)
    fill(
        ctx,
        '#241c26',
        `M${-wide} ${-tall}l${wide * 0.5} ${tall * 0.24}V0H${-wide}ZM${wide} ${-tall}l${-wide * 0.5} ${tall * 0.24}V0H${wide}Z`,
    )
    rect(ctx, '#ffd694', -wide * 0.28, -tall + 3, wide * 0.56, 1.3)
    rect(ctx, '#0d1324', -wide - 2, -tall - 9, wide * 2 + 4, 7.4)
    ctx.textAlign = 'center'
    lettering(ctx, '#f0b868', at < 0.5 ? 'HOME' : 'AWAY', 0, -tall - 3.2, 6, wide * 2)
    line(ctx, '#8795bd', `M${-wide - 2} ${-tall - 9}V0M${wide + 2} ${-tall - 9}V0`, 0.9)
    disc(ctx, '#15111b', 3, -9.5 * unit, 2.6 * unit)
    fill(
        ctx,
        '#15111b',
        `M${3 - 4 * unit} 0v${-5 * unit}q${4 * unit} ${-4 * unit} ${8 * unit} 0v${5 * unit}Z`,
    )
    ctx.restore()
}

function paintBoards(ctx: Ctx, { w, h, y, near, band, edge }: Bowl) {
    fill(ctx, '#141b30', band(LOWER.foot, 0.72))
    line(ctx, '#8795bd', edge(LOWER.foot - 0.002), 1)
    line(ctx, '#0a0f1c', edge(LOWER.foot + 0.004), 1.6)
    for (let i = 0, x = -14; x < w; x += 66, i++) {
        const [text, ground, ink] = ADS[(i * 3 + 1) % ADS.length]!
        fill(ctx, ground, band(0.615, 0.647, Math.max(0, x + 1), Math.min(w, x + 65)))
        const at = x + 33
        ctx.save()
        ctx.translate(at, y(at, 0.631))
        ctx.rotate(Math.atan2(y(at + 8, 0.631) - y(at - 8, 0.631), 16))
        ctx.textAlign = 'center'
        lettering(ctx, ink, text, 0, 3.4 * near(at), (h / 480) * 8.6 * near(at), 56)
        ctx.restore()
    }
    fill(ctx, rgba('#0c1226', 0.3), band(0.61, 0.65))
}

function paintSparkles(ctx: Ctx, { h }: Bowl, seats: Seat[], rng: Rng) {
    for (const { x, y } of seats) {
        if (rng() > 0.05 || y > h * 0.62) continue
        const r = 1.6 + rng() * 2.6
        ctx.fillStyle = radial(ctx, x, y, r * 2, [
            [0, '#dce8ff66'],
            [1, '#dce8ff00'],
        ])
        ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4)
        fill(
            ctx,
            '#eef4ffc8',
            `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}`,
        )
    }
}

function paintBanners(ctx: Ctx, w: number, h: number) {
    for (const [i, [cloth, mark]] of BANNERS.entries()) {
        const side = i < 3 ? 0 : 1
        const x = w * (side ? 0.64 + (i - 3) * 0.075 : 0.13 + i * 0.075)
        const y = h * 0.02
        const drop = 36 + (i % 2) * 5
        const path = `M${x} ${y}h24v${drop}l-12 8l-12 -8Z`
        ctx.save()
        ctx.globalAlpha = 0.85
        fill(ctx, cloth, path)
        line(ctx, '#a98a5a', path, 0.8)
        line(ctx, '#a98a5a', `M${x + 3} ${y + 5}h18M${x + 3} ${y + drop - 6}h18`, 0.6)
        mark(ctx, x + 12, y + drop * 0.5)
        ctx.restore()
    }
}

function cupMark(ctx: Ctx, x: number, y: number) {
    line(
        ctx,
        rgba('#d9b878', 0.9),
        `M${x - 5} ${y - 7}h10c0 9 -3 11 -5 11s-5 -2 -5 -11M${x} ${y + 4}v4M${x - 4} ${y + 9}h8`,
        1.2,
    )
}

function crownMark(ctx: Ctx, x: number, y: number) {
    line(ctx, rgba('#d9b878', 0.9), `M${x - 6} ${y + 5}v-9l4 4l2 -6l2 6l4 -4v9Z`, 1.2)
}

function ballMark(ctx: Ctx, x: number, y: number) {
    line(ctx, rgba('#d9b878', 0.9), circle(x, y, 6) + ballSeams(x, y, 6), 0.9)
}

function boltMark(ctx: Ctx, x: number, y: number) {
    line(ctx, rgba('#d9b878', 0.9), `M${x + 1} ${y - 8}l-5 9h7l-4 8`, 1.3)
}

function starMark(ctx: Ctx, x: number, y: number) {
    let path = ''
    for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2
        const r = i % 2 ? 2.8 : 7
        path += `${i ? 'L' : 'M'}${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`
    }
    line(ctx, rgba('#d9b878', 0.9), `${path}Z`, 1.2)
}
