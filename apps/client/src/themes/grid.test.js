import assert from 'node:assert/strict'
import { test } from 'node:test'
import { materials, materialAt } from './materials'
import { surfaces } from './grid'

test('length and end support are independent', () => {
    const map = grid('#.........', '###..####.', '#.........')
    const s = surfaces(map)
    assert.deepEqual(s.long, [{ from: 5, to: 8, row: 1 }])
    assert.deepEqual(s.short, [{ from: 1, to: 2, row: 1 }])
    assert.deepEqual(s.suspended, s.long)
    assert.equal(s, surfaces(map))
})

test('a low ceiling splits the clear space above a continuous floor', () => {
    const s = surfaces(grid('.......', '..###..', '.......', '.......', '#######'))
    assert.deepEqual(s.bays, [
        { row: 4, from: 0, to: 1 },
        { row: 4, from: 5, to: 6 },
    ])
    assert.deepEqual(s.corridors, [{ row: 4, from: 2, to: 4 }])
})

test('open sky is not a corridor and a lone post cannot host a bay', () => {
    const s = surfaces(grid('.....', '.....', '.....', '##...', '....#'))
    assert.deepEqual(s.corridors, [])
    assert.deepEqual(s.bays, [])
})

test('the same grid can be baked for all themes without leaking platform materials', () => {
    const map = grid('......', '..###.', '......')
    for (const theme of ['foundry', 'wizard', 'noir', 'foundry']) {
        const kind = materialAt(map, theme, 2, 1)
        assert.ok(materials[theme].includes(kind))
        assert.equal(materialAt(map, theme, 4, 1), kind)
    }
})

test('supports need a clear underside outside low passages', () => {
    const s = surfaces(grid('.....', '.###.', '.....', '.....', '.....', '.....', '#####'))
    assert.deepEqual(s.supports, [{ row: 1, from: 1, to: 3 }])
    assert.deepEqual(surfaces(grid('.....', '.###.', '.....', '#####')).supports, [])
})

function grid(...rows) {
    return {
        rows: rows.length,
        cols: rows[0].length,
        tileW: 32,
        tileH: 16,
        solid: (c, r) => rows[r]?.[c] === '#',
    }
}

test('Noir assigns brick, concrete and iron to distinct spans', () => {
    const map = grid('............', '#.#.#.#.#.#.', '............')
    const kinds = new Set([0, 2, 4, 6, 8, 10].map((col) => materialAt(map, 'noir', col, 1)))
    assert.deepEqual(kinds, new Set(['brick', 'concrete', 'iron']))
})
