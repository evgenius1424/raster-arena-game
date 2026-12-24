import assert from 'node:assert/strict'
import test from 'node:test'
import {
    LOOK_COUNT,
    MULTIPLAYER_SKINS,
    assignOutfits,
    type Contestant,
    type WornOutfit,
} from './outfits'

const auto = (id: number, team = 0): Contestant => ({ id, team, look: null, color: null })
const combos = (outfits: Map<number, WornOutfit>) =>
    new Set([...outfits.values()].map((o) => `${o.skin}:${o.look}`)).size

test('eight automatic players are eight different combinations', () => {
    for (const ids of [
        [1, 2, 3, 4, 5, 6, 7, 8],
        [3, 9, 15, 4, 21, 27, 33, 39],
        [1, 13, 25, 37, 49, 61, 73, 85],
    ]) {
        const outfits = assignOutfits(ids.map((id) => auto(id)))
        assert.equal(combos(outfits), 8)
        assert.equal(new Set([...outfits.values()].map((o) => o.skin)).size, 6)
    }
})

test('the first player is blue in the standard look', () => {
    assert.deepEqual(assignOutfits([auto(1)]).get(1), { skin: MULTIPLAYER_SKINS[0], look: 0 })
})

test('an automatic newcomer does not change the others', () => {
    const before = assignOutfits([auto(3), auto(9)])
    const after = assignOutfits([auto(3), auto(9), auto(15)])
    for (const [id, outfit] of before) assert.deepEqual(after.get(id), outfit)
})

test('chosen outfits win over automatic ones and a taken colour gives the next free one', () => {
    const outfits = assignOutfits([
        auto(1),
        { id: 2, team: 0, look: 0, color: 0 },
        { id: 3, team: 0, look: 0, color: 0 },
    ])
    assert.deepEqual(outfits.get(2), { skin: MULTIPLAYER_SKINS[0], look: 0 })
    assert.deepEqual(outfits.get(3), { skin: MULTIPLAYER_SKINS[1], look: 0 })
    assert.notEqual(outfits.get(1)!.look, 0)
    assert.equal(combos(outfits), 3)
})

test('teams share a colour and automatic players fill the missing looks', () => {
    const team = (n: number) => [1, 2, 3, 4].map((i) => auto(i * 2 - n, n + 1))
    const players = [...team(0), ...team(1)]
    players[0].look = 2
    players[0].color = 5
    const outfits = assignOutfits(players)
    for (const mates of [players.slice(0, 4), players.slice(4)]) {
        const worn = mates.map((p) => outfits.get(p.id)!)
        assert.equal(new Set(worn.map((o) => o.skin)).size, 1)
        assert.equal(new Set(worn.map((o) => o.look)).size, LOOK_COUNT)
    }
    assert.equal(outfits.get(players[0].id)!.look, 2)
})

test('an unknown look falls back to the standard one', () => {
    assert.equal(assignOutfits([{ ...auto(2), look: 6 }]).get(2)!.look, 0)
})
