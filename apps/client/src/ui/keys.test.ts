import assert from 'node:assert/strict'
import test from 'node:test'
import { isKey } from './keys'

const press = (key: string, code: string) => ({ key, code }) as KeyboardEvent

test('a letter shortcut works on Cyrillic and Greek layouts', () => {
    assert.ok(isKey(press('т', 'KeyN'), 'n'))
    assert.ok(isKey(press('Т', 'KeyN'), 'n'))
    assert.ok(isKey(press('ν', 'KeyN'), 'n'))
})

test('a Latin layout goes by the letter on the key', () => {
    assert.ok(isKey(press('m', 'Semicolon'), 'm'))
    assert.ok(!isKey(press(',', 'KeyM'), 'm'))
    assert.ok(isKey(press('K', 'KeyV'), 'k'))
    assert.ok(!isKey(press('t', 'KeyK'), 'k'))
})
