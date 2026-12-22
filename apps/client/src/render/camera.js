import * as PIXI from 'pixi.js'
import { Map } from '../game/map'
import { Physics, PhysicsConstants } from '../game/physics'
import { now as clockNow } from './clock'
import { visualRandom } from './random'
import { canvasTexture } from './textures'
import { layoutHUD } from './hud'
import { activeTheme as theme } from '../themes/active'

const MAX_SHAKE = 6
const MARGIN = 8
const MAX_DENSITY = 4
const FOLLOW_MS = 550
const FOLLOW_HEIGHT = 0.26
const FOLLOW_OVERSCROLL = 0.45

const SHAKE_DECAY = 0.86
const SHAKE_KEY = 'dev.shake'

const view = { scale: 1, density: 1, offsetX: 0, offsetY: 0 }
const follow = { on: false, x: null, y: null, last: 0 }
const tremor = { amount: 0, last: 0 }
const listeners = new Set()
let shakeEnabled = readShake()

let rendererRef = null
let worldRef = null
let hudRef = null
let backdropRef = null
let backdropArt = null

export function initCamera({ renderer, world, hud, backdrop }) {
    rendererRef = renderer
    worldRef = world
    hudRef = hud
    backdropRef = backdrop
}

export function setCameraHud(hud) {
    hudRef = hud
}

export function setCameraFollow(on) {
    follow.on = on
    follow.x = null
    recalcCamera()
}

export function onDensityChange(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
}

export function getView() {
    return view
}

export function recalcCamera() {
    if (!rendererRef || !worldRef) return
    rendererRef.resize(innerWidth, innerHeight)
    const mapW = Map.getCols() * PhysicsConstants.TILE_W
    const mapH = Map.getRows() * PhysicsConstants.TILE_H
    if (!mapW || !mapH) return

    view.scale = follow.on
        ? Math.max(innerWidth / mapW, innerHeight / mapH)
        : Math.min((innerWidth - MARGIN * 2) / mapW, (innerHeight - MARGIN * 2) / mapH)
    view.offsetX = Math.round((innerWidth - mapW * view.scale) / 2)
    view.offsetY = Math.round((innerHeight - mapH * view.scale) / 2)
    worldRef.scale.set(view.scale)
    worldRef.position.set(view.offsetX, view.offsetY)

    const density = Math.min(
        MAX_DENSITY,
        Math.max(1, Math.ceil(view.scale * rendererRef.resolution)),
    )
    if (density !== view.density) {
        view.density = density
        for (const fn of listeners) fn(density)
    }
    rebuildBackdrop(mapW, mapH)
    positionHud()
}

export function isShakeEnabled() {
    return shakeEnabled
}

export function setShakeEnabled(enabled) {
    shakeEnabled = enabled
    localStorage.setItem(SHAKE_KEY, enabled ? '1' : '0')
    if (!enabled) tremor.amount = 0
}

export function shake(amount) {
    if (shakeEnabled) tremor.amount = Math.min(MAX_SHAKE, Math.max(tremor.amount, amount))
}

export function updateCamera(player) {
    if (!worldRef) return
    const now = clockNow()
    if (follow.on && player) followPlayer(player, now)
    const dt = tremor.last ? Math.min(50, now - tremor.last) / 16.67 : 1
    tremor.last = now
    tremor.amount = tremor.amount < 0.05 ? 0 : tremor.amount * Math.pow(SHAKE_DECAY, dt)
    const a = tremor.amount
    worldRef.position.set(
        view.offsetX + (visualRandom() - 0.5) * 2 * a,
        view.offsetY + (visualRandom() - 0.5) * 2 * a,
    )
}

export function getRenderPosition(player) {
    const prevX = Number.isFinite(player.prevX) ? player.prevX : player.x
    const prevY = Number.isFinite(player.prevY) ? player.prevY : player.y
    const prevAim = Number.isFinite(player.prevAimAngle) ? player.prevAimAngle : player.aimAngle
    const alpha = Math.min(1, Math.max(0, Physics.getAlpha()))
    const renderX = prevX + (player.x - prevX) * alpha + (player.visualCorrectionX ?? 0)
    const renderY = prevY + (player.y - prevY) * alpha + (player.visualCorrectionY ?? 0)
    return {
        x: renderX,
        y: renderY,
        aimAngle: lerpAngle(prevAim, player.aimAngle, alpha),
    }
}

function followPlayer(player, now) {
    const target = getRenderPosition(player)
    const dt = Math.min(50, now - follow.last)
    follow.last = now
    if (follow.x === null) {
        follow.x = target.x
        follow.y = target.y
    } else if (!player.dead) {
        const k = 1 - Math.exp(-dt / FOLLOW_MS)
        follow.x += (target.x - follow.x) * k
        follow.y += (target.y - follow.y) * k
    }
    const mapW = Map.getCols() * PhysicsConstants.TILE_W * view.scale
    const mapH = Map.getRows() * PhysicsConstants.TILE_H * view.scale
    view.offsetX = pan(innerWidth / 2 - follow.x * view.scale, innerWidth - mapW)
    view.offsetY = pan(
        innerHeight * FOLLOW_HEIGHT - follow.y * view.scale,
        innerHeight * (1 - FOLLOW_OVERSCROLL) - mapH,
    )
}

function pan(offset, lowest) {
    return Math.min(0, Math.max(lowest, offset))
}

function rebuildBackdrop(mapW, mapH) {
    if (!backdropRef) return
    const geometry = backdropArt?.geometry
    backdropArt?.destroy(true)
    geometry?.destroy()
    const canvas = theme.background(innerWidth, innerHeight, rendererRef.resolution)
    const texture = canvasTexture(canvas)
    const w = innerWidth,
        h = innerHeight
    const x = view.offsetX,
        y = view.offsetY
    const pad = MAX_SHAKE + 2
    const right = x + Math.floor(mapW * view.scale) - pad
    const bottom = y + Math.floor(mapH * view.scale) - pad
    // Only the fixed view guarantees an opaque rectangle through every shake.
    if (follow.on || right <= x + pad || bottom <= y + pad) {
        backdropArt = new PIXI.Sprite(texture)
        backdropArt.width = w
        backdropArt.height = h
    } else {
        const positions = new Float32Array([
            0,
            0,
            w,
            0,
            w,
            h,
            0,
            h,
            x + pad,
            y + pad,
            right,
            y + pad,
            right,
            bottom,
            x + pad,
            bottom,
        ])
        const uvs = positions.map((v, i) => v / (i % 2 ? h : w))
        const indices = new Uint32Array([
            0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7,
        ])
        backdropArt = new PIXI.Mesh({
            texture,
            geometry: new PIXI.MeshGeometry({ positions, uvs, indices }),
        })
    }
    backdropRef.addChild(backdropArt)
}

function positionHud() {
    if (hudRef) layoutHUD(hudRef, innerWidth, innerHeight)
}

function lerpAngle(a, b, t) {
    let diff = b - a
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    return a + diff * t
}

function readShake() {
    const param = new URLSearchParams(location.search).get('shake')
    if (param !== null) return param !== '0'
    return localStorage.getItem(SHAKE_KEY) !== '0'
}
