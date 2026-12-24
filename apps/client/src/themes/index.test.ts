import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getTheme } from './index'

test('an unknown theme name falls back to the default theme', () => {
    for (const id of [null, '', 'no-such-theme', 'constructor', '__proto__'])
        assert.equal(getTheme(id).id, 'foundry')
    assert.equal(getTheme('coral').id, 'coral')
})
