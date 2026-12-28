import { Map } from '../src/game/map'
import { Physics, PhysicsConstants } from '../src/game/physics'
import { Player } from '../src/game/player'
import { createSim } from '../src/game/sim'
import { Projectiles } from '../src/game/projectiles'
import { readEvents } from '../src/game/simRows'
import { Bot, type BotOptions } from '../src/bot/bot'
import type { SimEvent, SimEventOf } from '../src/net/protocol'
import type { Point } from '../src/themes/types'
import { getNavGraph, nearestNode } from '../src/bot/nav/graph'
import { setTunedParams } from '../src/bot/params'

export { Bot, Projectiles, getNavGraph, nearestNode, setTunedParams, PhysicsConstants }
export { Match } from '../src/game/match'
export { WeaponId } from '../src/core/weaponId'
export { registerBakedGraph } from '../src/bot/nav/graph'
export { LEVELS } from '../src/bot/levels'
export { openReplay } from '../src/game/replay'

export type Arena = ReturnType<typeof createArena>

type Script = (player: Player, tick: number) => void

interface Hit {
    tick: number
    victim: number
    attacker: number
}

export function createArena({ mapText, seed = 1 }: { mapText: string; seed?: number }) {
    Map.loadFromText(mapText)
    Physics.setMap(Map.getText())
    Projectiles.clear()
    const sim = createSim({ seed })
    sim.setRecipe('practice', 0, 0)
    const arena = {
        sim,
        tick: 0,
        players: [] as Player[],
        bots: [] as Bot[],
        scripted: [] as { player: Player; script: Script | null }[],
        kills: [] as Hit[],
        damage: [] as Hit[],
        addBot,
        addDummy,
        step,
    }
    return arena

    function addBot(options: BotOptions & { at?: Point } = {}): Bot {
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

    function addDummy(at: Point, script: Script | null = null): Player {
        const player = new Player()
        arena.players.push(player)
        arena.scripted.push({ player, script })
        sim.join(player, 'dummy')
        sim.place(player, at.x, at.y)
        return player
    }

    function step(): void {
        arena.tick++
        for (const bot of arena.bots) bot.update(arena.players)
        for (const entry of arena.scripted) entry.script?.(entry.player, arena.tick)
        sim.step()
        readEvents(sim.rows, record)
        Projectiles.sync(sim.rows)
        Map.syncItems(sim.rows)
    }

    function record(event: SimEvent) {
        if (event.type === 'projectile_spawn') Projectiles.spawnFromEvent(event)
        else if (event.type === 'explosion') Projectiles.remove(event.id)
        else if (event.type === 'damage') recordDamage(event)
    }

    function recordDamage({
        target_id: victim,
        attacker_id: attacker,
        killed,
    }: SimEventOf<'damage'>) {
        const hit = { tick: arena.tick, victim, attacker }
        arena.damage.push(hit)
        if (killed) arena.kills.push(hit)
        const source = arena.players.find((p) => p.id === attacker)
        for (const bot of arena.bots) {
            if (bot.player.id === victim) bot.onDamaged(source!)
            else if (bot.player.id === attacker) bot.onHit()
        }
    }
}

export { readEvents }
export { DEFAULT_PARAMS } from '../src/bot/params'
export { createRecorder } from '../src/game/recorder'
