import { shadows, theme } from './app'
import { FRAMES } from './fx'
import { pen } from './quads'
import { quality } from './quality'
import { clipSpan, FADE_HEIGHT, findSurface, type Span } from './surface'
import type { Frame } from './atlas'
import type { SolidGrid } from '../themes/types'
import type { Rig } from './rig'
import type { Run } from '../themes/grid'

// Most of the ellipse falls on the platform's face, where the feet don't hide it.
const RISE = 0.3

const span: Span = { left: 0.5, right: 0.5 }
let grid: SolidGrid | undefined

export function setShadowGrid(map: SolidGrid) {
    grid = map
}

export function drawShadow(rig: Rig) {
    const mode = quality.fx.shadows
    const { last } = rig
    if (!mode || !grid || last?.dead) return
    const simple = mode === 'simple'
    if (simple && !last?.grounded) return
    const { hipY, thigh, shin } = theme.sizes
    const { x, y } = rig.pose
    const feet = y + hipY + thigh + shin
    const run = rig.surface === undefined ? findSurface(grid, x, feet) : rig.surface
    if (!run) return
    const top = run.row * grid.tileH
    const height = Math.max(0, top - feet)
    if (simple) {
        if (height > 1) return
        place(FRAMES.dense, run, x, top, 15, 8, 0.6)
        return
    }
    const lift = height / FADE_HEIGHT
    const impact = last?.grounded ? rig.impact / 3 : 0
    const spread =
        4 * rig.stance + 3 * rig.walk * Math.abs(Math.cos(rig.phase * Math.PI * 2)) + 4 * impact
    const ambient = 0.55 * (1 - lift)
    place(FRAMES.soft, run, x, top, 20 + spread + 10 * lift, 13 + 5 * lift - impact, ambient)
    if (height >= 14) return
    const core = (0.68 + 0.25 * impact) * (1 - height / 14)
    place(FRAMES.dense, run, x, top, 14 + spread + 4 * lift, 7 - impact, core)
}

function place(
    frame: Frame,
    run: Run,
    x: number,
    y: number,
    radius: number,
    height: number,
    alpha: number,
) {
    clipSpan(span, run, grid!.tileW, x, radius)
    pen.width = span.right - span.left
    if (pen.width <= 0) return
    pen.x = span.left
    pen.y = y - height * RISE
    pen.height = height
    pen.anchorX = pen.anchorY = 0
    pen.rotation = 0
    pen.alpha = alpha
    shadows.quad(frame, 0xffffff, false)
}
