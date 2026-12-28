import { mock } from 'node:test'
import { readFile } from 'node:fs/promises'
import { initWasm } from '../wasm/client'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Map } from './map'
import type { Player } from './player'
import { createTerrainWatch, findTerrain, type Portal } from './terrain'

const FEET = 23
const caldera = readFileSync(new URL('../../public/maps/caldera.txt', import.meta.url), 'utf8')

mock.method(
    globalThis,
    'fetch',
    async (url: URL) =>
        new Response(await readFile(url), { headers: { 'Content-Type': 'application/wasm' } }),
)
await initWasm()

test('caldera has one lava lake and an exit for every entrance', () => {
    const { pools, pads, entrances, exits } = load(caldera)
    assert.equal(pools.length, 1)
    assert.equal(pads.length, 5)
    assert.deepEqual(entrances.map((p) => p.pair).sort(), [0, 1])
    assert.deepEqual(exits.map((p) => p.pair).sort(), [0, 1])
})

test('a teleport is told apart from a respawn', () => {
    const terrain = load(caldera)
    const watch = createTerrainWatch(terrain, FEET)
    const [entrance] = terrain.entrances
    const exit = terrain.exits.find((p) => p.pair === entrance.pair)!
    const at = (p: Portal, dead = false) => [standing(1, p.x, p.y - 24, 0, dead)]
    watch(at(entrance), 0)
    assert.deepEqual(
        watch(at(exit), 20).map((cue) => cue.type),
        ['teleport'],
    )
    watch(at(entrance, true), 40)
    assert.deepEqual(watch(at(exit), 60), [])
})

test('a jump pad fires once per launch and lava sizzles at a steady pace', () => {
    const terrain = load(caldera)
    const watch = createTerrainWatch(terrain, FEET)
    const [pad] = terrain.pads
    const step = (y: number, velocityY: number, now: number) =>
        watch([standing(1, pad.x, y, velocityY)], now).map((cue) => cue.type)
    step(pad.y - 24, 0, 0)
    assert.deepEqual(step(pad.y - 24, -5, 20), ['launch'])
    assert.deepEqual(step(pad.y - 29, -4.9, 40), [])

    const [pool] = terrain.pools
    const burn = (now: number) => watch([standing(2, pool.x + 40, pool.y)], now).length
    burn(0)
    assert.deepEqual([500, 600, 1000].map(burn), [1, 0, 1])
})

function standing(id: number, x: number, y: number, velocityY = 0, dead = false) {
    return { id, x, y, velocityY, dead } as Player
}

function load(text: string) {
    Map.loadFromText(text)
    return findTerrain({
        cols: Map.getCols(),
        rows: Map.getRows(),
        tileW: 32,
        tileH: 16,
        tile: Map.getTile,
    })
}
