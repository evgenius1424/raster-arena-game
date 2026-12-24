import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createSignaling, RoomMovedError, type SignalMessage } from './signaling'

const REPEAT = { repeatMs: 5 }

test('guest offers reach the host and each guest gets only its own answer', async () => {
    const open = bus()
    open().serve(async (sdp) => `answer-for-${sdp}`)
    const [a, b] = await Promise.all([open().exchange('a'), open().exchange('b')])
    assert.equal(a, 'answer-for-a')
    assert.equal(b, 'answer-for-b')
})

test('a guest who came before the host is answered once the host serves', async () => {
    const open = bus()
    const waiting = open().exchange('early')
    const host = open()
    await tick(12)
    host.serve(async (sdp) => `answer-for-${sdp}`)
    assert.equal(await waiting, 'answer-for-early')
})

test('a repeated offer opens one connection, even when answers get lost', async () => {
    let answersToLose = 2
    const open = bus((msg) => msg.type === 'answer' && answersToLose-- > 0)
    let connections = 0
    open().serve(async (sdp) => `${sdp}-${++connections}`)
    assert.equal(await open().exchange('offer'), 'offer-1')
    assert.equal(connections, 1)
})

test('a guest who knocks after the room moved is sent to the server', async () => {
    const open = bus()
    open().announceMove()
    await assert.rejects(open().exchange('late'), RoomMovedError)
})

test('a host hears that the room moved, also when it comes back later', async () => {
    const open = bus()
    const member = open()
    const heard = new Set<string>()
    open().serve(
        async () => undefined,
        () => heard.add('present'),
    )
    member.announceMove()
    await until(() => heard.has('present'))
    open().serve(
        async () => undefined,
        () => heard.add('returning'),
    )
    await until(() => heard.has('returning'))
})

test('nobody answering ends the wait', async () => {
    await assert.rejects(bus()().exchange('offer', 20), /No host answered/)
})

function bus(lost: (msg: SignalMessage) => boolean = () => false) {
    const listeners: ((msg: SignalMessage) => void)[] = []
    return () => {
        let own: (msg: SignalMessage) => void
        return createSignaling(
            {
                post: (msg) => {
                    if (lost(msg)) return
                    for (const l of listeners) if (l !== own) setTimeout(() => l(msg))
                },
                listen: (l) => {
                    own = l
                    listeners.push(l)
                },
                close: () => {},
            },
            REPEAT,
        )
    }
}

function tick(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

async function until(condition: () => boolean) {
    while (!condition()) await tick(1)
}
