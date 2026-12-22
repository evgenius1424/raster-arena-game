import assert from 'node:assert/strict'
import test from 'node:test'
import { MULTIPLAYER_SKINS, assignSkins } from './skins'

test('players look different until the skins run out', () => {
    const skins = assignSkins([3, 9, 15, 4, 21, 27])
    assert.equal(new Set(skins.values()).size, MULTIPLAYER_SKINS.length)
    assert.equal(assignSkins([1, 7, 13, 19, 25, 31, 37, 43]).size, 8)
})

test('a new player does not change the others', () => {
    const before = assignSkins([3, 9])
    const after = assignSkins([3, 9, 15])
    for (const [id, skin] of before) assert.equal(after.get(id), skin)
})
