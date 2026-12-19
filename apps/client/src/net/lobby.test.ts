import assert from 'node:assert/strict'
import { test } from 'node:test'

import { SERVER_MAX_PING_MS, chooseTransport, probeServer } from './lobby.js'

const server = (pingMs: number, open = true) => ({ reachable: true, open, pingMs })
const offline = { reachable: false, open: false, pingMs: null }

test('auto picks the server when it answers quickly', () => {
    assert.equal(chooseTransport(server(40)), 'server')
    assert.equal(chooseTransport(server(SERVER_MAX_PING_MS)), 'server')
})

test('auto falls back to the browser host when the server is slow, closed or offline', () => {
    assert.equal(chooseTransport(server(SERVER_MAX_PING_MS + 1)), 'p2p')
    assert.equal(chooseTransport(server(20, false)), 'p2p')
    assert.equal(chooseTransport(offline), 'p2p')
    assert.equal(chooseTransport(null), 'p2p')
})

test('an explicit preference wins when it can be honoured', () => {
    assert.equal(chooseTransport(server(400), 'server'), 'server')
    assert.equal(chooseTransport(offline, 'server'), 'p2p')
    assert.equal(chooseTransport(server(10), 'p2p'), 'p2p')
})

test('probe reports an unreachable server', async () => {
    const probe = await probeServer({ force: true, baseUrl: 'http://127.0.0.1:9' })
    assert.equal(probe.reachable, false)
})
