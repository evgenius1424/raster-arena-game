import * as PIXI from 'pixi.js'
import { Map } from '../game/map'
import { Physics, PhysicsConstants } from '../game/physics'
import { createPixelPipeline } from './pipeline'

const SMOOTH_HALF_LIFE_MS = 70
const LOOK_AHEAD = 40
const SNAP_DISTANCE = 220

const camera = { x: 0, y: 0, initialized: false, lastTime: 0 }

let pipeline = null
let rendererRef = null
let worldRef = null
let hudRef = null
let farSprite = null
let parallax = 0.35

export function initCamera({ renderer, stage, worldRoot, world, hud }) {
    rendererRef = renderer
    worldRef = world
    hudRef = hud
    pipeline = createPixelPipeline(renderer, stage, worldRoot)
}

export function setFarBackground(layer, texture, factor) {
    farSprite?.destroy()
    farSprite = new PIXI.TilingSprite({ texture, width: 1, height: 1 })
    parallax = factor
    layer.addChild(farSprite)
    recalcCamera()
}

export function recalcCamera() {
    if (!pipeline || !hudRef) return
    rendererRef.resize(innerWidth, innerHeight)
    pipeline.resize()
    if (farSprite) {
        farSprite.width = pipeline.state.target.width
        farSprite.height = pipeline.state.target.height
    }
    positionHud()
}

export function updateCamera(player) {
    if (!pipeline || !worldRef) return
    const { viewW, viewH } = pipeline.state
    const target = cameraTarget(player)
    const now = performance.now()
    const dt = camera.lastTime ? now - camera.lastTime : 16
    camera.lastTime = now

    const far = Math.hypot(target.x - camera.x, target.y - camera.y) > SNAP_DISTANCE
    if (!camera.initialized || far) {
        camera.x = target.x
        camera.y = target.y
        camera.initialized = true
    } else {
        const k = 1 - Math.pow(0.5, dt / SMOOTH_HALF_LIFE_MS)
        camera.x += (target.x - camera.x) * k
        camera.y += (target.y - camera.y) * k
    }

    const mapW = Map.getCols() * PhysicsConstants.TILE_W
    const mapH = Map.getRows() * PhysicsConstants.TILE_H
    const left = axisStart(camera.x, viewW, mapW)
    const top = axisStart(camera.y, viewH, mapH)

    if (farSprite) {
        farSprite.tilePosition.x = -Math.round(left * parallax)
        farSprite.tilePosition.y = -Math.round(top * parallax)
    }
    pipeline.render(worldRef, left, top)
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

export function getViewInfo() {
    return pipeline ? { ...pipeline.state, camX: camera.x, camY: camera.y } : null
}

function cameraTarget(player) {
    const { x, y, aimAngle } = getRenderPosition(player)
    if (player.dead) return { x, y }
    return { x: x + Math.cos(aimAngle) * LOOK_AHEAD, y: y + Math.sin(aimAngle) * LOOK_AHEAD * 0.6 }
}

function axisStart(center, view, size) {
    if (size <= view) return (size - view) / 2
    return Math.min(Math.max(center - view / 2, 0), size - view)
}

function positionHud() {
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
