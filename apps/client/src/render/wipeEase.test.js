import assert from 'node:assert/strict'
import { test } from 'node:test'
import { easeWipe } from './wipeEase'

test('the wipe starts at rest, never turns back and ends full', () => {
    assert.ok(easeWipe(0) < 0.001)
    assert.ok(easeWipe(1) > 0.999)
    for (let t = 0.05; t <= 1; t += 0.05) assert.ok(easeWipe(t) >= easeWipe(t - 0.05))
})
