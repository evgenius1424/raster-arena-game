import * as PIXI from 'pixi.js'
import type { ColorSource } from 'pixi.js'
import { Settings } from '../core/settings'
import { Match } from '../game/match'
import { PhysicsConstants } from '../game/physics'
import { theme, world } from './app'
import { getRenderPosition } from './camera'
import type { Remote } from './sprites'
import type { Player } from '../game/player'

const FONT_SIZE = 13
const GAP = 7
const EDGE = 4

export const nameTags = new PIXI.Container()

interface Tag {
    text: PIXI.Text
    color: ColorSource | null
    seen: number
}

const tags = new Map<number, Tag>()
let frame = 0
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
    frame++
    let drawn = false
    for (let i = 0; i < remotes.length; i++) {
        const { player } = remotes[i]
        const name = Match.nameOf(player.id)
        if (name === '?' || (player.dead && !theme.bakeCombatArt)) continue
        // Keep the same text texture across deaths and release it when the player leaves.
        const known = tags.get(player.id)
        // A new tag draws text on a canvas, so make one per frame.
        if (!known && drawn) continue
        drawn ||= !known
        const tag = known ?? createTag(player.id)
        const isRival = player.id === rivalId
        tag.seen = frame
        tag.text.visible = !player.dead && (showAll || isRival)
        if (!tag.text.visible) continue
        if (tag.text.text !== name) tag.text.text = name
        const { ui } = theme
        paint(tag, isRival ? ui.danger : teams ? theme.skinColor(player.skin) : ui.text)
        place(tag.text, player)
    }
    tags.forEach(removeUnseen)
}

function createTag(id: number) {
    const text = new PIXI.Text({
        text: '',
        style: {
            fontFamily: theme.ui.font,
            fontSize: FONT_SIZE,
            fontWeight: '600',
            fill: 0xffffff,
            stroke: { color: 0x000000, alpha: 0.65, width: 3, join: 'round' },
        },
    })
    text.anchor.set(0.5, 1)
    const tag: Tag = { text, color: null, seen: 0 }
    tags.set(id, tag)
    nameTags.addChild(text)
    return tag
}

function paint(tag: Tag, color: ColorSource) {
    if (tag.color === color) return
    tag.color = color
    tag.text.tint = color
}

function place(text: PIXI.Text, player: Player) {
    const pos = getRenderPosition(player)
    const top = pos.y - PhysicsConstants.PLAYER_HALF_H
    const half = text.width / 2 + EDGE
    const x = world.x + pos.x * world.scale.x
    const y = world.y + top * world.scale.y - GAP
    text.position.set(
        Math.round(Math.max(half, Math.min(innerWidth - half, x))),
        Math.round(Math.max(text.height + EDGE, y)),
    )
}

function removeUnseen(tag: Tag, id: number) {
    if (tag.seen !== frame) remove(id)
}

function remove(id: number) {
    tags.get(id)?.text.destroy()
    tags.delete(id)
}
