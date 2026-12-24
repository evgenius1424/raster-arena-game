import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Session } from 'node:inspector/promises'
import { test } from 'node:test'
import { loadBundle } from './load.ts'

const BOTS = 7
const TICKS = 3000
// V8 allocates more until it has optimised the code, which takes longer on a busy machine.
const ROUNDS = 8
const LIMIT = 16 * 1024

interface ProfileNode {
    selfSize: number
    children: ProfileNode[]
}

test(`a tick with ${BOTS} bots allocates less than ${LIMIT / 1024} KB`, async () => {
    const lab = await loadBundle<typeof import('./arena')>('arena.ts')
    const read = (file: string) =>
        readFileSync(new URL(`../public/maps/${file}`, import.meta.url), 'utf8')
    lab.registerBakedGraph(JSON.parse(read('crucible.nav.json')))
    const arena = lab.createArena({ mapText: read('crucible.txt'), seed: 5 })
    arena.sim.setRecipe('ffa', 0, 0)
    arena.sim.sync()
    for (let i = 0; i < BOTS; i++) arena.addBot({ level: 'nightmare' })

    let bytes = Infinity
    for (let round = 0; round < ROUNDS && bytes >= LIMIT; round++) {
        for (let i = 0; i < TICKS; i++) arena.step()
        const session = new Session()
        session.connect()
        await session.post('HeapProfiler.startSampling', {
            samplingInterval: 1024,
            includeObjectsCollectedByMajorGC: true,
            includeObjectsCollectedByMinorGC: true,
        })
        for (let i = 0; i < TICKS; i++) arena.step()
        const { profile } = await session.post('HeapProfiler.stopSampling')
        session.disconnect()
        bytes = sizeOf(profile.head) / TICKS
    }
    assert.ok(bytes > 0 && bytes < LIMIT, `${bytes.toFixed(0)} bytes per tick`)
})

function sizeOf({ selfSize, children }: ProfileNode): number {
    return children.reduce((sum, child) => sum + sizeOf(child), selfSize)
}
