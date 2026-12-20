import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env['MAX_PLAYERS_PER_ROOM'] = '2'
const store = await import('./store.js')

const player = (sessionId: string) => ({ sessionId, joinedAt: Date.now() })
const errorOf = (result: object) => ('error' in result ? result.error : undefined)

test('member retrying join of a full room stays in it', () => {
    const id = crypto.randomUUID()
    store.createRoom(player('retry-a'), id)
    store.joinRoom(id, player('retry-b'))
    assert.equal(errorOf(store.joinRoom(id, player('retry-b'))), undefined)
    assert.equal(errorOf(store.joinRoom(id, player('retry-c'))), 'Room is full')
})

test('a session cannot create a second room', () => {
    store.createRoom(player('double'), crypto.randomUUID())
    assert.equal(errorOf(store.createRoom(player('double'), crypto.randomUUID())), 'Already in another room')
    assert.equal(store.listRooms().filter((r) => r.players.some((p) => p.sessionId === 'double')).length, 1)
})

test('retrying create keeps the guests', () => {
    const id = crypto.randomUUID()
    store.createRoom(player('host'), id)
    store.joinRoom(id, player('guest'))
    assert.equal(errorOf(store.createRoom(player('host'), id)), undefined)
    assert.equal(store.getRoom(id)?.players.length, 2)
    assert.equal(errorOf(store.createRoom(player('stranger'), id)), 'Room already exists')
    assert.equal(store.getRoom(id)?.players.length, 2)
})
