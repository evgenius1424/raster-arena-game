import assert from 'node:assert/strict'
import { test } from 'node:test'
import '../wasm/forTests'
import { Player } from '../game/player'
import { NetworkClient } from './client'

test('leaving while connecting closes the link and never opens the connection', async () => {
    const client = new NetworkClient(new Player())
    let opened = false
    let closed = false
    client.setHandlers({ onOpen: () => (opened = true) })
    const channel = {
        readyState: 'open' as const,
        send: () => {},
        close: () => (closed = true),
        addEventListener: () => {},
    }
    const connecting = client.connect({
        url: '',
        username: 'bot',
        link: { control: channel, game: channel },
    })
    client.disconnect()
    await assert.rejects(connecting, /closed/)
    assert.equal(client.isActive(), false)
    assert.equal(opened, false)
    assert.equal(closed, true)
})

test('leaving a match gives the player their offline id back', () => {
    const player = new Player()
    const offlineId = player.id
    const client = new NetworkClient(player)
    client.handleMessage({ type: 'welcome', player_id: 99 })
    assert.equal(player.id, 99)
    client.disconnect()
    assert.equal(player.id, offlineId)
})
