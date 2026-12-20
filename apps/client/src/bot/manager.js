import { Bot } from './bot'
import { getNavGraph } from './nav/graph'
import { Map } from '../game/map'
import { Render } from '../render'
import { PhysicsConstants } from '../game/physics'
import { ensureModelLoaded } from '../render/assets'
import { Match } from '../game/match'
import { random } from '../core/random'

const MIN_SPAWN_DISTANCE = 100
const SPAWN_PROTECTION_FRAMES = PhysicsConstants.SPAWN_PROTECTION
const TOP_SPAWN_CANDIDATES = 5

class BotManagerClass {
    bots = []
    allPlayers = []
    matchTick = 0

    init(localPlayer) {
        this.allPlayers = [localPlayer]
    }

    spawnBot(difficulty = 'medium', options = {}) {
        const bot = new Bot({ difficulty, ...options })
        void ensureModelLoaded(bot.player.model, bot.player.skin)
        this.bots.push(bot)
        this.allPlayers.push(bot.player)
        Match.register(bot.player)

        bot.player.applyLoadout(Match.rules.loadout)
        const spawn = this.findSafeSpawn()
        this.initializePlayerAtSpawn(bot.player, spawn)
        bot.player.spawnProtection = SPAWN_PROTECTION_FRAMES

        return bot
    }

    removeBot(bot) {
        Render.cleanupBotSprite(bot.player.id)
        Match.unregister(bot.player)
        this.bots = this.bots.filter((b) => b !== bot)
        this.allPlayers = this.allPlayers.filter((p) => p !== bot.player)
    }

    removeAllBots() {
        ;[...this.bots].forEach((bot) => this.removeBot(bot))
    }

    update() {
        this.matchTick++
        for (const bot of this.bots) {
            if (
                bot.player.dead &&
                bot.player.respawnTimer <= 0 &&
                Match.canRespawn(bot.player.id)
            ) {
                this.respawnBot(bot)
            }
            bot.update(this.allPlayers)
        }
    }

    getBots() {
        return this.bots
    }

    getAllPlayers() {
        return this.allPlayers
    }

    getOtherPlayers(excludePlayer) {
        return this.allPlayers.filter((p) => p !== excludePlayer)
    }

    notifyDamage(victim, attacker = null) {
        if (!victim) return
        const victimBot = this.bots.find((entry) => entry.player === victim)
        if (victimBot?.onDamaged) {
            victimBot.onDamaged(attacker && attacker !== victim ? attacker : null)
        }

        if (!victim.dead) return

        const attackerBot =
            attacker && attacker !== victim
                ? this.bots.find((entry) => entry.player === attacker)
                : null
        if (attackerBot?.onFrag) attackerBot.onFrag(victim)
        if (victimBot?.onKilledBy)
            victimBot.onKilledBy(attacker && attacker !== victim ? attacker : null)
    }

    respawnBot(bot) {
        bot.player.respawn()
        this.initializePlayerAtSpawn(bot.player, this.findSafeSpawn())
        bot.player.spawnProtection = SPAWN_PROTECTION_FRAMES
        bot.onRespawn()
    }

    initializePlayerAtSpawn(player, spawn) {
        player.setXY(spawn.x, spawn.y)
        player.prevX = player.x
        player.prevY = player.y
        player.prevAimAngle = player.aimAngle
    }

    findSafeSpawn() {
        return (
            this.findDistantSpawn() ??
            this.findAnyValidSpawn() ??
            this.findMapRespawnPoint() ??
            this.findFallbackSpawn()
        )
    }

    findDistantSpawn() {
        const candidates = this.collectSpawnCandidates()
            .filter((c) => c.dist >= MIN_SPAWN_DISTANCE)
            .sort((a, b) => b.dist - a.dist)
            .slice(0, TOP_SPAWN_CANDIDATES)

        if (candidates.length === 0) return null
        return candidates[Math.floor(random() * candidates.length)]
    }

    collectSpawnCandidates() {
        return getNavGraph()
            .nodes.filter((node) => !node.crouch)
            .map((node) => ({ x: node.x, y: node.y, dist: this.minDistanceToLivePlayers(node) }))
    }

    findAnyValidSpawn() {
        const cols = Map.getCols()
        const rows = Map.getRows()

        for (let col = 0; col < cols; col++) {
            for (let row = 0; row < rows - 2; row++) {
                if (this.isValidSpawnCell(col, row)) {
                    return this.cellToWorldPosition(col, row)
                }
            }
        }
        return null
    }

    findMapRespawnPoint() {
        const spawn = Map.getRandomRespawn()
        if (!spawn) return null

        const rows = Map.getRows()
        if (spawn.row + 2 >= rows) return null
        if (!this.isValidSpawnCell(spawn.col, spawn.row)) return null

        return this.cellToWorldPosition(spawn.col, spawn.row)
    }

    findFallbackSpawn() {
        const localPlayer = this.allPlayers[0]
        if (localPlayer) {
            return { x: localPlayer.x, y: localPlayer.y }
        }
        return { x: PhysicsConstants.TILE_W * 2, y: PhysicsConstants.TILE_H * 2 }
    }

    isValidSpawnCell(col, row) {
        return (
            this.isEmptyCell(col, row) &&
            this.isEmptyCell(col, row + 1) &&
            this.isSolidCell(col, row + 2)
        )
    }

    isEmptyCell(col, row) {
        return this.isInBounds(col, row) && !Map.isBrick(col, row)
    }

    isSolidCell(col, row) {
        return this.isInBounds(col, row) && Map.isBrick(col, row)
    }

    isInBounds(col, row) {
        return col >= 0 && col < Map.getCols() && row >= 0 && row < Map.getRows()
    }

    cellToWorldPosition(col, row) {
        const groundRow = row + 2
        return {
            x: col * PhysicsConstants.TILE_W + PhysicsConstants.TILE_W / 2,
            y: groundRow * PhysicsConstants.TILE_H - PhysicsConstants.PLAYER_HALF_H,
        }
    }

    minDistanceToLivePlayers(pos) {
        return this.allPlayers
            .filter((p) => !p.dead)
            .reduce((min, p) => Math.min(min, Math.hypot(p.x - pos.x, p.y - pos.y)), Infinity)
    }
}

export const BotManager = new BotManagerClass()
