import assert from 'node:assert/strict'
import { test } from 'node:test'

import { parseFrames } from './hostSim.js'

test('parseFrames splits the host frame stream into per-peer messages', () => {
    const bytes = new Uint8Array([
        1, 7, 0, 0, 0, 2, 0, 0, 0, 0x81, 0x82, 0, 9, 0, 0, 0, 1, 0, 0, 0, 0x85,
    ])
    const frames = parseFrames(bytes.buffer)
    assert.equal(frames.length, 2)
    assert.deepEqual(
        frames.map((f) => [f.reliable, f.peer, [...f.bytes]]),
        [
            [true, 7, [0x81, 0x82]],
            [false, 9, [0x85]],
        ],
    )
})
