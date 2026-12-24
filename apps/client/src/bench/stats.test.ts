import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countOver, summarize } from './stats'

test('percentiles use the nearest rank', () => {
    const values = Array.from({ length: 100 }, (_, i) => 100 - i)
    assert.deepEqual(summarize(values), { mean: 50.5, p50: 50, p95: 95, p99: 99, max: 100 })
})

test('empty samples summarize to zero', () => {
    assert.deepEqual(summarize([]), { mean: 0, p50: 0, p95: 0, p99: 0, max: 0 })
})

test('long frames are strictly over the limit', () => {
    assert.equal(countOver([8.3, 8.31, 20], 8.3), 2)
})
