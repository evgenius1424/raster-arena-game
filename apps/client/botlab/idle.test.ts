import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadBundle } from './load.ts'

const lab = await loadBundle<typeof import('./arena')>('arena.ts')

for (const map of ['crucible', 'spire', 'bornagain', 'facecontrol', 'overlook', 'caldera']) {
    test(`bots leave completed goals outside combat on ${map}`, () => {
        const mapText = readFileSync(new URL(`../public/maps/${map}.txt`, import.meta.url), 'utf8')
        const arena = lab.createArena({ mapText, seed: 1 })
        const bots = [1, 2].map((seed) => arena.addBot({ seed }))
        const idle = [0, 0]
        for (let tick = 0; tick < 5000; tick++) {
            arena.step()
            for (const [i, bot] of bots.entries()) {
                const player = bot.player
                const waiting =
                    !player.dead &&
                    player.isOnGround() &&
                    !bot.fighting &&
                    !bot.evasion &&
                    !bot.hold &&
                    !bot.executor.edge &&
                    bot.goal === bot.currentNode(lab.getNavGraph())
                idle[i] = waiting ? idle[i] + 1 : 0
                assert.ok(idle[i] < 50, `bot ${i} idle at goal ${bot.goal} on tick ${tick}`)
            }
        }
    })
}
