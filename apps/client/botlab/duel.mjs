import { loadBundle } from './load.mjs'
import { readFileSync } from 'node:fs'

const [map = 'crucible', ticks = '3000', a = 'medium', b = 'medium', seed = '1'] =
    process.argv.slice(2)
const lab = await loadBundle('arena.js')
const mapText = readFileSync(new URL(`../public/maps/${map}.txt`, import.meta.url), 'utf8')
const arena = lab.createArena({ mapText, seed: Number(seed) })
const botA = arena.addBot({ difficulty: a })
const botB = arena.addBot({ difficulty: b })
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
const frags = (bot) =>
    arena.kills.filter((k) => k.attacker === bot.player.id && k.victim !== bot.player.id).length
console.log(
    JSON.stringify({
        map,
        ticks: Number(ticks),
        msPerTick: +(ms / ticks).toFixed(3),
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
