import { Sprite } from 'pixi.js'
import { shadows, theme } from './app'
import { quality } from './quality'
import { canvasTexture } from './textures'
import { clipSpan, FADE_HEIGHT, findSurface } from './surface'
import type { SolidGrid } from '../themes/types'
import type { Rig } from './rig'
import type { Run } from '../themes/grid'

const soft = gradient(0.32)
const dense = gradient(0.78)
// Most of the ellipse falls on the platform's face, where the feet don't hide it.
const RISE = 0.3

export interface Shadow {
    ambient: Sprite
    core: Sprite
    left: number
    right: number
}

let grid: SolidGrid | undefined

export function setShadowGrid(map: SolidGrid) {
    grid = map
}

export function attachShadow(rig: Rig) {
    const ambient = new Sprite(soft)
    const core = new Sprite(dense)
    ambient.visible = core.visible = false
    shadows.addChild(ambient, core)
    rig.shadow = { ambient, core, left: 0, right: 0 }
}

export function removeShadow(rig: Rig) {
    rig.shadow?.ambient.destroy()
    rig.shadow?.core.destroy()
}

export function hideShadow(rig: Rig) {
    const shadow = rig.shadow
    if (shadow) shadow.ambient.visible = shadow.core.visible = false
}

export function updateShadow(rig: Rig) {
    const mode = quality.fx.shadows
    const { last, shadow } = rig
    if (!mode || !grid || !shadow || !rig.root.visible || last?.dead) return hideShadow(rig)
    const simple = mode === 'simple'
    if (simple && !last?.grounded) return hideShadow(rig)
    const { hipY, thigh, shin } = theme.sizes
    const { x, y } = rig.root
    const feet = y + hipY + thigh + shin
    const run = rig.surface === undefined ? findSurface(grid, x, feet) : rig.surface
    if (!run) return hideShadow(rig)
    const top = run.row * grid.tileH
    const height = Math.max(0, top - feet)
    if (simple) {
        if (height > 1) return hideShadow(rig)
        shadow.ambient.visible = false
        place(shadow, shadow.core, run, x, top, 15, 8, 0.6)
        return
    }
    const lift = height / FADE_HEIGHT
    const impact = last?.grounded ? rig.impact / 3 : 0
    const spread =
        4 * rig.stance + 3 * rig.walk * Math.abs(Math.cos(rig.phase * Math.PI * 2)) + 4 * impact
    place(
        shadow,
        shadow.ambient,
        run,
        x,
        top,
        20 + spread + 10 * lift,
        13 + 5 * lift - impact,
        0.55 * (1 - lift),
    )
    if (height >= 14) shadow.core.visible = false
    else
        place(
            shadow,
            shadow.core,
            run,
            x,
            top,
            14 + spread + 4 * lift,
            7 - impact,
            (0.68 + 0.25 * impact) * (1 - height / 14),
        )
}

function place(
    shadow: Shadow,
    sprite: Sprite,
    run: Run,
    x: number,
    y: number,
    radius: number,
    h: number,
    alpha: number,
) {
    clipSpan(shadow, run, grid!.tileW, x, radius)
    const width = shadow.right - shadow.left
    if (width <= 0) {
        sprite.visible = false
        return
    }
    sprite.position.set(shadow.left, y - h * RISE)
    sprite.scale.set(width / 64, h / 64)
    sprite.alpha = alpha
    sprite.visible = true
}

function gradient(mid: number) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')!
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#03020a')
    g.addColorStop(0.45, `rgba(3,2,10,${mid})`)
    g.addColorStop(1, 'rgba(3,2,10,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    return canvasTexture(canvas)
}
