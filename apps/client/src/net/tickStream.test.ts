import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { InputMessage } from './protocol'
import { inputTicks, playbackTime } from './tickStream'

test('catch-up repeats held movement but applies weapon edges only once', () => {
    const input = { key_right: true, weapon_scroll: 1, weapon_switch: 3 } as InputMessage
    assert.deepEqual(inputTicks(4, input, 0), [])
    const batch = inputTicks(4, input, 3)
    assert.deepEqual(
        batch.map(({ seq, input: i }) => [seq, i.key_right, i.weapon_scroll, i.weapon_switch]),
        [
            [5, true, 1, 3],
            [6, true, 0, -1],
            [7, true, 0, -1],
        ],
    )
})

test('buffer growth never rewinds playback and catch-up is bounded', () => {
    assert.equal(playbackTime(900, 1000, 20), 1018)
    assert.equal(playbackTime(1200, 1000, 20), 1022)
    assert.equal(playbackTime(1020, 1000, 20), 1020)
    assert.equal(playbackTime(5000, 1000, 4000), 5000)
})
