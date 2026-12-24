import { Mesh, MeshGeometry, Sprite, type WebGLRenderer } from 'pixi.js'
import { fxLight } from './app'
import { now } from './clock'
import { quality, PROFILES } from './quality'
import { canvasTexture } from './textures'
import { FX } from './fx'
import {
    RAYS,
    createLights,
    beginLights,
    castLight,
    illuminate,
    lightShape,
    muzzleBackoff,
    visible,
    type LightFace,
    type LightPool,
    type LightSlot,
} from './lighting'
import type { Rig } from './rig'
import type { LightStyle, SolidGrid } from '../themes/types'
import type { Player } from '../game/player'

const texture = falloff()
type LitFace = LightFace & { sprite: Sprite }
type LitSlot = LightSlot & { glow: Glow }
type Glow = ReturnType<typeof createGlow>

let pool: LightPool<LitSlot, LitFace> | undefined
const rigs = new Array<Rig>(16)
let count = 0

export function prepareLight(renderer: WebGLRenderer) {
    renderer.texture.bind(texture)
}

export function setLightGrid(grid: SolidGrid) {
    if (pool) {
        for (const f of pool.faces) f.sprite.destroy()
        for (const s of pool.slots) s.glow.destroy()
    }
    pool = createLights(grid, PROFILES.ultra.maxLights) as LightPool<LitSlot, LitFace>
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
    for (const s of pool.slots) fxLight.addChild((s.glow = createGlow()))
}

export function startLights(player?: Player) {
    count = 0
    if (!pool) return
    const cap = quality.fx.lights ? quality.maxLights : 0
    if (!cap && !pool.cap) return
    beginLights(pool, cap, player?.x ?? 0, player?.y ?? 0, now())
    if (!cap) {
        for (const f of pool.faces) {
            f.alpha = 0
            f.sprite.visible = false
        }
        for (const s of pool.slots) s.glow.visible = false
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
    if (!slot) return
    const { glow } = slot
    const { positions, uvs } = glow.geometry
    lightShape(pool.grid, x, y, style.radius, positions, uvs)
    glow.geometry.getBuffer('aPosition').update()
    glow.geometry.getBuffer('aUV').update()
    glow.position.set(x, y)
    glow.tint = color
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
    for (let i = 0; i < pool.faces.length; i++) {
        const f = pool.faces[i]
        const s = f.sprite
        s.visible = f.alpha > 0.004
        if (!s.visible) continue
        s.alpha = f.alpha
        s.tint = f.color
    }
    for (let i = 0; i < pool.slots.length; i++) {
        const s = pool.slots[i]
        s.glow.visible = s.owner === null && s.power > 0.004
        s.glow.alpha = s.power
    }
}

function lightRig(pool: LightPool, rig: Rig) {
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

function createGlow() {
    const indices = new Uint32Array(RAYS * 3)
    for (let i = 0; i < RAYS; i++) indices.set([0, i + 1, ((i + 1) % RAYS) + 1], i * 3)
    const size = (RAYS + 1) * 2
    const geometry = new MeshGeometry({
        positions: new Float32Array(size),
        uvs: new Float32Array(size),
        indices,
    })
    const glow = new Mesh({ geometry, texture: FX.glow })
    glow.blendMode = 'add'
    glow.visible = false
    return glow
}

function falloff() {
    const canvas = document.createElement('canvas')
    canvas.width = 8
    canvas.height = 32
    const ctx = canvas.getContext('2d')!
    const g = ctx.createLinearGradient(0, 0, 0, 32)
    g.addColorStop(0, 'white')
    g.addColorStop(0.22, 'rgba(255,255,255,0.65)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 8, 32)
    return canvasTexture(canvas)
}
