import { DEFAULT_SKIN } from '../core/models'
import { getRenderPosition } from './camera'
import { entities } from './app'
import { createRig, destroyRig, updateRig } from './rig'

const local = { rig: null }
const remoteRigs = new Map()

export function initPlayerSprites(player) {
    local.rig = createRig(player?.skin ?? DEFAULT_SKIN)
    entities.addChild(local.rig.root)
}

export function setPlayerColor(color) {
    if (local.rig) local.rig.body.tint = color
}

export function updatePlayerSprite(player) {
    if (!local.rig) return
    if (local.rig.skinId !== player.skin) {
        destroyRig(local.rig)
        initPlayerSprites(player)
    }
    local.rig.root.visible = true
    updateRig(local.rig, player, getRenderPosition(player))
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
            if (rig) destroyRig(rig)
            rig = createRig(player.skin ?? DEFAULT_SKIN)
            remoteRigs.set(player.id, rig)
            entities.addChild(rig.root)
        }
        rig.root.visible = true
        updateRig(rig, player, getRenderPosition(player))
    }
    for (const [id, rig] of remoteRigs) {
        if (!seen.has(id)) rig.root.visible = false
    }
}

export function cleanupBotSprite(playerId) {
    const rig = remoteRigs.get(playerId)
    if (!rig) return
    destroyRig(rig)
    remoteRigs.delete(playerId)
}
