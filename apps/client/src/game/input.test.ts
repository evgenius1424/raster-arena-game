import test from 'node:test'
import assert from 'node:assert/strict'
import '../wasm/forTests'
import { aimPitch, applyMovementInput, createInputFrame, type InputFrame } from './input'
import type { Player } from './player'

test('a run key turns the player and keeps the pitch', () => {
    const player = standing({ aimAngle: 0.4 })
    press(player, { left: true })
    assert.equal(player.facingLeft, true)
    assert.ok(Math.abs(aimPitch(player) - 0.4) < 1e-9)
})

test('look keys turn a standing player but not a gliding one', () => {
    const gliding = standing({ velocityX: 2 })
    press(gliding, { lookLeft: true })
    assert.equal(gliding.facingLeft, false)
    const still = standing()
    press(still, { lookLeft: true })
    assert.equal(still.facingLeft, true)
})

test('letting go mid-turn faces the glide', () => {
    const player = standing({ velocityX: 2 })
    press(player, { left: true })
    press(player, {})
    assert.equal(player.facingLeft, false)
    assert.ok(Math.cos(player.aimAngle) > 0)
})

test('a hit from the front does not turn a standing player', () => {
    const player = standing({ velocityX: -2 })
    press(player, {})
    assert.equal(player.facingLeft, false)
})

test('aim that points behind the player comes back in front', () => {
    const player = standing({ facingLeft: true, aimAngle: 0.3 })
    press(player, { left: true })
    assert.ok(Math.cos(player.aimAngle) < 0)
})

function standing(state?: Partial<Player>) {
    return {
        facingLeft: false,
        aimAngle: 0,
        prevAimAngle: 0,
        velocityX: 0,
        keyLeft: false,
        keyRight: false,
        ...state,
    } as Player
}

function press(player: Player, keys: Partial<InputFrame>) {
    applyMovementInput(player, { ...createInputFrame(), ...keys })
}
