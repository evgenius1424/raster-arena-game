import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createSignaling } from './signaling.js'

function bus() {
    const listeners: ((msg: unknown) => void)[] = []
    return () => ({
        post: (msg: unknown) => listeners.forEach((l) => setTimeout(() => l(msg))),
        listen: (l: (msg: unknown) => void) => listeners.push(l),
        close: () => {},
    })
}

test('guest offers reach the host and each guest gets only its own answer', async () => {
    const transport = bus()
    const host = createSignaling(transport())
    host.serve(async (sdp: string) => `answer-for-${sdp}`)
    const a = createSignaling(transport())
    const b = createSignaling(transport())
    const [answerA, answerB] = await Promise.all([a.exchange('a'), b.exchange('b')])
    assert.equal(answerA, 'answer-for-a')
    assert.equal(answerB, 'answer-for-b')
})
