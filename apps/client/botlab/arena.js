import { Map } from '../src/game/map'
import { Physics, PhysicsConstants } from '../src/game/physics'
import { Player } from '../src/game/player'
import { World } from '../src/game/world'
import { Projectiles } from '../src/game/projectiles'
import { Bot } from '../src/bot/bot'
import { seedRandom } from '../src/core/random'
import { getNavGraph, nearestNode } from '../src/bot/nav/graph'
import { setTunedParams } from '../src/bot/params'

export { getNavGraph, nearestNode, setTunedParams, Physics, PhysicsConstants }
export { registerBakedGraph } from '../src/bot/nav/graph'

export function createArena({ mapText, seed = 1 }) {
    seedRandom(seed)
    Map.loadFromText(mapText)
    Physics.setMap(Map.getRows(), Map.getCols(), Map.getBricksFlat())
    Projectiles.clear()
    for (const item of Map.getItems()) {
        item.active = true
        item.respawnTimer = 0
    }
    const arena = {
        tick: 0,
        players: [],
        bots: [],
        scripted: [],
        kills: [],
        damage: [],
    }
    World.configure({
        getPlayers: () => arena.players,
        onDamage: (victim, attacker) => {
            arena.damage.push({
                tick: arena.tick,
                victim: victim.id,
                attacker: attacker?.id ?? null,
            })
            const bot = arena.bots.find((b) => b.player === victim)
            bot?.onDamaged(attacker)
            if (victim.dead)
                arena.kills.push({
                    tick: arena.tick,
                    victim: victim.id,
                    attacker: attacker?.id ?? null,
                })
        },
        localPlayer: null,
    })

    arena.addBot = (options = {}) => {
        const bot = new Bot({ seed: seed * 101 + arena.bots.length + 1, ...options })
        arena.bots.push(bot)
        arena.players.push(bot.player)
        place(bot.player, options.at ?? spawnPoint(arena, arena.bots.length))
        return bot
    }

    arena.addDummy = (at, script = null) => {
        const player = new Player()
        arena.players.push(player)
        arena.scripted.push({ player, script })
        place(player, at)
        return player
    }

    arena.step = () => {
        arena.tick++
        for (const bot of arena.bots) {
            if (bot.player.dead && bot.player.respawnTimer <= 0) {
                bot.player.respawn()
                place(bot.player, spawnPoint(arena, arena.tick))
                bot.onRespawn()
            }
            bot.update(arena.players)
        }
        for (const entry of arena.scripted) entry.script?.(entry.player, arena.tick)
        for (const p of arena.players) {
            World.applyInput(p)
            if (p.input.fire) World.fire(p)
        }
        for (const p of arena.players) p.update()
        Physics.stepPlayers(arena.players, 1)
        World.stepProjectiles()
        World.stepItems()
    }

    return arena
}

function place(player, at) {
    player.setXY(at.x, at.y)
    player.prevX = at.x
    player.prevY = at.y
    player.velocityX = 0
    player.velocityY = 0
    player.spawnProtection = 0
}

function spawnPoint(arena, salt) {
    const nodes = getNavGraph().nodes.filter((n) => !n.crouch)
    let best = nodes[0]
    let bestScore = -Infinity
    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[(i + salt * 7) % nodes.length]
        const dist = arena.players
            .filter((p) => !p.dead)
            .reduce((m, p) => Math.min(m, Math.hypot(p.x - node.x, p.y - node.y)), 1000)
        const score = dist + ((i * 7919 + salt * 31) % 97)
        if (score > bestScore) {
            bestScore = score
            best = node
        }
    }
    return { x: best.x, y: best.y }
}

export { scoreGoals, Mode } from '../src/bot/brain'
export { shortestPaths } from '../src/bot/nav/planner'
export { lineClear } from '../src/bot/combat'
export { DEFAULT_PARAMS } from '../src/bot/params'
export { createRecorder } from '../src/game/recorder'
