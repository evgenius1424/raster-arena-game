import { DEFAULT_SKIN } from '../core/models'
import { getRenderPosition } from './camera'
import { entities } from './app'
import { createRig, destroyRig, updateRig } from './rig'
import { attachShadow, removeShadow, hideShadow, updateShadow } from './shadows'

const local = { rig: null }
const remoteRigs = new Map()

export function initPlayerSprites(player) {
    if (local.rig) release(local.rig)
    local.rig = createRig(player?.skin ?? DEFAULT_SKIN)
    attachShadow(local.rig)
    entities.addChild(local.rig.root)
}

export function setPlayerColor(color) {
    if (local.rig) local.rig.baseTint = color
}

export function updatePlayerSprite(player) {
    if (!local.rig) return
    if (local.rig.skinId !== player.skin) {
        initPlayerSprites(player)
    }
    local.rig.root.visible = true
    updateRig(local.rig, player, getRenderPosition(player))
    updateShadow(local.rig)
}

export function updateWeaponSprite() {}

export function updateBotSprites(bots) {
    const seen = new Set()
    for (const bot of bots) {
        if (!bot) continue
        const player = bot.player
        seen.add(player.id)
        let rig = remoteRigs.get(player.id)
        if (!rig || rig.skinId !== player.skin) {
            if (rig) release(rig)
            rig = createRig(player.skin ?? DEFAULT_SKIN)
            remoteRigs.set(player.id, rig)
            attachShadow(rig)
            entities.addChild(rig.root)
        }
        rig.root.visible = true
        updateRig(rig, player, getRenderPosition(player))
        updateShadow(rig)
    }
    for (const [id, rig] of remoteRigs) {
        if (!seen.has(id)) {
            rig.root.visible = false
            hideShadow(rig)
        }
    }
}

export function cleanupBotSprite(playerId) {
    const rig = remoteRigs.get(playerId)
    if (!rig) return
    release(rig)
    remoteRigs.delete(playerId)
}

function release(rig) {
    removeShadow(rig)
    destroyRig(rig)
}
