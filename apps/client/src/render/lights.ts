import { fxLight } from './app'
import { now } from './clock'
import { quality, PROFILES } from './quality'
import { FRAMES, FX } from './fx'
import { pen } from './quads'
import {
    RAYS,
    createLights,
    beginLights,
    castLight,
    illuminate,
    lightShape,
    muzzleBackoff,
    visible,
    type LightPool,
    type LightSlot,
} from './lighting'
import type { Rig } from './rig'
import type { LightStyle, SolidGrid } from '../themes/types'
import type { Player } from '../game/player'

interface LitSlot extends LightSlot {
    points: Float32Array
    uvs: Float32Array
}

let pool: LightPool<LitSlot> | undefined
const rigs = new Array<Rig>(16)
const eye = { x: 0.5, y: 0.5 }
let count = 0

export function setLightGrid(grid: SolidGrid) {
    pool = createLights(grid, PROFILES.ultra.maxLights) as LightPool<LitSlot>
    const size = (RAYS + 1) * 2
    for (const s of pool.slots) {
        s.points = new Float32Array(size)
        s.uvs = new Float32Array(size)
    }
    fxLight.clear()
}

export function startLights(player?: Player) {
    count = 0
    if (!pool) return
    const cap = quality.fx.lights ? quality.maxLights : 0
    if (!cap && !pool.cap) return
    beginLights(pool, cap, player?.x ?? 0, player?.y ?? 0, now())
    if (!cap) {
        for (const f of pool.faces) f.alpha = 0
        fxLight.clear()
    }
}

export function flash(
    x: number,
    y: number,
    color: number,
    style: LightStyle,
    importance: number,
    angle = 0,
) {
    if (!pool || !quality.fx.lights) return
    const back = muzzleBackoff(pool.grid, x, y, angle)
    x -= Math.cos(angle) * back
    y -= Math.sin(angle) * back
    const slot = castLight(pool, x, y, color, style, now(), importance)
    if (slot) lightShape(pool.grid, x, y, style.radius, slot.points, slot.uvs)
}

export function registerRim(rig: Rig) {
    if (pool?.cap && count < rigs.length) rigs[count++] = rig
}

export function trackLight(id: number, x: number, y: number, color: number, style: LightStyle) {
    if (pool?.cap) castLight(pool, x, y, color, style, now(), 1, id)
}

export function activeLights() {
    return pool
}

export function drawLights() {
    if (!pool?.cap) return
    illuminate(pool, now())
    for (let i = 0; i < count; i++) lightRig(pool, rigs[i])
    fxLight.clear()
    pen.anchorX = 0.5
    pen.anchorY = 0
    for (let i = 0; i < pool.faces.length; i++) {
        const f = pool.faces[i]
        if (f.alpha <= 0.004) continue
        pen.x = f.x
        pen.y = f.y
        pen.width = f.length
        pen.height = f.depth
        pen.rotation = f.turn
        pen.alpha = f.alpha
        fxLight.quad(FRAMES.falloff, f.color, true)
    }
    for (let i = 0; i < pool.slots.length; i++) {
        const s = pool.slots[i]
        if (s.owner !== null || s.power <= 0.004) continue
        pen.x = s.x
        pen.y = s.y
        pen.alpha = s.power
        fxLight.fan(FRAMES.glow, s.color, s.points, s.uvs)
    }
    fxLight.upload()
}

function lightRig(pool: LightPool, rig: Rig) {
    const { head, root, rim, body } = rig
    const x = (eye.x = root.x + body.scale.x * head.x),
        y = (eye.y = root.y + head.y)
    let best = 0.07
    for (let i = 0; i < pool.cap; i++) {
        const s = pool.slots[i]
        if (s.power <= best) continue
        const dx = s.x - x,
            dy = s.y - y
        const a = s.power * (1 - (dx * dx + dy * dy) / (s.style.radius * s.style.radius))
        if (a <= best || !visible(pool.grid, s, eye)) continue
        best = a
        const side = (dx < 0 ? -1 : 1) * body.scale.x
        rim.texture = FX.falloff
        rim.visible = true
        rim.anchor.set(0.5, 0)
        rim.rotation = (side * Math.PI) / 2
        rim.position.set(head.x + side * 5, head.y - 3)
        rim.scale.set(0.87, 0.12)
        rim.tint = s.color
        rim.alpha = Math.min(0.55, (a - 0.07) * 1.6)
    }
}
