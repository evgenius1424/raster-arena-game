import * as PIXI from 'pixi.js'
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

const tags = new Map<number, PIXI.Text>()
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
    const teams = Match.state.teams
    const seen = new Set<number>()
    for (const { player } of remotes) {
        const name = Match.nameOf(player.id)
        if (name === '?' || (player.dead && !theme.bakeCombatArt)) continue
        seen.add(player.id)
        // Keep the same text texture across deaths and release it when the player leaves.
        const tag = tagFor(player.id)
        const isRival = player.id === rivalId
        tag.visible = !player.dead && (showAll || isRival)
        if (!tag.visible) continue
        place(tag, player, name, teams)
        if (isRival) tag.tint = theme.ui.danger
    }
    for (const id of [...tags.keys()]) if (!seen.has(id)) remove(id)
}

function tagFor(id: number) {
    let tag = tags.get(id)
    if (tag) return tag
    tag = new PIXI.Text({
        text: '',
        style: {
            fontFamily: theme.ui.font,
            fontSize: FONT_SIZE,
            fontWeight: '600',
            fill: 0xffffff,
            stroke: { color: 0x000000, alpha: 0.65, width: 3, join: 'round' },
        },
    })
    tag.anchor.set(0.5, 1)
    tags.set(id, tag)
    nameTags.addChild(tag)
    return tag
}

function place(tag: PIXI.Text, player: Player, name: string, teams: boolean) {
    if (tag.text !== name) tag.text = name
    tag.tint = teams ? theme.skinColor(player.skin) : theme.ui.text
    const pos = getRenderPosition(player)
    const top = pos.y - PhysicsConstants.PLAYER_HALF_H
    const half = tag.width / 2 + EDGE
    const x = world.x + pos.x * world.scale.x
    const y = world.y + top * world.scale.y - GAP
    tag.position.set(
        Math.round(Math.max(half, Math.min(innerWidth - half, x))),
        Math.round(Math.max(tag.height + EDGE, y)),
    )
}

function remove(id: number) {
    tags.get(id)?.destroy()
    tags.delete(id)
}
