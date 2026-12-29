import type { Rng } from '../../core/random'
import { createArt, glow, disc, fill, rect, shade, vGradient, radial } from '../canvas'
import { surfaces } from '../grid'
import type { LiveMap, MapGrid } from '../types'
import { margherita, line, type Ctx } from './draw'
import { stamp, lemons, tricolore, alTaglio } from './inlay'
import { C } from './palette'

const clay = ['#ad593d', '#a85741', '#904437', '#ab5540', '#b46336', '#984d40']
export function paintCrust(ctx: Ctx, map: MapGrid, rng: Rng, density: number, live?: LiveMap) {
    const { tileW: w, tileH: h, cols, rows } = map
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            if (!map.solid(col, row)) continue
            const start = col
            while (col + 1 < cols && map.solid(col + 1, row)) col++
            const end = (col + 1) * w,
                y = row * h
            rect(ctx, '#673936', start * w, y, end - start * w, h)
            for (let x = start * w; x < end;) {
                const size = 25 + rng() * 54
                const length = end - x < size + 16 ? end - x : size
                brick(ctx, x, y, length, h, rng)
                x += length
            }
        }
    }
    let lastFlag = -3,
        lastPizza = -4,
        lastLemon = -4
    for (const { row, from, to } of surfaces(map).floors) {
        const x = from * w,
            y = row * h,
            span = (to - from + 1) * w
        ctx.save()
        ctx.translate(x, y)
        fill(ctx, '#733731', `M0 0H${span}v4L${span * 0.63} 4.7L2 4Z`)
        fill(ctx, '#dc8851', `M0 0H${span}l-1 2.8L${span * 0.69} 3.4L1 3Z`)
        line(ctx, '#ffca84', `M1 .5H${span - 1}`, 1)
        if (row < rows - 1 && span >= 32) {
            if (row - lastFlag >= 5 && map.team(to, row) === 'neutral') {
                tricolore(ctx, (to - from) * w)
                lastFlag = row
            } else if (row - lastPizza >= 3 && rng() < 0.62) {
                const width = Math.min(span, 50 + rng() * 42)
                alTaglio(ctx, rng() * (span - width), width, rng)
                lastPizza = row
            } else if (row - lastLemon >= 7 && rng() < 0.48) {
                lemons(ctx, Math.floor(rng() * (to - from + 1)) * w)
                lastLemon = row
            }
        }
        for (let a = rng() * 13; a < span - 4; a += 5 + rng() * 9) {
            const r = 0.2 + rng() ** 2 * 0.88
            disc(ctx, '#8a4329', a, 1.8, r)
            disc(ctx, '#572921', a, 1.6, r * 0.67)
        }
        for (let i = 8 + rng() * 32; i < span - 5; i += 28 + rng() * 54)
            line(ctx, '#874030', `M${i} 0l-1 3`, 1)
        ctx.restore()
    }
    let best = Infinity,
        ovenX = 0,
        ovenY = 0,
        size = 0
    const fits = (i: number, y: number) =>
        map.team(i, y) === 'neutral' &&
        map.team(i, y + 1) === 'neutral' &&
        map.solid(i, y) &&
        map.solid(i, y + 1)
    for (let y = 2; y < rows - 2; y++)
        for (let x = 1; x < cols - 1; x++) {
            if (!fits(x, y)) continue
            const wide = x + 1 < cols - 1 && fits(x + 1, y)
            const score =
                Math.abs(y / rows - 0.59) + Math.abs(x / cols - 0.29) * 0.65 + (wide ? 0 : 0.65)
            if (score < best) {
                best = score
                ovenX = x * w
                ovenY = y * h
                size = wide ? 2 * w : w
            }
        }
    if (size) {
        oven(ctx, ovenX, ovenY, size)
        if (live) live.oven = { x: ovenX + size / 2, y: ovenY + 19, art: flames(density) }
    }
    paintTeams(ctx, map)
}

function brick(ctx: Ctx, x: number, y: number, w: number, h: number, rng: Rng) {
    ctx.save()
    ctx.translate(x, y)
    const base = clay[Math.floor(rng() * clay.length)]!
    const chip = 1 + rng() * 3
    const path = `M.5 ${chip}L${chip} .5L${w * 0.65} ${rng()}L${w - 2} .6Q${w} 1 ${w - 0.5} 4L${w - 1} ${h - chip}L${w - chip} ${h - 1}L${w * 0.27} ${h - rng() * 1.5}L2 ${h - 1}L.4 ${h - 3}Z`
    ctx.fillStyle = vGradient(ctx, 0, h, [
        [0, shade(base, 0.1)],
        [0.48, base],
        [1, shade(base, -0.15)],
    ])
    ctx.fill(new Path2D(path))
    line(ctx, '#ffcc9366', `M1 ${chip + 1}L${chip} 1H${w * (0.2 + 0.65 * rng())}`, 0.7)
    ctx.clip(new Path2D(path))
    const glaze = ctx.createLinearGradient(0, 0, w, h)
    glaze.addColorStop(0, '#ffbe6936')
    glaze.addColorStop(0.4, '#ffb45c00')
    glaze.addColorStop(1, '#48262c36')
    ctx.fillStyle = glaze
    ctx.fillRect(0, 0, w, h)
    fill(ctx, '#47213038', `M0 ${h - 3}l${w * 0.3} 1L${w - 3} ${h - 2}L${w} 4V${h}H0Z`)
    if (rng() < 0.35) {
        const u = rng() * w
        fill(ctx, '#ffb5723b', `M${u} 0l-4 3 -6 .3 -1.5 2 -6 .3 -1 1 -11 1 -2 -8Z`)
    }
    for (let i = 0; i < w * 0.28; i++) {
        const a = rng() * w,
            b = rng() * h,
            r = 0.3 + rng() ** 4 * 1.6
        fill(
            ctx,
            i % 3 ? '#5c322937' : '#ffd69042',
            `M${a} ${b}l${r} ${-r}l${r * 2} ${r * 0.9}l${-r} ${r * 0.6}Z`,
        )
    }
    if (rng() < 0.24) fill(ctx, '#f1ae792b', `M0 0H${w * 0.67}l-6 2 -9 1 -2 2 -8 1 -5 5 -12 -1Z`)
    if (w > 35 && rng() < 0.09) stamp(ctx, 14 + rng() * (w - 28), 9)
    ctx.restore()
}
function flames(density: number) {
    const { canvas, ctx: c } = createArt(32, 18, density)
    glow(c, 16, 12, 14, '#ff9516', 0.72)
    fill(
        c,
        '#fa5c0c',
        'M5 18Q3 14 7 9L8 13Q13 8 11 4Q15 5 15 11C20 8 17 4 21 1Q20 5 23 9L24 13L27 8Q29 14 26 18Z',
    )
    fill(c, '#ffb912', 'M6 18L6 13L9 16Q13 13 13 8L15 13Q21 10 20 5Q24 10 22 15L26 12L25 18Z')
    fill(c, '#fff6b0', 'M9 18L13 13L15 16Q19 15 20 10L22 18Z')
    return { canvas, density, pivot: { x: 16, y: 18 } }
}

function oven(c: Ctx, x: number, y: number, width: number) {
    c.save()
    c.translate(x + width / 2, y + 2)
    const r = Math.min(23, width / 2 - 2)
    const arch = `M${-r} 26V21C${-r} -3 ${r} -3 ${r} 21V26Z`
    line(c, '#713323', arch, 4)
    line(c, '#ee9454', arch, 2.3)
    c.save()
    c.scale(r / 23, 1)
    line(c, '#218155', 'M-23 23V19Q-22 10 -12 5', 3.3)
    line(c, '#fff2cb', 'M-11 5Q0 1 11 5', 3.3)
    line(c, '#d33424', 'M12 5Q22 10 23 19V23', 3.3)
    c.restore()
    c.fillStyle = radial(c, 2, 23, r, [
        [0, '#ffba43'],
        [0.51, '#df4b12'],
        [0.83, '#782519'],
        [1, '#401f20'],
    ])
    c.fill(new Path2D(arch))
    fill(c, '#ffb32f', 'M-11 21C-13 15 -4 16 -6 12Q0 12 -1 17Q6 15 5 12Q11 13 8 17L11 14L10 22Z')
    fill(c, '#ffec93', 'M-6 21L-4 14L0 19L6 13L4 22Z')
    rect(c, '#48262a', -r, 23, r * 2, 4)
    rect(c, '#ef995b', -r - 1, 27, r * 2 + 2, 1.3)
    c.scale(1, 0.45)
    margherita(c, 0, 46, (r - 3) / 16)
    c.restore()
}
function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            const team = map.solid(col, row) && map.team(col, row)
            if (team !== 'red' && team !== 'blue') continue
            const color = team === 'red' ? C.teamRed : C.teamBlue
            ctx.save()
            ctx.translate(col * w, row * h)
            ctx.fillStyle = vGradient(ctx, 0, h, [
                [0, color],
                [1, shade(color, -0.4)],
            ])
            ctx.fillRect(0, 0, w, h)
            line(ctx, shade(color, 0.5), `M1 ${h - 2}V1.4H${w - 2}`, 0.8)
            line(ctx, shade(color, 0.6), 'M11 6.4Q16 3.6 21 6.4L16 14Z', 0.9)
            ctx.restore()
        }
}
