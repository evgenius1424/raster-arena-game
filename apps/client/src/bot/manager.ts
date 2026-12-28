import { Bot, type BotOptions } from './bot'
import { DEFAULT_LEVEL, botName } from './levels'
import { Match } from '../game/match'
import { Render } from '../render'
import type { Player } from '../game/player'

const state = {
    bots: [] as Bot[],
    players: [] as Player[],
    level: DEFAULT_LEVEL,
    spawned: 0,
}

export const BotManager = {
    init(localPlayer: Player) {
        state.players = [localPlayer]
    },

    spawnBot(options: BotOptions = {}) {
        const bot = new Bot({ level: state.level, ...options })
        bot.nameIndex = state.spawned++
        state.bots.push(bot)
        state.players.push(bot.player)
        Match.register(bot.player, { name: botName(bot.level, bot.nameIndex) })
        return bot
    },

    setLevel(level: string) {
        state.level = level
        for (const bot of state.bots) {
            bot.setLevel(level)
            Match.rename(botName(level, bot.nameIndex), bot.player.id)
        }
    },

    removeBot(bot: Bot) {
        Render.cleanupBotSprite(bot.player.id)
        Match.unregister(bot.player)
        state.bots = state.bots.filter((b) => b !== bot)
        state.players = state.players.filter((p) => p !== bot.player)
    },

    removeAllBots() {
        for (const bot of [...state.bots]) this.removeBot(bot)
    },

    update() {
        for (const bot of state.bots) bot.update(state.players)
    },

    reset() {
        for (const bot of state.bots) bot.reset()
    },

    getBots: () => state.bots,
    getAllPlayers: () => state.players,

    notifyDamage(victim: Player, attacker: Player | null) {
        if (!attacker || attacker === victim) return
        for (const bot of state.bots) {
            if (bot.player === victim) bot.onDamaged(attacker)
            else if (bot.player === attacker) bot.onHit()
        }
    },
}
