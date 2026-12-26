import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_BOTS, resolveParams } from './params'
import { DEFAULT_LEVEL, LEVELS, botName, isLevel, levelOf } from './levels'

test('bots of one level get different names that start with the level', () => {
    for (const { id, name } of LEVELS) {
        const names = Array.from({ length: MAX_BOTS }, (_, i) => botName(id, i))
        assert.equal(new Set(names).size, MAX_BOTS)
        assert.ok(names.every((botName) => botName.startsWith(`${name} `)))
    }
})

test('each level reacts faster and aims steadier than the one below', () => {
    const params = LEVELS.map(({ id }) => resolveParams(id))
    for (const [i, above] of params.slice(1).entries()) {
        assert.ok(above.reactionTicks < params[i].reactionTicks)
        assert.ok(above.noticeTicks < params[i].noticeTicks)
        assert.ok(above.aimWander <= params[i].aimWander)
        assert.ok(above.flickNoise < params[i].flickNoise)
    }
})

test('unknown levels fall back to the default', () => {
    assert.equal(isLevel('medium'), false)
    assert.equal(levelOf('medium').id, DEFAULT_LEVEL)
})
