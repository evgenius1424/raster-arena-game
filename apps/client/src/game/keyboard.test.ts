import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FINE_AIM_SPEED, STEADY_AIM_SPEED, createKeyboardAim } from './keyboard'

const FRAME_RATES = [30, 60, 120, 144]

test('a tap between frames still turns for as long as the key was held', () => {
    const aim = createKeyboardAim()
    aim.read(0)
    aim.change(-1, 0)
    aim.change(0, 20)
    assertClose(aim.read(32), -FINE_AIM_SPEED * 0.02)
    assert.equal(aim.read(48), 0)
    aim.reset()
    assert.equal(aim.read(500), 0)
})

test('a tap nudges the aim and a hold turns it, at any frame rate', () => {
    for (const fps of FRAME_RATES) {
        assertClose(degrees(hold(80, fps)), 3.6)
        assertClose(degrees(hold(100, fps)), 4.5)
        assertClose(degrees(hold(150, fps)), 9.35)
        assertClose(degrees(hold(900, fps)), 149 * 0.9 - 13)
    }
})

test('a long hold keeps the steady speed', () => {
    assertClose(hold(500, 60) - hold(400, 60), STEADY_AIM_SPEED * 0.1)
})

test('every new press and every reversal starts fine again', () => {
    const aim = createKeyboardAim()
    aim.read(0)
    aim.change(1, 0)
    for (let t = 50; t <= 400; t += 50) aim.read(t)
    aim.change(-1, 400)
    assertClose(aim.read(420), -FINE_AIM_SPEED * 0.02)
    for (let t = 450; t <= 800; t += 50) aim.read(t)
    aim.change(0, 800)
    aim.read(800)
    aim.change(-1, 830)
    assertClose(aim.read(850), -FINE_AIM_SPEED * 0.02)
})

function hold(ms: number, fps: number) {
    const aim = createKeyboardAim()
    aim.read(0)
    aim.change(1, 0)
    let total = 0
    for (let i = 1; (i * 1000) / fps < ms; i++) total += aim.read((i * 1000) / fps)
    aim.change(0, ms)
    return total + aim.read(ms + 5)
}

function degrees(radians: number) {
    return (radians * 180) / Math.PI
}

function assertClose(actual: number, expected: number) {
    assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`)
}
