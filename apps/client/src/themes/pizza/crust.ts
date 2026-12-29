import type { Rng } from '../../core/random'
import { shade, vGradient } from '../canvas'
import type { MapGrid } from '../types'
import { line, type Ctx } from './draw'
import { C } from './palette'
import { paintPies, type Pie } from './pies'
import { paintWalls } from './walls'

export function paintCrust(ctx: Ctx, map: MapGrid, pies: Pie[], rng: Rng) {
    paintWalls(ctx, map, pies, rng)
    paintPies(ctx, map, pies, rng)
    paintTeams(ctx, map)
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
