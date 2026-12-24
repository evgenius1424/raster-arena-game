import assert from 'node:assert/strict'
import { test } from 'node:test'
import { surfaces } from '../themes/grid'
import { clipSpan, findSurface, type Span } from './surface'

test('a toe over one tile receives only the intersecting part of the footprint', () => {
    const map = grid('.....', '.#.#.')
    const run = findSurface(map, 70, 16)
    assert.deepEqual(run, { row: 1, from: 1, to: 1 })
    const span = {} as Span
    clipSpan(span, run!, 32, 70, 18)
    assert.deepEqual(span, { left: 52, right: 64 })
    assert.equal(findSurface(map, 80, 16), null)
    clipSpan(span, findSurface(map, 90, 16)!, 32, 90, 18)
    assert.deepEqual(span, { left: 96, right: 108 })
})

test('wall faces split continuous masonry into separate receivers', () => {
    const map = grid('..#..', '..#..', '#####')
    const left = findSurface(map, 60, 24)
    assert.deepEqual(left, { row: 2, from: 0, to: 1 })
    const span = {} as Span
    clipSpan(span, left!, 32, 60, 20)
    assert.deepEqual(span, { left: 40, right: 64 })
    assert.equal(findSurface(map, 80, 24), null)
    assert.equal(findSurface(map, 100, 24)!.from, 3)
    assert.equal(surfaces(map).inner.length, 2)
})

test('stacked platforms select the nearest top and fade out at four tiles', () => {
    const map = grid('...', '.#.', '...', '...', '...', '###')
    assert.equal(findSurface(map, 48, 1)!.row, 1)
    assert.equal(findSurface(map, 48, 17)!.row, 1)
    assert.equal(findSurface(map, 48, 32)!.row, 5)
    assert.equal(findSurface(map, 16, 16), null)
    assert.equal(findSurface(map, 16, 17)!.row, 5)
    assert.equal(findSurface(map, 16, 85), null)
})

function grid(...rows: string[]) {
    return {
        rows: rows.length,
        cols: rows[0].length,
        tileW: 32,
        tileH: 16,
        solid: (c: number, r: number) => rows[r]?.[c] === '#',
    }
}
