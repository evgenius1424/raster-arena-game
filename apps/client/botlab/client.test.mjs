import assert from 'node:assert/strict'
import test from 'node:test'
import { loadBundle } from './load.mjs'

const { NetworkClient } = await loadBundle('../src/net/client.js')

test('a late snapshot cannot bring back a player who left', () => {
    const client = new NetworkClient()
    client.applySnapshot(snapshot(1, [2, 3]))
    client.removeRemotePlayer(3)
    client.applySnapshot(snapshot(2, [2, 3]))
    client.applySnapshot(snapshot(3, [2]))
    assert.deepEqual(
        client.getRemotePlayers().map((player) => player.id),
        [2],
    )
})

function snapshot(tick, ids) {
    return { tick, server_time_ms: tick * 20, players: ids.map((id) => ({ id, x: 0, y: 0 })) }
}
