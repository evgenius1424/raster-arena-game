import assert from 'node:assert/strict'
process.env.MAX_PLAYERS_PER_ROOM = '2'
const s = await import('../apps/server/src/store.ts')
const p = sessionId => ({sessionId, joinedAt: Date.now()})
const [a,b] = [crypto.randomUUID(),crypto.randomUUID()]
s.createRoom(p('A'),a)
s.joinRoom(a,p('B'))
const retry = s.joinRoom(a,p('B'))
assert.equal(retry.error,'Room is full')
console.log('Member retry ->',retry.error)
s.createRoom(p('A'),b)
assert.equal(s.listRooms().filter(r=>r.players.some(x=>x.sessionId==='A')).length,2)
console.log('Create twice -> A in both rooms')
s.createRoom(p('A'),a)
assert.equal(s.getRoom(a).players.length,1)
console.log('Retry create -> B missing')
process.exit(0)
