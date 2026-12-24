import assert from 'node:assert/strict'
import test from 'node:test'
import { loadBundle } from './load.ts'
import type { PlayerSnapshot, Snapshot } from '../src/net/protocol'

const { NetworkClient } =
    await loadBundle<typeof import('../src/net/client')>('../src/net/client.ts')
const { applyInput } = await loadBundle<typeof import('../src/game/input')>('../src/game/input.ts')
const { Player } = await loadBundle<typeof import('../src/game/player')>('../src/game/player.ts')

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
    client.applySnapshot(snapshot(1, [player.id]))
    applyInput(player)
    assert.equal(player.facingLeft, true)
    assert.ok(Math.cos(player.aimAngle) < 0)
})

function snapshot(tick: number, ids: number[]): Snapshot {
    const at = { x: 0, y: 0, vx: 0, vy: 0, aim_angle: 0, facing_left: false }
    return {
        tick,
        server_time_ms: tick * 20,
        players: ids.map((id) => ({ id, ...at }) as PlayerSnapshot),
    }
}
