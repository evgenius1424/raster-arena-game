import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseFx, quality, readProfile, resolveQuality, setQuality } from './quality'

test('the URL wins over the saved profile, and unknown names fall back to high', () => {
    assert.equal(readProfile('', null), 'high')
    assert.equal(readProfile('', 'low'), 'low')
    assert.equal(readProfile('?quality=ultra', 'low'), 'ultra')
    assert.equal(readProfile('?quality=toString', null), 'high')
})

test('a bench run ignores the saved profile', () => {
    assert.equal(readProfile('?bench=empty', 'low'), 'high')
    assert.equal(readProfile('?bench=empty&quality=low', 'ultra'), 'low')
})

test('fx flags override the profile in both directions', () => {
    const flags = parseFx('-lights, +smoke,shadows,,-')
    assert.deepEqual(flags, { lights: false, smoke: true, shadows: true })
    assert.deepEqual(resolveQuality('high', { lights: false }).fx, {
        props: true,
        ragdoll: true,
        decals: true,
        lights: false,
        smoke: true,
        rain: true,
        shadows: true,
    })
    assert.equal(resolveQuality('low', { lights: true }).fx.lights, true)
})

test('switching the profile updates the live object render code reads', () => {
    const live = quality
    setQuality('low')
    assert.equal(live.profile, 'low')
    assert.equal(live.fx.lights, false)
    assert.equal(live.fx.ragdoll, false)
    assert.equal(live.fx.shadows, 'simple')
    setQuality('nonsense')
    assert.equal(live.profile, 'low')
    setQuality('high')
    assert.equal(live.fx.lights, true)
    assert.equal(live.fx.shadows, true)
    for (const profile of ['low', 'high', 'ultra'] as const)
        assert.equal(resolveQuality(profile, parseFx('-shadows')).fx.shadows, false)
})
