import { fill, radial, rect } from '../canvas'
import type { MapGrid, Point, ScoreFace, Scoreboard } from '../types'
import { line, type Ctx } from './draw'

export const BOARD = { width: 152, height: 70 }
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

export function paintScoreboard(ctx: Ctx, { x, y }: Point) {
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

export function scoreboard({ x, y }: Point, depth: number): Scoreboard {
    const { left, top, width, height } = SCREEN
    return {
        x: x + left,
        y: y + top,
        width,
        height,
        depth,
    }
}

export function buzzerScoreFace(ctx: Ctx, face: ScoreFace) {
    drawFace(ctx, { x: -SCREEN.left, y: -SCREEN.top }, face)
}

export function paintLastSecond(ctx: Ctx, spot: Point) {
    drawFace(ctx, spot, LAST_SECOND)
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

export function lettering(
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
