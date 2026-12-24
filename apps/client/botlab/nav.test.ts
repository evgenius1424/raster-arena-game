import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { loadBundle } from './load.ts'

const MAPS_URL = new URL('../public/maps/', import.meta.url)
const lab = await loadBundle<typeof import('./nav-entry')>('nav-entry.ts')
const maps = readdirSync(MAPS_URL)
    .filter((file) => file.endsWith('.txt'))
    .map((file) => file.replace('.txt', ''))

for (const map of maps) {
    test(`${map} loads its baked nav graph instead of rebuilding it`, () => {
        const baked = JSON.parse(readFileSync(new URL(`${map}.nav.json`, MAPS_URL), 'utf8'))
        lab.createArena({ mapText: readFileSync(new URL(`${map}.txt`, MAPS_URL), 'utf8'), seed: 1 })
        const graph = lab.restoreNavGraph(baked)
        assert.ok(graph, 'rebake with npm run bots:bake')
        assert.equal(lab.serializeNavGraph(graph).key, baked.key, 'rebake with npm run bots:bake')
    })
}
