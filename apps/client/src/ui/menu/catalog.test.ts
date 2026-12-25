import test from 'node:test'
import assert from 'node:assert/strict'
import {
    cycle,
    mapAfter,
    matchRows,
    onlineMode,
    parseInvite,
    parseQuickStart,
    scoreMatch,
} from './catalog'

const THEMES = [
    { id: 'foundry', name: 'Neon Foundry' },
    { id: 'wizard', name: 'Wizard Duel' },
]
const parse = (query: string) => parseQuickStart(query, THEMES)

test('reads mode, map, theme and bots in any order', () => {
    const wanted = { mode: 'rail', map: 'spire', theme: 'wizard', bots: 3 }
    assert.deepEqual(parse('lance on spire wizard with 3 bots'), wanted)
    assert.deepEqual(parse('3bots wizard spire railgun'), wanted)
})

test('keeps two-word mode names whole', () => {
    assert.deepEqual(parse('rail arena spire'), { mode: 'rail', map: 'spire' })
    assert.deepEqual(parse('team deathmatch crucible'), { mode: 'team', map: 'crucible' })
    assert.deepEqual(parse('arena spire'), { mode: 'arena', map: 'spire' })
    assert.deepEqual(parse('rail overlook'), { mode: 'rail', map: 'overlook' })
    assert.deepEqual(parse('duel born 2 bots'), { mode: 'duel', map: 'bornagain', bots: 2 })
})

test('duel is the mode, even though a theme name contains it', () => {
    assert.deepEqual(parse('duel wizard'), { mode: 'duel', theme: 'wizard' })
})

test('one plain word is a search, a bot count is a match', () => {
    assert.equal(parse('spire'), null)
    assert.equal(parse('volume spire'), null)
    assert.deepEqual(parse('4 bots'), { bots: 4 })
    assert.deepEqual(parse('99 bots'), { bots: 7 })
    assert.deepEqual(parse('no bots'), { bots: 0 })
})

test('reads a bot level by name or by plain difficulty', () => {
    assert.deepEqual(parse('duel spire 3 rookie bots'), {
        mode: 'duel',
        map: 'spire',
        bots: 3,
        level: 'rookie',
    })
    assert.deepEqual(parse('4 potatoes'), { bots: 4, level: 'potato' })
    assert.deepEqual(parse('hard bots on spire'), { map: 'spire', level: 'veteran' })
    assert.equal(parse('nightmare'), null)
})

test('friends makes it online', () => {
    assert.deepEqual(parse('duel friends'), { mode: 'duel', online: true })
})

test('accepts only well-formed invite links', () => {
    assert.equal(parseInvite('https://x.dev/?join=abc234'), 'join=abc234')
    assert.equal(parseInvite('https://x.dev/?join=abc234&via=server'), 'join=abc234&via=server')
    assert.equal(parseInvite('https://x.dev/?join=a%26host%3Db'), null)
    assert.equal(parseInvite('join us'), null)
})

test('search ranks names over keywords and needs every word', () => {
    assert.ok(scoreMatch('spi', 'Spire', ['map']) > scoreMatch('map', 'Spire', ['map']))
    assert.ok(scoreMatch('map', 'Spire', ['map']) > 0)
    assert.equal(scoreMatch('spire duel', 'Spire', ['map']), 0)
})

test('search puts the best match first and keeps the order of equal ones', () => {
    const labels = ['Map', 'Mode', 'Bots', 'Rail Map', 'Mute']
    const rows = labels.map((label) => ({ label, keywords: label === 'Bots' ? ['many'] : [] }))
    const found = (query: string) => matchRows(query, rows).map(({ label }) => label)
    assert.deepEqual(found('m'), ['Map', 'Mode', 'Mute', 'Rail Map', 'Bots'])
    assert.deepEqual(found('ma'), ['Map', 'Rail Map', 'Bots'])
    assert.deepEqual(found('zzz'), [])
})

test('cycle wraps both ways', () => {
    assert.equal(cycle(['a', 'b', 'c'], 'c', 1), 'a')
    assert.equal(cycle(['a', 'b', 'c'], 'a', -1), 'c')
    assert.equal(mapAfter(mapAfter('crucible', -1)), 'crucible')
})

test('quick match can be typed, and friends get free-for-all instead', () => {
    assert.deepEqual(parse('quick match spire'), { mode: 'quick', map: 'spire' })
    assert.deepEqual(['quick', 'practice', 'duel'].map(onlineMode), ['ffa', 'ffa', 'duel'])
})
