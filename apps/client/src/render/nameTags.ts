import * as PIXI from 'pixi.js'
import { Settings } from '../core/settings'
import { Match } from '../game/match'
import { PhysicsConstants } from '../game/physics'
import { renderer, theme, world } from './app'
import { getRenderPosition, getView } from './camera'
import { now } from './clock'
import type { Remote } from './sprites'
import { canvasTexture } from './textures'
import type { Player } from '../game/player'

const FONT = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const FONT_SIZE = { base: 9, perScale: 3, min: 13, max: 18 }
const INK = '#0a0d16'
const PLATE_SHADE = 'rgba(5, 7, 13, 0.34)'
const HEAD_ROOM = 6
const EDGE = 4
const STACK_GAP = 2
const SWAP_DISTANCE = 6
const LIFT_MS = 70

export const nameTags = new PIXI.Container()

type Plate = string | number | null

interface Tag {
    sprite: PIXI.Sprite
    name: string
    plate: Plate
    ringed: boolean
    size: number
    width: number
    height: number
    x: number
    y: number
    lift: number
    placed: boolean
    seen: number
}

const tags = new Map<number, Tag>()
const stack: Tag[] = []
let frame = 0
let stackedAt = 0
const rival = { id: null as number | null, until: 0 }
let peeking = false

export function peekNameTags(held: boolean) {
    peeking = held
}

export function markRival(id: number, ms: number) {
    rival.id = id
    rival.until = performance.now() + ms
}

export function refreshNameTags() {
    for (const id of [...tags.keys()]) remove(id)
}

export function updateNameTags(remotes: Remote[]) {
    const showAll = Settings.showNames || peeking
    const rivalId = performance.now() < rival.until ? rival.id : null
    nameTags.visible = showAll || rivalId !== null
    if (!nameTags.visible) return
    const { teams } = Match.state
    const size = fontSize()
    frame++
    let drawn = false
    for (let i = 0; i < remotes.length; i++) {
        const { player } = remotes[i]
        const name = Match.nameOf(player.id)
        if (name === '?') continue
        const known = tags.get(player.id)
        // A new tag draws text on a canvas, so make one per frame.
        if (!known && drawn) continue
        drawn ||= !known
        const tag = known ?? createTag(player.id)
        const isRival = player.id === rivalId
        tag.seen = frame
        // Keep the texture across deaths and release it when the player leaves.
        tag.sprite.visible = !player.dead && (showAll || isRival)
        if (!tag.sprite.visible) {
            tag.placed = false
            continue
        }
        const plate = teams ? theme.skinColor(player.skin) : isRival ? theme.ui.danger : null
        paint(tag, name, plate, teams && isRival, size)
        aim(tag, player)
    }
    tags.forEach(removeUnseen)
    placeAll()
}

function fontSize() {
    const { base, perScale, min, max } = FONT_SIZE
    return Math.max(min, Math.min(max, Math.round(base + perScale * getView().scale)))
}

function createTag(id: number) {
    const tag: Tag = {
        sprite: new PIXI.Sprite(),
        name: '',
        plate: null,
        ringed: false,
        size: 0,
        width: 0,
        height: 0,
        x: 0.5,
        y: 0.5,
        lift: 0.5,
        placed: false,
        seen: 0,
    }
    tags.set(id, tag)
    stack.push(tag)
    nameTags.addChild(tag.sprite)
    return tag
}

function paint(tag: Tag, name: string, plate: Plate, ringed: boolean, size: number) {
    if (tag.name === name && tag.plate === plate && tag.ringed === ringed && tag.size === size)
        return
    tag.name = name
    tag.plate = plate
    tag.ringed = ringed
    tag.size = size
    const canvas = drawTag(name, plate, ringed, size)
    release(tag.sprite)
    tag.sprite.texture = canvasTexture(canvas)
    tag.sprite.scale.set(1 / renderer.resolution)
    tag.width = canvas.width / renderer.resolution
    tag.height = canvas.height / renderer.resolution
}

function drawTag(name: string, plate: Plate, ringed: boolean, size: number) {
    const px = Math.round(size * renderer.resolution)
    const ink = Math.round(px * 0.15)
    const padX = plate !== null ? Math.round(px * 0.5) : ink
    const canvas = document.createElement('canvas')
    const g = canvas.getContext('2d')!
    const font = `700 ${px}px ${FONT}`
    g.font = font
    canvas.width = Math.ceil(g.measureText(name).width) + padX * 2
    canvas.height = Math.round(px * 1.4)
    g.font = font
    g.lineJoin = 'round'
    const baseline = Math.round(px * 1.06)
    if (plate !== null) drawPlate(g, plate, ringed)
    else {
        g.lineWidth = ink * 2
        g.strokeStyle = INK
        g.strokeText(name, padX, baseline)
    }
    g.fillStyle = plate !== null ? '#ffffff' : cssColor(theme.ui.text)
    g.fillText(name, padX, baseline)
    return canvas
}

function drawPlate(g: CanvasRenderingContext2D, color: string | number, ringed: boolean) {
    const { width, height } = g.canvas
    g.beginPath()
    g.roundRect(0, 0, width, height, height * 0.28)
    g.fillStyle = cssColor(color)
    g.fill()
    g.fillStyle = PLATE_SHADE
    g.fill()
    if (!ringed) return
    g.clip()
    g.lineWidth = Math.round(renderer.resolution * 1.5) * 2
    g.strokeStyle = '#ffffff'
    g.stroke()
}

function cssColor(color: string | number) {
    return typeof color === 'string' ? color : `#${color.toString(16).padStart(6, '0')}`
}

function aim(tag: Tag, player: Player) {
    const pos = getRenderPosition(player)
    const top = pos.y - PhysicsConstants.PLAYER_HALF_H - HEAD_ROOM
    const x = world.x + pos.x * world.scale.x - tag.width / 2
    tag.x = Math.max(EDGE, Math.min(innerWidth - EDGE - tag.width, x))
    tag.y = world.y + top * world.scale.y - tag.height
}

function placeAll() {
    const time = now()
    const k = 1 - Math.exp(-Math.min(50, time - stackedAt) / LIFT_MS)
    stackedAt = time
    sortLowestFirst()
    for (let i = 0; i < stack.length; i++) {
        const tag = stack[i]
        if (!tag.sprite.visible) continue
        const clear = clearHeight(tag, i)
        const lift = tag.y - clear
        tag.lift = tag.placed ? tag.lift + (lift - tag.lift) * k : lift
        tag.placed = true
        const y = Math.max(EDGE, tag.y - tag.lift)
        tag.sprite.position.set(snap(tag.x), snap(y))
        tag.y = clear
    }
}

// Players at nearly the same height keep their order, so their tags do not swap back and forth.
function sortLowestFirst() {
    for (let i = 1; i < stack.length; i++) {
        const tag = stack[i]
        let j = i - 1
        while (j >= 0 && tag.y > stack[j].y + SWAP_DISTANCE) {
            stack[j + 1] = stack[j]
            j--
        }
        stack[j + 1] = tag
    }
}

function clearHeight(tag: Tag, count: number) {
    let { y } = tag
    for (let i = 0; i < count; i++) {
        const other = stack[i]
        if (!other.sprite.visible || !overlaps(tag, y, other)) continue
        y = other.y - tag.height - STACK_GAP
        i = -1
    }
    return y
}

function overlaps(tag: Tag, y: number, other: Tag) {
    return (
        tag.x < other.x + other.width + STACK_GAP &&
        other.x < tag.x + tag.width + STACK_GAP &&
        y < other.y + other.height + STACK_GAP - 0.01 &&
        other.y < y + tag.height + STACK_GAP - 0.01
    )
}

function snap(value: number) {
    return Math.round(value * renderer.resolution) / renderer.resolution
}

function removeUnseen(tag: Tag, id: number) {
    if (tag.seen !== frame) remove(id)
}

function remove(id: number) {
    const tag = tags.get(id)
    if (!tag) return
    release(tag.sprite)
    tag.sprite.destroy()
    stack.splice(stack.indexOf(tag), 1)
    tags.delete(id)
}

function release(sprite: PIXI.Sprite) {
    const { texture } = sprite
    if (texture === PIXI.Texture.EMPTY) return
    sprite.texture = PIXI.Texture.EMPTY
    texture.destroy(true)
}
