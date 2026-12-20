import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inputTicks, playbackTime } from './tickStream.js'

test('replay tracks simulation time across render rates and jittery acknowledgements', () => {
    for (const fps of [30, 50, 60, 90, 144]) {
        let predicted = 0
        let pending = []
        let ack = 0
        for (let frame = 1; frame <= fps * 10; frame++) {
            const steps = Math.floor((frame * 50) / fps) - predicted
            pending.push(...inputTicks(predicted, { key_right: true }, steps))
            predicted += steps
            // Drop some snapshots and ignore late ones.
            if (frame % 7 === 0) continue
            ack = Math.max(ack, predicted - ((frame * 13) % 12))
            pending = pending.filter((entry) => entry.seq > ack)
            assert.equal(ack + pending.length, predicted)
        }
        assert.equal(predicted, 500)
    }
})

test('catch-up repeats held movement but applies weapon edges only once', () => {
    const input = { key_right: true, weapon_scroll: 1, weapon_switch: 3 }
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
