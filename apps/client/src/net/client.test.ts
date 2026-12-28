import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { mock, test } from 'node:test'

mock.method(globalThis, 'fetch', async (url: URL) => {
    return new Response(await readFile(url), { headers: { 'Content-Type': 'application/wasm' } })
})
const { Player } = await import('../game/player')
const { NetworkClient } = await import('./client')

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

test('disconnect restores the local simulation player identity before close handlers run', () => {
    const player = new Player()
    const id = player.id
    const client = new NetworkClient(player)
    client.handleMessage({ type: 'welcome', player_id: 99 })
    assert.equal(player.id, 99)
    client.disconnect()
    assert.equal(player.id, id)
})
