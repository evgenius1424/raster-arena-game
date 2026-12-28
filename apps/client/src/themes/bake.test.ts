import { mock } from 'node:test'
import { readFile } from 'node:fs/promises'
import { initWasm } from '../wasm/client'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Map } from '../game/map'
import { createGrid } from './bake'

const MAPS = new URL('../../public/maps/', import.meta.url)

mock.method(
    globalThis,
    'fetch',
    async (url: URL) =>
        new Response(await readFile(url), { headers: { 'Content-Type': 'application/wasm' } }),
)
await initWasm()

test('a grid made from text matches the loaded map', () => {
    for (const file of readdirSync(MAPS).filter((name) => name.endsWith('.txt'))) {
        const text = readFileSync(new URL(file, MAPS), 'utf8')
        Map.loadFromText(text)
        const grid = createGrid(text, 32, 16)
        assert.deepEqual([grid.cols, grid.rows], [Map.getCols(), Map.getRows()], file)
        for (let row = -1; row <= grid.rows; row++)
            for (let col = -1; col <= grid.cols; col++) {
                assert.equal(grid.tile(col, row), Map.getTile(col, row), `${file} ${col},${row}`)
                assert.equal(grid.solid(col, row), Map.isSolid(col, row))
                assert.equal(grid.team(col, row) !== null, Map.isSolid(col, row))
            }
    }
})
