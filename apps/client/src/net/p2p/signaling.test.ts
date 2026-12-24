import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createSignaling, type SignalMessage } from './signaling'

function bus() {
    const listeners: ((msg: SignalMessage) => void)[] = []
    return () => ({
        post: (msg: SignalMessage) => listeners.forEach((l) => setTimeout(() => l(msg))),
        listen: (l: (msg: SignalMessage) => void) => listeners.push(l),
        close: () => {},
    })
}

test('guest offers reach the host and each guest gets only its own answer', async () => {
    const transport = bus()
    const host = createSignaling(transport())
    host.serve(async (sdp) => `answer-for-${sdp}`)
    const a = createSignaling(transport())
    const b = createSignaling(transport())
    const [answerA, answerB] = await Promise.all([a.exchange('a'), b.exchange('b')])
    assert.equal(answerA, 'answer-for-a')
    assert.equal(answerB, 'answer-for-b')
})
