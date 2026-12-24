import { getRenderPosition } from './camera'
import { entities, ragdolls } from './app'
import { createRig, destroyRig, updateRig, type Rig } from './rig'
import { attachShadow, removeShadow, hideShadow, updateShadow } from './shadows'
import type { Player } from '../game/player'

export interface Remote {
    player: Player
}

const local: { rig: Rig | null } = { rig: null }
const remoteRigs = new Map<number, Rig>()
let frame = 0

export function initPlayerSprites(player: Player) {
    if (local.rig) release(local.rig)
    local.rig = createRig(player.skin, player.look)
    attachShadow(local.rig)
    entities.addChild(local.rig.root)
}

export function refreshRigs() {
    for (const rig of [local.rig, ...remoteRigs.values()]) if (rig) rig.density = 0
}

export function updatePlayerSprite(player: Player) {
    if (!local.rig) return
    if (!wears(local.rig, player)) {
        initPlayerSprites(player)
    }
    local.rig.root.visible = true
    updateRig(local.rig, player, getRenderPosition(player))
    layer(local.rig, player)
}

export function updateBotSprites(bots: Remote[]) {
    frame++
    for (const bot of bots) {
        if (!bot) continue
        const player = bot.player
        let rig = remoteRigs.get(player.id)
        if (!rig || !wears(rig, player)) {
            if (rig) release(rig)
            rig = createRig(player.skin, player.look)
            remoteRigs.set(player.id, rig)
            attachShadow(rig)
            entities.addChild(rig.root)
        }
        rig.seen = frame
        rig.root.visible = true
        updateRig(rig, player, getRenderPosition(player))
        layer(rig, player)
    }
    for (const rig of remoteRigs.values()) {
        if (rig.seen !== frame) {
            rig.root.visible = false
            hideShadow(rig)
        }
    }
}

export function cleanupBotSprite(playerId: number) {
    const rig = remoteRigs.get(playerId)
    if (!rig) return
    release(rig)
    remoteRigs.delete(playerId)
}

function wears(rig: Rig, player: Player) {
    return rig.skinId === player.skin && rig.look === player.look
}

function release(rig: Rig) {
    removeShadow(rig)
    destroyRig(rig)
}

function layer(rig: Rig, player: Player) {
    const target = player.dead ? ragdolls : entities
    if (rig.root.parent !== target) target.addChild(rig.root)
    updateShadow(rig)
}
