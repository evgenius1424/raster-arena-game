import * as PIXI from 'pixi.js'
import { Map } from '../game/map'
import { Physics, PhysicsConstants } from '../game/physics'
import { now as clockNow } from './clock'
import { visualRandom } from './random'
import { canvasTexture } from './textures'
import { layoutHUD } from './hud'
import { activeTheme as theme } from '../themes/active'

const MARGIN = 8
const MAX_DENSITY = 4

const SHAKE_DECAY = 0.86
const SHAKE_KEY = 'dev.shake'

const view = { scale: 1, density: 1, offsetX: 0, offsetY: 0 }
const tremor = { amount: 0, last: 0 }
const listeners = new Set()
let shakeEnabled = readShake()

let rendererRef = null
let worldRef = null
let hudRef = null
let backdropRef = null
let backdropSprite = null

export function initCamera({ renderer, world, hud, backdrop }) {
    rendererRef = renderer
    worldRef = world
    hudRef = hud
    backdropRef = backdrop
}

export function setCameraHud(hud) {
    hudRef = hud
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

    view.scale = Math.min((innerWidth - MARGIN * 2) / mapW, (innerHeight - MARGIN * 2) / mapH)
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
    rebuildBackdrop()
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
    if (shakeEnabled) tremor.amount = Math.min(6, Math.max(tremor.amount, amount))
}

export function updateCamera() {
    if (!worldRef) return
    const now = clockNow()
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

function rebuildBackdrop() {
    if (!backdropRef) return
    backdropSprite?.destroy(true)
    const canvas = theme.background(innerWidth, innerHeight, rendererRef.resolution)
    backdropSprite = new PIXI.Sprite(canvasTexture(canvas))
    backdropSprite.width = innerWidth
    backdropSprite.height = innerHeight
    backdropRef.addChild(backdropSprite)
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
