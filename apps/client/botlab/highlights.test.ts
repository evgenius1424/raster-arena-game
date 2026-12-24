import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { loadBundle } from './load.ts'

const MATCH_TICKS = 6000
const LINK_BYTES = 1430

test('the best frags of a bot match open from their links and play out the same', async () => {
    const lab = await loadBundle<typeof import('./arena')>('arena.ts')
    const read = (file: string) =>
        readFileSync(new URL(`../public/maps/${file}`, import.meta.url), 'utf8')
    lab.registerBakedGraph(JSON.parse(read('crucible.nav.json')))
    const arena = lab.createArena({ mapText: read('crucible.txt'), seed: 5 })
    for (let i = 0; i < 4; i++) arena.addBot({ level: 'veteran' })
    for (let i = 0; i < MATCH_TICKS; i++) arena.step()

    const highlights = arena.sim.highlights()
    assert.equal(highlights.length, 3)
    for (const replay of highlights) {
        const code = replay.code(LINK_BYTES)!
        assert.ok(code.length <= LINK_BYTES)
        const opened = lab.openReplay(code)!
        assert.equal(opened.attackerName, replay.attackerName)
        assert.equal(opened.victimName, replay.victimName)
        while (replay.ticksToFrag() > opened.ticksToFrag()) replay.step()
        while (opened.step()) {
            replay.step()
            assert.deepEqual(place(opened), place(replay))
        }
        assert.ok(opened.victim.dead)
    }
})

function place({ attacker, victim }: { attacker: Spot; victim: Spot }) {
    return [attacker.x, attacker.y, victim.x, victim.y, victim.dead]
}

interface Spot {
    x: number
    y: number
    dead: boolean
}
