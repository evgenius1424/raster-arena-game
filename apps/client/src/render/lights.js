import { Sprite } from 'pixi.js'
import { fxLight } from './app'
import { now } from './clock'
import { quality, PROFILES } from './quality'
import { canvasTexture } from './textures'
import { createLights, beginLights, castLight, illuminate, visible } from './lighting'

const texture = falloff()
let pool
const rigs = new Array(16)
let count = 0

export function setLightGrid(grid) {
    if (pool) for (const f of pool.faces) f.sprite.destroy()
    pool = createLights(grid, PROFILES.ultra.maxLights)
    for (const f of pool.faces) {
        const s = (f.sprite = new Sprite(texture))
        s.anchor.set(0.5, 0)
        s.position.set(f.x, f.y)
        s.rotation = Math.atan2(f.nx, -f.ny)
        s.width = f.length
        s.height = f.depth
        s.blendMode = 'add'
        s.visible = false
        fxLight.addChild(s)
    }
}

export function startLights(player) {
    count = 0
    if (!pool) return
    const cap = quality.fx.lights ? quality.maxLights : 0
    if (!cap && !pool.cap) return
    beginLights(pool, cap, player?.x ?? 0, player?.y ?? 0, now())
    if (!cap)
        for (const f of pool.faces) {
            f.alpha = 0
            f.sprite.visible = false
        }
}

export function flash(x, y, color, style, importance) {
    if (pool && quality.fx.lights) castLight(pool, x, y, color, style, now(), importance)
}

export function registerRim(rig) {
    if (pool?.cap && count < rigs.length) rigs[count++] = rig
}

export function trackLight(id, x, y, color, style) {
    if (pool?.cap) castLight(pool, x, y, color, style, now(), 1, id)
}

export function drawLights() {
    if (!pool?.cap) return
    illuminate(pool, now())
    for (let i = 0; i < count; i++) lightRig(rigs[i])
    for (let i = 0; i < pool.faces.length; i++) {
        const f = pool.faces[i]
        const s = f.sprite
        s.visible = f.alpha > 0.004
        if (!s.visible) continue
        s.alpha = f.alpha
        s.tint = f.color
    }
}

function lightRig(rig) {
    const { head, root, rim, body } = rig
    const x = root.x + body.scale.x * head.x,
        y = root.y + head.y
    let best = 0.07
    for (let i = 0; i < pool.cap; i++) {
        const s = pool.slots[i]
        if (s.power <= best) continue
        const dx = s.x - x,
            dy = s.y - y
        const a = s.power * (1 - (dx * dx + dy * dy) / (s.style.radius * s.style.radius))
        if (a <= best || !visible(pool.grid, s.x, s.y, x, y)) continue
        best = a
        const side = (dx < 0 ? -1 : 1) * body.scale.x
        rim.texture = texture
        rim.visible = true
        rim.anchor.set(0.5, 0)
        rim.rotation = (side * Math.PI) / 2
        rim.position.set(head.x + side * 5, head.y - 3)
        rim.scale.set(0.87, 0.12)
        rim.tint = s.color
        rim.alpha = Math.min(0.55, (a - 0.07) * 1.6)
    }
}

function falloff() {
    const canvas = document.createElement('canvas')
    canvas.width = 8
    canvas.height = 32
    const ctx = canvas.getContext('2d')
    const g = ctx.createLinearGradient(0, 0, 0, 32)
    g.addColorStop(0, 'white')
    g.addColorStop(0.22, 'rgba(255,255,255,0.65)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 8, 32)
    return canvasTexture(canvas)
}
