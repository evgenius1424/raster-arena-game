import assert from 'node:assert/strict'
import { test } from 'node:test'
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
function grid(...rows) {
    return {
        rows: rows.length,
        cols: rows[0].length,
        tileW: 32,
        tileH: 16,
        solid: (c, r) => rows[r]?.[c] === '#',
    }
}
