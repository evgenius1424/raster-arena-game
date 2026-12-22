import assert from 'node:assert/strict'
import test from 'node:test'

const saved = new Map<string, string>()
Object.assign(globalThis, {
    location: { search: '' },
    localStorage: {
        getItem: (key: string) => saved.get(key) ?? null,
        setItem: (key: string, value: string) => saved.set(key, value),
    },
})
let page = 0

test('a rename shows at once and survives a reload', async () => {
    const tab = await openPage()
    tab.savePlayerName('  Evgenii ')
    assert.equal(tab.playerName(), 'Evgenii')
    assert.equal((await openPage()).playerName(), 'Evgenii')
})

test('a rename wins over the name in the link', async () => {
    location.search = '?name=Guest'
    const tab = await openPage()
    assert.equal(tab.playerName(), 'Guest')
    tab.savePlayerName('Evgenii')
    assert.equal(tab.playerName(), 'Evgenii')
    location.search = ''
})

test('an empty name keeps the old one', async () => {
    saved.set('ra-name', 'Evgenii')
    const tab = await openPage()
    assert.equal(tab.savePlayerName('   '), 'Evgenii')
})

test('old random codes become readable names', async () => {
    saved.set('ra-name', 'player-ab3d')
    const name = (await openPage()).playerName()
    assert.match(name, /^[A-Z][a-z]+ [A-Z][a-z]+$/)
    assert.equal((await openPage()).playerName(), name)
})

test('long names are cut between characters', async () => {
    const { cleanName } = await openPage()
    assert.equal(cleanName('🦊'.repeat(30)), '🦊'.repeat(24))
    assert.equal(cleanName('a\u202eb\n'), 'ab')
})

function openPage(): Promise<typeof import('./playerName')> {
    return import(`./playerName?page=${page++}`)
}
