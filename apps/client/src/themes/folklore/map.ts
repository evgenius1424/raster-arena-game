import { weatherRandom } from '../../render/random'
import { createArt, grain, rect } from '../canvas'
import { forEachSolid, paintContacts } from '../grid'
import { sceneryLayer } from '../scenery'
import type { BreezeArt, LiveMap, MapGrid } from '../types'
import { masonry } from './bricks'
import { landscape, paintBird } from './scenery'
import { binding, type Ctx } from './ornament'

export function bakeFolkloreMap(map: MapGrid, seed: number, density: number, live?: LiveMap) {
    const w = map.cols * map.tileW,
        h = map.rows * map.tileH
    const { canvas, ctx } = createArt(w, h, density)
    const sky = live && !live.scenery ? createArt(w, h, density) : undefined
    sceneryLayer(sky?.ctx ?? ctx, map, density, live, 0.48, (c) =>
        landscape(c, map, weatherRandom(seed ^ 716), density, live),
    )
    if (live) live.behindTiles = true
    const breeze: BreezeArt[] | undefined = live ? (live.breeze = []) : undefined
    paintBird(sky?.ctx ?? ctx, map, density, breeze)
    paintContacts(sky?.ctx ?? ctx, map)
    masonry(ctx, map, weatherRandom(seed ^ 144), density, breeze)
    binding(ctx, w, h)
    paintTeams(ctx, map)
    grain(ctx, 0, 0, w, h, 0.14, density, !!live)
    if (sky && live && breeze) {
        const dome = live.dome!
        breeze.unshift({
            kind: 'dome',
            canvas: dome.canvas,
            density,
            x: dome.x,
            y: dome.y - 20,
            pin: 20,
        })
        grain(sky.ctx, 0, 0, w, h, 0.14, density)
        cutSky(sky.ctx, breeze, density)
        ctx.globalCompositeOperation = 'destination-over'
        ctx.drawImage(sky.canvas, 0, 0, w, h)
        ctx.globalCompositeOperation = 'source-over'
    }
    return canvas
}

export function folkloreBackground(w: number, h: number, density: number) {
    const { canvas, ctx } = createArt(w, h, density)
    rect(ctx, '#110f1b', 0, 0, w, h)
    return canvas
}

// Leave windows in the baked sky for the breeze instead of drawing two full maps.
// Copy before clearing so overlapping sprigs share the same background.
function cutSky(sky: Ctx, breeze: BreezeArt[], density: number) {
    const patches: BreezeArt[] = []
    for (const piece of breeze) {
        if (piece.kind !== 'rowan' && piece.kind !== 'dome' && piece.kind !== 'breast') continue
        const bird = piece.kind === 'breast'
        const w = bird ? 136 : piece.canvas.width / density + 10
        const h = bird ? 96 : piece.canvas.height / density + 10
        const x = Math.floor(piece.x - (bird ? 90 : w / 2))
        const y = Math.floor(piece.y - (bird ? 36 : piece.pin + 5))
        const { canvas, ctx } = createArt(w, h, density)
        ctx.drawImage(sky.canvas, -x, -y, sky.canvas.width / density, sky.canvas.height / density)
        patches.push({ kind: 'sky', x: x + w / 2, y, pin: 0, canvas, density })
    }
    for (const { canvas, x, y } of patches) {
        const w = canvas.width / density
        sky.clearRect(x - w / 2 + 2, y + 2, w - 4, canvas.height / density - 4)
    }
    breeze.unshift(...patches)
}

function paintTeams(ctx: Ctx, map: MapGrid) {
    const { tileW: w, tileH: h } = map
    forEachSolid(map, (col, row) => {
        const team = map.team(col, row)
        if (team !== 'red' && team !== 'blue') return
        rect(ctx, team === 'red' ? '#cf3a42' : '#3a72e0', col * w, row * h + 3, w, h - 5)
        rect(ctx, team === 'red' ? '#ff9c9c' : '#93c2ff', col * w, row * h + 3, w, 2)
    })
}
