import * as PIXI from 'pixi.js'
import { hypot } from '../core/math'
import { Map } from '../game/map'
import { Physics, PhysicsConstants } from '../game/physics'
import { now as clockNow } from './clock'
import { visualRandom } from './random'
import { canvasTexture } from './textures'
import { layoutHUD, type Hud } from './hud'
import { activeTheme as theme } from '../themes/active'
import type { Point, SolidGrid } from '../themes/types'
import type { Player } from '../game/player'
import { localStore } from '../core/storage'

const MARGIN = 8
const MAX_DENSITY = 4
const SCREENFUL = { width: 720, height: 540 }
const MENU_FOLLOW = { ms: 550, height: 0.26, below: 0.45, slackX: 0, slackY: 0, fallView: 0 }
const PLAY_FOLLOW = { ms: 110, height: 0.5, below: 0.12, slackX: 18, slackY: 34, fallView: 130 }
const FALL_SPEED = { from: 3, full: 5 }
const FALL_VIEW_MS = 260
const CUT_DISTANCE = 120

const SHAKE_DECAY = 0.86
const SHAKE_KEY = 'dev.shake'

export interface RenderPosition extends Point {
    aimAngle: number
}

interface CameraStage {
    renderer: PIXI.WebGLRenderer
    world: PIXI.Container
    hud: Hud
    backdrop: PIXI.Container
}

type Shot = Point & { zoom: number; below: number }
type SizedGrid = Pick<SolidGrid, 'cols' | 'rows'>

const view = { scale: 1, density: 1, offsetX: 0, offsetY: 0 }
const follow = {
    menu: false,
    placed: false,
    x: 0.5,
    y: 0.5,
    seenX: 0.5,
    seenY: 0.5,
    fall: 0.5,
    last: 0.5,
}
const drawn: RenderPosition = { x: 0.5, y: 0.5, aimAngle: 0.5 }
const tremor = { amount: 0.5, last: 0.5 }
tremor.amount = 0
const listeners = new Set<(density: number) => void>()
let shot: Shot | null = null
let shakeEnabled = readShake()
let largeMap = false

let rendererRef: PIXI.WebGLRenderer
let worldRef: PIXI.Container | null = null
let hudRef: Hud | null = null
let backdropRef: PIXI.Container | null = null
let backdropSprite: PIXI.Sprite | null = null

export function initCamera({ renderer, world, hud, backdrop }: CameraStage) {
    rendererRef = renderer
    worldRef = world
    hudRef = hud
    backdropRef = backdrop
}

export function setCameraHud(hud: Hud) {
    hudRef = hud
}

export function setCameraFollow(on: boolean) {
    follow.menu = on
    follow.placed = false
    recalcCamera()
}

export function onDensityChange(fn: (density: number) => void) {
    listeners.add(fn)
    return () => listeners.delete(fn)
}

export function isLargeMap(grid?: SizedGrid) {
    return isLarge(...mapSize(grid))
}

export function mapDensity(grid: SizedGrid) {
    return densityAt(mapScale(...mapSize(grid)))
}

export function getView() {
    return view
}

export function recalcCamera() {
    if (!rendererRef || !worldRef) return
    rendererRef.resize(innerWidth, innerHeight)
    const [mapW, mapH] = mapSize()
    if (!mapW || !mapH) return

    largeMap = isLarge(mapW, mapH)
    view.scale = mapScale(mapW, mapH)
    view.offsetX = Math.round((innerWidth - mapW * view.scale) / 2)
    view.offsetY = Math.round((innerHeight - mapH * view.scale) / 2)
    worldRef.scale.set(view.scale)
    worldRef.position.set(view.offsetX, view.offsetY)

    const density = densityAt(view.scale)
    if (density !== view.density) {
        view.density = density
        for (const fn of listeners) fn(density)
    }
    rebuildBackdrop()
    positionHud()
}

export function setShot(next: Shot | null) {
    shot = next
    if (!shot) worldRef?.scale.set(view.scale)
}

export function isShakeEnabled() {
    return shakeEnabled
}

export function setShakeEnabled(enabled: boolean) {
    shakeEnabled = enabled
    localStore.setItem(SHAKE_KEY, enabled ? '1' : '0')
    if (!enabled) tremor.amount = 0
}

export function shake(amount: number) {
    if (shakeEnabled) tremor.amount = Math.min(6, Math.max(tremor.amount, amount))
}

export function updateCamera(player: Player) {
    if (!worldRef) return
    const now = clockNow()
    if (player && (follow.menu || largeMap)) followPlayer(player, now)
    const dt = tremor.last ? Math.min(50, now - tremor.last) / 16.67 : 1
    tremor.last = now
    tremor.amount = tremor.amount < 0.05 ? 0 : tremor.amount * Math.pow(SHAKE_DECAY, dt)
    const a = tremor.amount
    if (shot) return frameShot(shot, a)
    worldRef.position.set(
        view.offsetX + (visualRandom() - 0.5) * 2 * a,
        view.offsetY + (visualRandom() - 0.5) * 2 * a,
    )
}

// Returns one shared object, valid until the next call.
export function getRenderPosition(player: Player): RenderPosition {
    const prevX = Number.isFinite(player.prevX) ? player.prevX : player.x
    const prevY = Number.isFinite(player.prevY) ? player.prevY : player.y
    const prevAim = Number.isFinite(player.prevAimAngle) ? player.prevAimAngle : player.aimAngle
    const alpha = Math.min(1, Math.max(0, Physics.getAlpha()))
    drawn.x = prevX + (player.x - prevX) * alpha + (player.visualCorrectionX ?? 0)
    drawn.y = prevY + (player.y - prevY) * alpha + (player.visualCorrectionY ?? 0)
    drawn.aimAngle = lerpAngle(prevAim, player.aimAngle, alpha)
    return drawn
}

// `below` keeps that many pixels at the bottom free for the caption.
function frameShot({ x, y, zoom, below }: Shot, tremble: number) {
    const [mapW, mapH] = mapSize()
    const scale = view.scale * zoom
    worldRef!.scale.set(scale)
    worldRef!.position.set(
        pan(innerWidth / 2 - x * scale, innerWidth - mapW * scale) +
            (visualRandom() - 0.5) * 2 * tremble,
        pan((innerHeight - below) / 2 - y * scale, innerHeight - below - mapH * scale) +
            (visualRandom() - 0.5) * 2 * tremble,
    )
}

function followPlayer(player: Player, now: number) {
    const { ms, height, below, slackX, slackY, fallView } = follow.menu ? MENU_FOLLOW : PLAY_FOLLOW
    const target = getRenderPosition(player)
    const dt = Math.min(50, now - follow.last)
    const moved = hypot(target.x - follow.seenX, target.y - follow.seenY)
    follow.last = now
    follow.seenX = target.x
    follow.seenY = target.y
    if (!follow.placed || (moved > CUT_DISTANCE && !player.dead)) {
        follow.placed = true
        follow.x = target.x
        follow.y = target.y
        follow.fall = 0
    } else if (!player.dead) {
        const k = 1 - Math.exp(-dt / ms)
        follow.x += beyond(target.x - follow.x, slackX) * k
        follow.y += beyond(target.y - follow.y, slackY) * k
        const { from, full } = FALL_SPEED
        const falling = clamp((player.velocityY - from) / (full - from), 0, 1)
        follow.fall += (falling * fallView - follow.fall) * (1 - Math.exp(-dt / FALL_VIEW_MS))
    }
    const mapW = Map.getCols() * PhysicsConstants.TILE_W
    const mapH = Map.getRows() * PhysicsConstants.TILE_H
    view.offsetX = pan(innerWidth / 2 - follow.x * view.scale, innerWidth - mapW * view.scale)
    view.offsetY = pan(
        innerHeight * height - (follow.y + follow.fall) * view.scale,
        innerHeight * (1 - below) - mapH * view.scale,
    )
}

function mapSize(
    { cols, rows }: SizedGrid = { cols: Map.getCols(), rows: Map.getRows() },
): [number, number] {
    return [cols * PhysicsConstants.TILE_W, rows * PhysicsConstants.TILE_H]
}

function mapScale(mapW: number, mapH: number) {
    if (follow.menu) return Math.max(innerWidth / mapW, innerHeight / mapH)
    if (isLarge(mapW, mapH))
        return Math.min(innerWidth / SCREENFUL.width, innerHeight / SCREENFUL.height)
    return Math.min((innerWidth - MARGIN * 2) / mapW, (innerHeight - MARGIN * 2) / mapH)
}

function isLarge(mapW: number, mapH: number) {
    return mapW > SCREENFUL.width || mapH > SCREENFUL.height
}

function densityAt(scale: number) {
    return Math.min(MAX_DENSITY, Math.max(1, Math.ceil(scale * rendererRef.resolution)))
}

function pan(offset: number, lowest: number) {
    return lowest > 0 ? lowest / 2 : clamp(offset, lowest, 0)
}

function beyond(distance: number, slack: number) {
    return Math.sign(distance) * Math.max(0, Math.abs(distance) - slack)
}

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value))
}

function rebuildBackdrop() {
    if (!backdropRef) return
    backdropSprite?.destroy(true)
    backdropSprite = null
    if (theme.solidBackdrop) return
    const canvas = theme.background(innerWidth, innerHeight, rendererRef.resolution)
    backdropSprite = new PIXI.Sprite(canvasTexture(canvas))
    backdropSprite.width = innerWidth
    backdropSprite.height = innerHeight
    backdropRef.addChild(backdropSprite)
}

function positionHud() {
    if (hudRef) layoutHUD(hudRef, innerWidth, innerHeight)
}

function lerpAngle(a: number, b: number, t: number) {
    let diff = b - a
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    return a + diff * t
}

function readShake() {
    const param = new URLSearchParams(location.search).get('shake')
    if (param !== null) return param !== '0'
    const saved = localStore.getItem(SHAKE_KEY)
    if (saved !== null) return saved !== '0'
    return !matchMedia('(prefers-reduced-motion: reduce)').matches
}
