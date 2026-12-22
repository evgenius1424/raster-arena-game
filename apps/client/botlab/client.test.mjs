import assert from 'node:assert/strict'
import test from 'node:test'
import { loadBundle } from './load.mjs'

const { NetworkClient } = await loadBundle('../src/net/client.js')
const { applyInput } = await loadBundle('../src/game/input.js')
const { Player } = await loadBundle('../src/game/player.js')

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

test('a snapshot that arrives mid-turn does not leave the player backwards', () => {
    const client = new NetworkClient()
    const player = new Player()
    client.playerId = player.id
    client.setLocalPlayer(player)
    client.setPredictor(() => {})
    player.input.left = true
    applyInput(player)
    client.applySnapshot({
        tick: 1,
        server_time_ms: 20,
        players: [{ id: player.id, x: 0, y: 0, vx: 0, vy: 0, aim_angle: 0, facing_left: false }],
    })
    applyInput(player)
    assert.equal(player.facingLeft, true)
    assert.ok(Math.cos(player.aimAngle) < 0)
})

function snapshot(tick, ids) {
    return { tick, server_time_ms: tick * 20, players: ids.map((id) => ({ id, x: 0, y: 0 })) }
}
