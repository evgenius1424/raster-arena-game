import { getRenderPosition } from './camera'
import { entities, ragdolls, shadows } from './app'
import { createRig, destroyRig, updateRig, type Rig } from './rig'
import { drawShadow } from './shadows'
import type { Player } from '../game/player'

export interface Remote {
    player: Player
}

const local: { rig: Rig | null } = { rig: null }
const remoteRigs = new Map<number, Rig>()
let frame = 0

export function initPlayerSprites(player: Player) {
    if (local.rig) destroyRig(local.rig)
    local.rig = createRig(player.skin, player.look)
    entities.addChild(local.rig.root)
}

export function refreshRigs() {
    for (const rig of [local.rig, ...remoteRigs.values()]) if (rig) rig.density = 0
}

export function updateSprites(player: Player, bots: Remote[]) {
    shadows.clear()
    updatePlayerSprite(player)
    updateBotSprites(bots)
    shadows.upload()
}

export function cleanupBotSprite(playerId: number) {
    const rig = remoteRigs.get(playerId)
    if (!rig) return
    destroyRig(rig)
    remoteRigs.delete(playerId)
}

function updatePlayerSprite(player: Player) {
    if (!local.rig) return
    if (!wears(local.rig, player)) {
        initPlayerSprites(player)
    }
    local.rig.root.visible = true
    updateRig(local.rig, player, getRenderPosition(player))
    layer(local.rig, player)
}

function updateBotSprites(bots: Remote[]) {
    frame++
    for (let i = 0; i < bots.length; i++) {
        const { player } = bots[i]
        let rig = remoteRigs.get(player.id)
        if (!rig || !wears(rig, player)) {
            if (rig) destroyRig(rig)
            rig = createRig(player.skin, player.look)
            remoteRigs.set(player.id, rig)
            entities.addChild(rig.root)
        }
        rig.seen = frame
        rig.root.visible = true
        updateRig(rig, player, getRenderPosition(player))
        layer(rig, player)
    }
    remoteRigs.forEach(hideUnseen)
}

function hideUnseen(rig: Rig) {
    if (rig.seen !== frame) rig.root.visible = false
}

function wears(rig: Rig, player: Player) {
    return rig.skinId === player.skin && rig.look === player.look
}

function layer(rig: Rig, player: Player) {
    const target = player.dead ? ragdolls : entities
    if (rig.root.parent !== target) target.addChild(rig.root)
    drawShadow(rig)
}
