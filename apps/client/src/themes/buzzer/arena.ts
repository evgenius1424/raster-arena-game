import type { Rng } from '../../core/random'
import { createArt, disc, fill, radial, rect, rgba, shade, vGradient } from '../canvas'
import type { LiveMap, MapGrid, Point, ScoreFace, Scoreboard, Stands } from '../types'
import { ballSeams, circle, line, type Ctx } from './draw'

interface Deck {
    top: number
    foot: number
    person: number
    sag: number
    steps: [string, string]
}

interface Seat extends Point {
    tint: string
}

const PEOPLE = [
    '#242f51',
    '#28345a',
    '#2c385f',
    '#26325a',
    '#38375a',
    '#2c4164',
    '#40394f',
    '#2f4862',
]
const FANS = 60
const COURT = 0.745
const RIBBON = 8
const BOARD = { width: 152, height: 70 }
const SCREEN = { left: -46, top: -22, width: 92, height: 43 }
const SIDE_COLORS = [
    ['#bf8388', '#de837a', '#cf6249'],
    ['#8098cc', '#84a6ea', '#5179c8'],
]
const LAST_SECOND: ScoreFace = {
    clock: '0:01',
    urgent: false,
    over: false,
    sides: [
        { label: 'HOME', score: 104, fill: 1 },
        { label: 'AWAY', score: 103, fill: 1 },
    ],
}
const BANNERS: [string, (ctx: Ctx, x: number, y: number) => void][] = [
    ['#5a3140', cupMark],
    ['#2f477a', crownMark],
    ['#5e4b2c', ballMark],
    ['#2c5a56', boltMark],
    ['#4e3660', cupMark],
    ['#2f477a', starMark],
]

export function paintRafters(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, '#0a1020'],
        [0.3, '#121b33'],
        [0.7, '#182340'],
        [1, '#131a2e'],
    ])
    ctx.fillRect(0, 0, w, h)
    paintTrusses(ctx, w, h)
    for (const side of [1, -1]) paintFloodlight(ctx, w, h, side)
    const seats = paintDeck(
        ctx,
        w,
        { top: h * 0.235, foot: h * 0.44, person: 3.9, sag: 8, steps: ['#172140', '#1a2545'] },
        rng,
    )
    const ribbon = h * 0.385
    paintRibbon(ctx, w, ribbon, 8)
    paintBanners(ctx, w, h)
    const spot = scoreboardSpot(map)
    paintScoreboard(ctx, spot)
    if (!live) return drawFace(ctx, spot, LAST_SECOND)
    live.scoreboard = scoreboard(spot, depth)
    const inView = ({ x, y }: Point) =>
        y < h * 0.43 &&
        (y < ribbon - 8 || y > ribbon + 30) &&
        (Math.abs(x - spot.x) > BOARD.width / 2 + 6 || Math.abs(y - spot.y) > BOARD.height / 2 + 6)
    addStands(live, map, depth, 3.9, seats.filter(inView))
}

export function paintBowl(ctx: Ctx, map: MapGrid, rng: Rng, depth: number, live?: LiveMap) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const seats = paintDeck(
        ctx,
        w,
        { top: h * 0.445, foot: h * 0.65, person: 5, sag: 8, steps: ['#19233f', '#1c2745'] },
        rng,
    )
    paintRibbon(ctx, w, h * 0.65, 5)
    rect(ctx, '#111930', 0, h * 0.68, w, h * (COURT - 0.68) + 2)
    paintCourtside(ctx, w, h * COURT, rng)
    paintCourt(ctx, w, h, rng)
    for (const side of [1, -1]) paintBasket(ctx, w, h, side)
    const inView = ({ x, y }: Point) =>
        y < h * 0.63 && (y < h * 0.56 || Math.abs(x / w - 0.5) < 0.38)
    if (live) addStands(live, map, depth, 5, seats.filter(inView))
}

export function buzzerScoreFace(ctx: Ctx, face: ScoreFace) {
    drawFace(ctx, { x: -SCREEN.left, y: -SCREEN.top }, face)
}

export function scoreboardSpot(map: MapGrid): Point {
    const { cols, rows, tileW, tileH } = map
    const wide = Math.ceil(BOARD.width / tileW / 2)
    const tall = Math.ceil(BOARD.height / tileH / 2)
    let best = { x: 0, y: 0, cost: Infinity }
    for (let row = tall + 1; row < rows * 0.42; row++)
        for (let col = wide + 1; col < cols - wide; col++) {
            let cost = Math.abs(col / cols - 0.5) * 14 + Math.abs(row / rows - 0.14) * 20
            for (let r = row - tall; r < row + tall; r++)
                for (let c = col - wide; c < col + wide; c++) {
                    const onScreen = Math.abs(c + 0.5 - col) < wide - 1
                    if (map.solid(c, r)) cost += onScreen ? 3 : 1
                    else if (map.reserved?.(c, r)) cost += onScreen ? 12 : 3
                }
            if (cost < best.cost) best = { x: col * tileW, y: row * tileH, cost }
        }
    return { x: best.x, y: best.y }
}

function paintTrusses(ctx: Ctx, w: number, h: number) {
    ctx.save()
    ctx.globalAlpha = 0.6
    const drop = h * 0.036
    for (let i = 0; i < 5; i++) {
        const y = 8 + i * h * 0.03
        line(ctx, '#26335a', `M0 ${y + drop}Q${w / 2} ${y - drop} ${w} ${y + drop}`, 0.9)
    }
    for (let x = 0; x <= w; x += 34) {
        line(ctx, '#212d50', `M${x} 0L${w / 2 + (x - w / 2) * 0.8} ${h * 0.17}`, 0.8)
        line(ctx, '#26335a', `M${x} ${h * 0.05}l17 -10l17 10`, 0.6)
    }
    ctx.restore()
}

function paintFloodlight(ctx: Ctx, w: number, h: number, side: number) {
    ctx.save()
    ctx.translate(w / 2, h * 0.11)
    ctx.scale(side, 1)
    const x = -w * 0.32
    ctx.globalCompositeOperation = 'lighter'
    const beam = ctx.createLinearGradient(x, 0, x + w * 0.2, h * 0.66)
    beam.addColorStop(0, '#9db8ff24')
    beam.addColorStop(1, '#9db8ff00')
    ctx.fillStyle = beam
    ctx.fill(new Path2D(`M${x} 4L${x + 40} ${h * 0.68}H${x + w * 0.36}L${x + 24} 4Z`))
    ctx.fillStyle = radial(ctx, x + 10, 2, 44, [
        [0, '#9db8ff4c'],
        [1, '#9db8ff00'],
    ])
    ctx.fillRect(x - 34, -42, 88, 88)
    ctx.globalCompositeOperation = 'source-over'
    fill(ctx, '#1a2544', `M${x - 3} -6L${x + 23} 0V12L${x - 3} 6Z`)
    for (let i = 0; i < 8; i++)
        disc(ctx, '#b3c3e6', x + (i % 4) * 6.4, -2 + Math.floor(i / 4) * 6 + (i % 4) * 1.5, 2)
    ctx.restore()
}

function paintDeck(ctx: Ctx, w: number, { top, foot, person, sag, steps }: Deck, rng: Rng) {
    const seats: Seat[] = []
    const pitch = person * 2.25
    const curve = (x: number, y: number) => y + sag * (1 - ((x - w / 2) / (w / 2)) ** 2)
    const count = Math.ceil((foot - top) / pitch)
    for (let row = 0; row < count; row++) {
        const y = top + row * pitch
        let edge = `M0 ${curve(0, y)}`
        for (let x = 20; x < w + 20; x += 20)
            edge += `L${Math.min(x, w)} ${curve(Math.min(x, w), y)}`
        fill(ctx, steps[row % 2]!, `${edge}V${foot + sag + pitch * 2}H0Z`)
        ctx.globalAlpha = 0.85
        for (let x = (row % 2) * person; x < w; x += person * 2.1) {
            const seat = x + rng() * person * 0.4
            const rise = rng() * person * 0.5
            const tint = PEOPLE[Math.floor(rng() ** 1.5 * PEOPLE.length)]!
            const cheering = rng() < 0.1
            const wearsHat = rng() < 0.12
            const aisle = Math.abs((((x / w) * 7) % 1) - 0.5) > 0.47
            if (aisle || rng() < 0.06) continue
            const at = { x: seat, y: curve(seat, y) - rise, tint }
            paintFan(ctx, tint, at.x, at.y, person, cheering, wearsHat)
            if (rng() < 0.3) seats.push(at)
        }
        ctx.globalAlpha = 1
    }
    return seats
}

function addStands(live: LiveMap, map: MapGrid, depth: number, person: number, seats: Seat[]) {
    const open = (x: number, y: number) =>
        !map.solid(Math.floor(x / map.tileW), Math.floor(y / map.tileH))
    const clear = ({ x, y }: Point) =>
        [-2.5, 0, 2].every((rise) =>
            [-1, 1].every((side) => open(x + side * person, y + rise * person)),
        )
    const free = live.scenery ? seats : seats.filter(clear)
    const step = Math.max(1, free.length / FANS)
    const chosen = Array.from(
        { length: Math.min(FANS, free.length) },
        (_, i) => free[Math.floor(i * step)]!,
    )
    const stands: Stands = {
        depth,
        fan: cheeringFan(person),
        seats: chosen.map(({ x, y, tint }) => ({
            x,
            y,
            tint: parseInt(shade(tint, 0.15).slice(1), 16),
        })),
    }
    live.stands = [...(live.stands ?? []), stands]
}

function cheeringFan(person: number) {
    const density = 4
    const size = person * 4
    const { canvas, ctx } = createArt(size, size, density)
    const pivot = { x: size / 2, y: size / 2 }
    paintFan(ctx, '#ffffff', pivot.x, pivot.y, person, true, false)
    return { canvas, density, pivot }
}

function paintFan(
    ctx: Ctx,
    tint: string,
    x: number,
    y: number,
    s: number,
    cheering: boolean,
    hat: boolean,
) {
    disc(ctx, tint, x, y, s * 0.46)
    ctx.beginPath()
    ctx.roundRect(x - s * 0.8, y + s * 0.42, s * 1.6, s * 1.3, s * 0.5)
    ctx.fill()
    if (hat) rect(ctx, tint, x - s * 0.2, y - s * 0.62, s * 0.9, s * 0.4)
    if (cheering)
        line(
            ctx,
            tint,
            `M${x - s * 0.6} ${y + s * 0.7}l${-s * 0.3} ${-s * 1.5}M${x + s * 0.6} ${y + s * 0.7}l${s * 0.3} ${-s * 1.5}`,
            s * 0.32,
        )
}

function paintRibbon(ctx: Ctx, w: number, y: number, sag: number) {
    const band = `M0 ${y}Q${w / 2} ${y + sag * 2} ${w} ${y}v${RIBBON}Q${w / 2} ${y + RIBBON + sag * 2} 0 ${y + RIBBON}Z`
    ctx.save()
    fill(ctx, '#0e1630', band)
    ctx.clip(new Path2D(band))
    ctx.globalAlpha = 0.42
    for (let x = 6, i = 0; x < w; x += 52, i++) {
        const u = x / w
        const at = y + 4 * sag * u * (1 - u) + RIBBON / 2
        if (i % 3 === 0)
            line(
                ctx,
                '#f0a35a',
                `M${x} ${at - 2}l3 2l-3 2M${x + 7} ${at - 2}l3 2l-3 2M${x + 14} ${at - 2}l3 2l-3 2`,
                1.1,
            )
        else if (i % 3 === 1) {
            disc(ctx, '#e58a48', x + 8, at, 2.2)
            line(ctx, '#6f87c4', `M${x + 14} ${at}h20`, 1.4)
        } else line(ctx, '#4d9d9c', `M${x} ${at}h12M${x + 16} ${at}h14`, 1.4)
    }
    ctx.restore()
    line(ctx, '#3a4a78', `M0 ${y}Q${w / 2} ${y + sag * 2} ${w} ${y}`, 0.9)
}

function paintBanners(ctx: Ctx, w: number, h: number) {
    for (const [i, [cloth, mark]] of BANNERS.entries()) {
        const side = i < 3 ? 0 : 1
        const x = w * (side ? 0.64 + (i - 3) * 0.075 : 0.13 + i * 0.075)
        const y = h * 0.02
        const drop = 36 + (i % 2) * 5
        const path = `M${x} ${y}h24v${drop}l-12 8l-12 -8Z`
        ctx.save()
        ctx.globalAlpha = 0.72
        fill(ctx, cloth, path)
        line(ctx, '#a98a5a', path, 0.8)
        line(ctx, '#a98a5a', `M${x + 3} ${y + 5}h18M${x + 3} ${y + drop - 6}h18`, 0.6)
        mark(ctx, x + 12, y + drop * 0.5)
        ctx.restore()
    }
}

function paintScoreboard(ctx: Ctx, { x, y }: Point) {
    const half = BOARD.width / 2
    ctx.save()
    ctx.translate(x, y)
    line(ctx, '#33406a', `M-40 ${-y}V-34M40 ${-y}V-34`, 1.4)
    ctx.globalAlpha = 0.9
    fill(ctx, '#542c3e', `M-54 -34L${-half} -27L${-half + 7} 18L-48 27Z`)
    fill(ctx, '#29427a', `M54 -34L${half} -27L${half - 7} 18L48 27Z`)
    line(
        ctx,
        '#0a1020',
        `M-54 -34L${-half} -27L${-half + 7} 18L-48 27M54 -34L${half} -27L${half - 7} 18L48 27`,
        1.2,
    )
    line(ctx, '#a77a62', `M-68 -14l-4 4l4 4M-63 -14l-4 4l4 4`, 1)
    line(ctx, '#7f9bd8', `M68 -14l4 4l-4 4M63 -14l4 4l-4 4`, 1)
    fill(ctx, '#17213e', 'M-54 -34H54L48 27H-48Z')
    line(ctx, '#3f5082', 'M-54 -34H54L48 27H-48Z', 1)
    rect(ctx, '#263358', -50, -31, 100, 6)
    for (let i = -4; i <= 4; i++) line(ctx, '#d2935680', `M${i * 11 - 1} -30l2.500 2l-2.500 2`, 0.9)
    rect(ctx, '#0a0f1f', -46, -22, 92, 43)
    fill(ctx, '#111930', 'M-48 27H48L36 34H-36Z')
    ctx.fillStyle = radial(ctx, 0, 6, 36, [
        [0, '#ff9a3a44'],
        [1, '#ff9a3a00'],
    ])
    ctx.fillRect(-36, -22, 72, 43)
    ctx.restore()
}

function scoreboard({ x, y }: Point, depth: number): Scoreboard {
    const { left, top, width, height } = SCREEN
    return {
        x: x + left,
        y: y + top,
        width,
        height,
        depth,
    }
}

function drawFace(ctx: Ctx, { x, y }: Point, { clock, urgent, over, sides }: ScoreFace) {
    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 0.9
    ctx.textAlign = 'center'
    for (const [i, { label, score, fill: progress }] of sides.entries()) {
        const at = i ? 31 : -31
        const [name, digits, bar] = SIDE_COLORS[i]!
        lettering(ctx, name!, label, at, -13, 6, 28)
        lettering(ctx, digits!, String(score), at, 1, 13, 28)
        rect(ctx, '#1d2745', at - 11, 17, 22, 2.2)
        rect(ctx, bar!, at - 11, 17, 22 * progress, 2.2)
    }
    lettering(
        ctx,
        urgent || over ? '#ff5a4e' : '#f5bb66',
        clock,
        0,
        15,
        clock.length > 5 ? 9 : 17,
        42,
    )
    if (over) line(ctx, '#ff4a40', 'M-45 -21H45V20H-45Z', 1.6)
    ctx.restore()
}

function lettering(
    ctx: Ctx,
    color: string,
    text: string,
    x: number,
    y: number,
    size: number,
    room: number,
) {
    ctx.font = `800 ${size}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`
    ctx.fillStyle = color
    ctx.fillText(text, x, y, room)
}

function paintCourtside(ctx: Ctx, w: number, y: number, rng: Rng) {
    ctx.save()
    ctx.globalAlpha = 0.8
    for (let x = 4; x < w; x += 14.4) {
        disc(ctx, '#33406a', x, y - 11 + rng() * 2, 3)
        ctx.fillStyle = '#2b365c'
        ctx.beginPath()
        ctx.roundRect(x - 5, y - 7, 10, 9, 3)
        ctx.fill()
    }
    ctx.restore()
}

function paintCourt(ctx: Ctx, w: number, h: number, rng: Rng) {
    const top = h * COURT
    const deep = h - top
    const x = w / 2
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, top, w, deep)
    ctx.clip()
    ctx.fillStyle = vGradient(ctx, top, h, [
        [0, '#453841'],
        [0.45, '#4a3839'],
        [1, '#352930'],
    ])
    ctx.fillRect(0, top, w, deep)
    for (let i = -34; i <= 34; i++)
        line(
            ctx,
            i % 4 ? '#533f3e' : '#3d3038',
            `M${x + i * w * 0.0235} ${top}L${x + i * w * 0.05} ${h}`,
            0.7,
        )
    ctx.globalAlpha = 0.25
    for (let i = 0; i < 90; i++) {
        const at = rng() * w
        line(ctx, '#2a2029', `M${at} ${top + rng() * deep}l${(at - x) * 0.02} 7`, 0.8)
    }
    ctx.globalAlpha = 0.34
    const paint = '#d3b290'
    line(
        ctx,
        paint,
        `M${w * 0.09} ${top + deep * 0.06}H${w * 0.91}L${w * 1.05} ${h - 8}H${-w * 0.05}ZM${x} ${top + deep * 0.06}V${h - 8}`,
        1.2,
    )
    ctx.beginPath()
    ctx.ellipse(x, top + deep * 0.44, w * 0.097, deep * 0.165, 0, 0, Math.PI * 2)
    ctx.stroke()
    for (const side of [1, -1]) {
        ctx.save()
        ctx.translate(x, top)
        ctx.scale((side * w) / 640, deep / 122)
        fill(ctx, '#2c3a64', 'M-272 32H-190L-198 66H-300Z')
        line(
            ctx,
            paint,
            'M-272 32H-190L-198 66H-300M-262 16H-210C-120 22 -120 90 -240 92H-316',
            1.2,
        )
        ctx.restore()
    }
    ctx.globalAlpha = 0.3
    disc(ctx, '#b0653a', x, top + deep * 0.44, 13)
    line(ctx, '#38212a', ballSeams(x, top + deep * 0.44, 13), 1.2)
    ctx.globalAlpha = 0.09
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = radial(ctx, x, top + deep * 0.35, w * 0.4, [
        [0, '#ffcf90'],
        [1, '#ffcf9000'],
    ])
    ctx.fillRect(0, top, w, deep)
    ctx.restore()
}

function paintBasket(ctx: Ctx, w: number, h: number, side: number) {
    ctx.save()
    ctx.translate(w / 2, h * COURT)
    ctx.scale(side, 1)
    ctx.globalAlpha = 0.62
    const x = -w * 0.42
    line(ctx, '#33426f', `M${x} 34L${x + 6} -40L${x + 35} -58`, 7)
    line(ctx, '#4d6096', `M${x - 2} 32L${x + 4} -40L${x + 34} -59`, 1.6)
    rect(ctx, '#6b7ba6', x + 34, -86, 5, 38)
    rect(ctx, '#b4c1de', x + 39, -84, 3, 36)
    line(ctx, '#e0743a', `M${x + 42} -56h17`, 2)
    line(
        ctx,
        '#9dabcc',
        `M${x + 43} -55l3 14M${x + 58} -55l-3 14M${x + 46} -55l8 14M${x + 55} -55l-8 14M${x + 44.5} -48h12`,
        0.7,
    )
    ctx.restore()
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
