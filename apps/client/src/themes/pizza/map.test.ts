import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createGrid } from '../bake'
import { placeOven } from './oven'
import { findPies } from './pies'

const MAPS = new URL('../../../public/maps/', import.meta.url)

test('every map has a clear place for the oven', () => {
    for (const name of readdirSync(MAPS).filter((file) => file.endsWith('.txt'))) {
        const oven = placeOven(createGrid(readFileSync(new URL(name, MAPS), 'utf8'), 32, 16))
        assert.ok(oven, name)
    }
})

test('only a small platform that floats free is a pizza', () => {
    const rows = [
        '##########',
        '#........#',
        '#.##..#..#',
        '#.#...1..#',
        '#......###',
        '##########',
    ]
    const pies = findPies(
        createGrid(rows.join('\n').replaceAll('.', ' ').replaceAll('#', '0'), 32, 16),
    )
    assert.deepEqual(
        pies.map(({ cells }) => cells.length),
        [3],
    )
})
