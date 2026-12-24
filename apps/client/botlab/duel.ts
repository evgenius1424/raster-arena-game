import { loadBundle } from './load.ts'
import { readFileSync } from 'node:fs'
import type { Bot } from '../src/bot/bot'

const [map = 'crucible', ticks = '3000', a = 'veteran', b = 'veteran', seed = '1'] =
    process.argv.slice(2)
const lab = await loadBundle<typeof import('./arena')>('arena.ts')
const mapText = readFileSync(new URL(`../public/maps/${map}.txt`, import.meta.url), 'utf8')
const arena = lab.createArena({ mapText, seed: Number(seed) })
const botA = arena.addBot({ level: a })
const botB = arena.addBot({ level: b })
const t0 = performance.now()
let failures = 0
let hops = 0
let evasions = 0
let jumps = 0
for (let t = 0; t < Number(ticks); t++) {
    arena.step()
    for (const bot of arena.bots) {
        if (bot.executor.event === 2) failures++
        if (bot.executor.script?.edge.hop && bot.executor.script.tick === 1) hops++
        if (bot.evasion?.tick === 1) evasions++
        if (bot.player.input.up && bot.player.isOnGround()) jumps++
    }
}
const ms = performance.now() - t0
const frags = (bot: Bot) =>
    arena.kills.filter((k) => k.attacker === bot.player.id && k.victim !== bot.player.id).length
console.log(
    JSON.stringify({
        map,
        ticks: Number(ticks),
        msPerTick: +(ms / Number(ticks)).toFixed(3),
        kills: arena.kills.length,
        a: frags(botA),
        b: frags(botB),
        failures,
        hops,
        evasions,
        jumps,
        damageEvents: arena.damage.length,
    }),
)
