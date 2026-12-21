import { test } from 'node:test'
import assert from 'node:assert/strict'
import { KEY_AIM_SPEED, createKeyboardAim } from './keyboard.js'

test('a tap between frames still turns for as long as the key was held', () => {
    const aim = createKeyboardAim()
    aim.read(0)
    aim.change(-1, 0)
    aim.change(0, 20)
    assert.ok(Math.abs(aim.read(32) + KEY_AIM_SPEED * 0.02) < 1e-12)
    assert.equal(aim.read(48), 0)
    aim.reset()
    assert.equal(aim.read(500), 0)
})

test('holding turns at a steady speed across frame rates', () => {
    for (const fps of [30, 60, 120, 144]) {
        const aim = createKeyboardAim()
        aim.read(0)
        aim.change(1, 0)
        let total = 0
        for (let i = 1; (i * 1000) / fps < 400; i++) total += aim.read((i * 1000) / fps)
        total += aim.read(400)
        assert.ok(Math.abs(total - KEY_AIM_SPEED * 0.4) < 1e-9)
    }
})
