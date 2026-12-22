import { Bot } from './bot'
import { Match } from '../game/match'
import { Render } from '../render'

const state = { bots: [], players: [] }

export const BotManager = {
    init(localPlayer) {
        state.players = [localPlayer]
    },

    spawnBot(difficulty = 'medium', options = {}) {
        const bot = new Bot({ difficulty, ...options })
        state.bots.push(bot)
        state.players.push(bot.player)
        Match.register(bot.player)
        return bot
    },

    removeBot(bot) {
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

    notifyDamage(victim, attacker) {
        if (!attacker || attacker === victim) return
        state.bots.find((bot) => bot.player === victim)?.onDamaged(attacker)
    },
}
