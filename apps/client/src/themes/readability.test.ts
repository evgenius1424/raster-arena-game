import assert from 'node:assert/strict'
import test from 'node:test'
import { isReadable, measureReadability } from './readability'
import type { SolidGrid } from './types'

const rows = ['######', '#    #', '# ## #', '#    #', '######']
const map: SolidGrid = {
    cols: 6,
    rows: 5,
    tileW: 32,
    tileH: 16,
    solid: (col, row) => rows[row]?.[col] === '#',
}

test('walls in the background colour cannot be read', () => {
    const result = measureReadability(map, paint(90, 90))
    assert.equal(result.step, 0)
    assert.equal(result.weak, 100)
    assert.equal(result.misread, 50)
    assert.equal(isReadable(result), false)
})

test('light walls and dark walls count the same', () => {
    const light = measureReadability(map, paint(130, 50))
    const dark = measureReadability(map, paint(50, 130))
    assert.ok(isReadable(light))
    assert.ok(Math.abs(light.step - dark.step) < 0.001)
    assert.equal(dark.misread, 0)
})

test('a platform that melts into the background shows up as weak edges', () => {
    const result = measureReadability(
        map,
        paint(130, 50, (col, row) => row === 2 && col === 2),
    )
    assert.ok(result.weak > 0)
    assert.ok(result.misread > 0)
})

function paint(wall: number, open: number, melts = (_col: number, _row: number) => false) {
    const width = map.cols * map.tileW
    const pixels = new Uint8ClampedArray(width * map.rows * map.tileH * 4)
    for (let i = 0; i < pixels.length / 4; i++) {
        const col = Math.floor((i % width) / map.tileW)
        const row = Math.floor(i / width / map.tileH)
        const value = map.solid(col, row) && !melts(col, row) ? wall : open
        pixels.set([value, value, value, 255], i * 4)
    }
    return pixels
}
