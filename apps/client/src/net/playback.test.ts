import test from 'node:test'
import assert from 'node:assert/strict'
import type { Player } from '../game/player'
import { Playback } from './playback'
import type { PlayerSnapshot, Snapshot } from './protocol'
import { applyInterpolatedState } from './playerState'
import { adaptTuning, chooseProfile, tuningFor } from './tuning'

const TICK_MS = 20
const calm = {
    extrapolationMs: 0,
    jitterMs: 2,
    underrunBoostMs: 0,
    staleSnapshots: 0,
    unackedInputs: 1,
    correctionErrorUnits: 0,
}

test('remote players move between two snapshots', () => {
    const playback = started()
    for (let tick = 0; tick <= 20; tick += 2) playback.insert(snapshot(tick, tick * 10), TICK_MS)
    const player = {} as Player
    playback.apply(400, new Map([[7, player]]), TICK_MS)
    assert.equal(player.x, playback.renderServerTimeMs / 2)
})

test('a remote player turns at once and never aims behind', () => {
    const playback = started()
    for (let tick = 0; tick <= 20; tick += 2) {
        const left = tick > 10
        const entry = snapshot(tick, 0)
        Object.assign(entry.players[0], { facing_left: left, aim_angle: left ? Math.PI : 0 })
        playback.insert(entry, TICK_MS)
    }
    const player = { aimAngle: 0, facingLeft: false } as Player
    for (let now = 0; now <= 480; now += 7) {
        playback.apply(now, new Map([[7, player]]), TICK_MS)
        assert.equal(Math.cos(player.aimAngle) < 0, player.facingLeft)
    }
    assert.equal(player.facingLeft, true)
})

test('late snapshots are kept in tick order and counted as stale', () => {
    const playback = started()
    for (const tick of [2, 6, 4]) playback.insert(snapshot(tick, 0), TICK_MS)
    assert.deepEqual(
        playback.buffer.map((entry) => entry.tick),
        [2, 4, 6],
    )
    assert.equal(playback.staleSnapshots, 1)
})

test('extrapolation stops at its limit when snapshots stop', () => {
    const playback = started()
    playback.insert(snapshot(5, 0, 1), TICK_MS)
    const player = {} as Player
    playback.apply(5000, new Map([[7, player]]), TICK_MS)
    assert.equal(playback.extrapolationMs, playback.tuning.maxExtrapolationMs)
    assert.equal(player.x, playback.extrapolationMs / TICK_MS)
})

test('a worse link picks a steadier profile and moves towards it', () => {
    assert.equal(chooseProfile(calm), 'aggressive')
    assert.equal(chooseProfile({ ...calm, jitterMs: 10 }), 'balanced')
    const bad = { ...calm, jitterMs: 30 }
    assert.equal(chooseProfile(bad), 'stable')
    const before = tuningFor('balanced')
    assert.ok(adaptTuning(before, 'stable', bad).interpMaxMs > before.interpMaxMs)
})

function started() {
    const playback = new Playback()
    playback.handlePong({ client_time_ms: 0, server_time_ms: 0 }, 0)
    return playback
}

function snapshot(tick: number, x: number, vx = 0): Snapshot {
    const state = { id: 7, x, y: 0, vx, vy: 0 } as PlayerSnapshot
    return { tick, server_time_ms: tick * TICK_MS, players: [state] }
}

test('a remote player who teleports appears at the exit without crossing the map', () => {
    const player = { x: 0, y: 0, aimAngle: 0 } as Player
    const at = (x: number) =>
        ({ x, y: 100, vx: 0, vy: 0, aim_angle: 0, facing_left: false }) as PlayerSnapshot
    applyInterpolatedState(player, at(40), at(500), 0.25)
    assert.equal(player.x, 500)
    assert.equal(player.prevX, 500)
    applyInterpolatedState(player, at(500), at(510), 0.5)
    assert.equal(player.x, 505)
})
