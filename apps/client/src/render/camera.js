import * as PIXI from 'pixi.js'
import { Map } from '../game/map'
import { Physics, PhysicsConstants } from '../game/physics'
import { canvasTexture } from './textures'

const MARGIN = 8
const MAX_DENSITY = 4

const view = { scale: 1, density: 1, offsetX: 0, offsetY: 0 }
const listeners = new Set()

let rendererRef = null
let worldRef = null
let hudRef = null
let backdropRef = null
let themeRef = null
let backdropSprite = null

export function initCamera({ renderer, world, hud, backdrop, theme }) {
    rendererRef = renderer
    worldRef = world
    hudRef = hud
    backdropRef = backdrop
    themeRef = theme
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

export function updateCamera() {}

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
    if (!backdropRef || !themeRef) return
    backdropSprite?.destroy(true)
    const canvas = themeRef.background(innerWidth, innerHeight, rendererRef.resolution)
    backdropSprite = new PIXI.Sprite(canvasTexture(canvas))
    backdropSprite.width = innerWidth
    backdropSprite.height = innerHeight
    backdropRef.addChild(backdropSprite)
}

function positionHud() {
    if (!hudRef) return
    hudRef.health.y = innerHeight - 50
    hudRef.armor.y = innerHeight - 80
    hudRef.weapon.x = innerWidth - 40
    hudRef.weapon.y = innerHeight - 50
    hudRef.ammo.x = innerWidth - 40
    hudRef.ammo.y = innerHeight - 80
    hudRef.netDebug.x = innerWidth - 20
    hudRef.netDebug.y = 20
}

function lerpAngle(a, b, t) {
    let diff = b - a
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    return a + diff * t
}
