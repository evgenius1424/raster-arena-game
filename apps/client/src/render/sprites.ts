import { shownRigs } from './inFight'
import { getRenderPosition } from './camera'
import { entities, ragdolls, shadows } from './app'
import { createRig, drawRig, updateRig, type Rig } from './rig'
import { drawShadow } from './shadows'
import type { Player } from '../game/player'

export interface Remote {
    player: Player
}

const local: { rig: Rig | null } = { rig: null }
const remoteRigs = new Map<number, Rig>()
let shown = 0

export { shownRigs }

export function initPlayerSprites(player: Player) {
    local.rig = createRig(player.skin, player.look)
}

export function refreshRigs() {
    for (const rig of [local.rig, ...remoteRigs.values()]) if (rig) rig.density = 0
}

export function updateSprites(player: Player, bots: Remote[]) {
    shown = 0
    shadows.clear()
    updatePlayerSprite(player)
    updateBotSprites(bots)
    shownRigs.length = shown
    shadows.upload()
}

export function drawSprites() {
    entities.clear()
    ragdolls.clear()
    for (let i = 0; i < shownRigs.length; i++) {
        const rig = shownRigs[i]
        drawRig(rig, rig.last?.dead ? ragdolls : entities)
    }
    entities.upload()
    ragdolls.upload()
}

export function forgetRigs() {
    local.rig = null
    remoteRigs.clear()
}

export function cleanupBotSprite(playerId: number) {
    remoteRigs.delete(playerId)
}

function updatePlayerSprite(player: Player) {
    if (!local.rig || !wears(local.rig, player)) local.rig = createRig(player.skin, player.look)
    updateRig(local.rig, player, getRenderPosition(player))
    drawShadow(local.rig)
    shownRigs[shown++] = local.rig
}

function updateBotSprites(bots: Remote[]) {
    for (let i = 0; i < bots.length; i++) {
        const { player } = bots[i]
        let rig = remoteRigs.get(player.id)
        if (!rig || !wears(rig, player)) {
            rig = createRig(player.skin, player.look)
            remoteRigs.set(player.id, rig)
        }
        updateRig(rig, player, getRenderPosition(player))
        drawShadow(rig)
        shownRigs[shown++] = rig
    }
}

function wears(rig: Rig, player: Player) {
    return rig.skinId === player.skin && rig.look === player.look
}
