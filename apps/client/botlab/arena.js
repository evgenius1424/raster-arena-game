import { Map } from '../src/game/map'
import { Physics, PhysicsConstants } from '../src/game/physics'
import { Player } from '../src/game/player'
import { createSim } from '../src/game/sim'
import { Projectiles } from '../src/game/projectiles'
import { Bot } from '../src/bot/bot'
import { getNavGraph, nearestNode } from '../src/bot/nav/graph'
import { setTunedParams } from '../src/bot/params'

export { Bot, getNavGraph, nearestNode, setTunedParams, PhysicsConstants }
export { Match } from '../src/game/match'
export { WeaponId } from '../src/core/weaponId'
export { registerBakedGraph } from '../src/bot/nav/graph'
export { LEVELS } from '../src/bot/levels'

export function createArena({ mapText, seed = 1 }) {
    Map.loadFromText(mapText)
    Physics.setMap(Map.getRows(), Map.getCols(), Map.getSolidFlat())
    Projectiles.clear()
    const sim = createSim({ seed })
    sim.setRecipe('practice', 0, 0)
    const arena = {
        sim,
        tick: 0,
        players: [],
        bots: [],
        scripted: [],
        kills: [],
        damage: [],
    }

    arena.addBot = (options = {}) => {
        const bot = new Bot({
            level: 'veteran',
            seed: seed * 101 + arena.bots.length + 1,
            ...options,
        })
        arena.bots.push(bot)
        arena.players.push(bot.player)
        sim.join(bot.player, `bot${arena.bots.length}`)
        if (options.at) sim.place(bot.player, options.at.x, options.at.y)
        return bot
    }

    arena.addDummy = (at, script = null) => {
        const player = new Player()
        arena.players.push(player)
        arena.scripted.push({ player, script })
        sim.join(player, 'dummy')
        sim.place(player, at.x, at.y)
        return player
    }

    arena.step = () => {
        arena.tick++
        for (const bot of arena.bots) bot.update(arena.players)
        for (const entry of arena.scripted) entry.script?.(entry.player, arena.tick)
        for (const event of sim.step()) record(event)
        Projectiles.update(1)
        Map.setItemTimers(sim.itemTimers())
    }

    return arena

    function record(event) {
        if (event.type === 'projectile_spawn') Projectiles.spawnFromEvent(event)
        else if (event.type === 'projectile_remove') Projectiles.remove(event.id)
        else if (event.type === 'damage') recordDamage(event)
    }

    function recordDamage({ target_id: victim, attacker_id: attacker, killed }) {
        const hit = { tick: arena.tick, victim, attacker }
        arena.damage.push(hit)
        if (killed) arena.kills.push(hit)
        const source = arena.players.find((p) => p.id === attacker)
        arena.bots.find((bot) => bot.player.id === victim)?.onDamaged(source)
    }
}

export { DEFAULT_PARAMS } from '../src/bot/params'
export { createRecorder } from '../src/game/recorder'
