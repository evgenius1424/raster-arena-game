import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createKeyboardAim, selectWeapon } from './keyboard.js'
import { applyMovementInput, aimPitch, createInputFrame } from './input.js'

test('short taps between frames register once and reversing restarts fine aim', () => {
    const aim = createKeyboardAim()
    aim.change(-1, 0)
    aim.change(0, 20)
    const tap = aim.read(32)
    assert.ok(tap < 0 && tap > -Math.PI / 180)
    assert.equal(aim.read(48), 0)
    aim.change(1, 50)
    for (let t = 100; t <= 300; t += 50) aim.read(t)
    aim.change(-1, 300)
    assert.equal(aim.read(320), tap)
    aim.reset()
    assert.equal(aim.read(500), 0)
})

test('holds cover 56.4 degrees in 400ms across frame rates', () => {
    for (const fps of [30, 60, 120, 144]) {
        const aim = createKeyboardAim()
        aim.change(1, 0)
        let total = 0
        for (let i = 1; (i * 1000) / fps < 400; i++) total += aim.read((i * 1000) / fps)
        total += aim.read(400)
        assert.ok(Math.abs((total * 180) / Math.PI - 56.4) < 1e-8)
    }
})

test('running turns the player and preserves pitch even with opposite look held', () => {
    const player = { facingLeft: false, aimAngle: -0.3 }
    applyMovementInput(player, { ...createInputFrame(), left: true, lookRight: true })
    assert.equal(player.facingLeft, true)
    assert.ok(Math.abs(aimPitch(player) + 0.3) < 1e-8)
})

test('both hands cycle in order past missing or empty weapons and wrap to melee', () => {
    const player = {
        currentWeapon: 0,
        weapons: [true, true, false, true, true],
        ammo: [-1, 0, 9, 3, 7],
    }
    assert.equal(selectWeapon(player, ['KeyE']), 3)
    assert.equal(selectWeapon(player, ['Comma']), 4)
    assert.equal(selectWeapon(player, ['KeyQ', 'Period']), 0)
    assert.equal(selectWeapon(player, ['Digit4', 'KeyE']), 4)
    assert.equal(selectWeapon(player, ['Digit3']), -1)
})
