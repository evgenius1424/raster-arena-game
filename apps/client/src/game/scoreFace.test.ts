import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scoreFace, type MatchView, type Standing } from './scoreFace'

const LIVE: MatchView = {
    phase: 'live',
    leftMs: 125_000,
    fragLimit: 20,
    teams: false,
    teamScores: [0, 0],
    rules: { rounds: false },
    drain: false,
}
const PLAYERS: Standing[] = [
    { name: 'Rookie Nyx', local: false, frags: 9, rounds: 1 },
    { name: 'Rook', local: false, frags: 7, rounds: 0 },
    { name: 'Me', local: true, frags: 5, rounds: 2 },
]

test('the clock counts minutes, then tenths in the last ten seconds', () => {
    const clock = (over: Partial<MatchView>) => scoreFace({ ...LIVE, ...over }, PLAYERS).clock
    assert.equal(clock({}), '2:05')
    assert.equal(clock({ leftMs: 59_001 }), '1:00')
    assert.equal(clock({ leftMs: 9_640 }), '9.7')
    assert.equal(clock({ leftMs: null }), '0:01')
    assert.equal(clock({ phase: 'countdown', leftMs: 2_100 }), '3')
    assert.equal(clock({ phase: 'warmup', leftMs: null }), 'WARM-UP')
    assert.equal(clock({ phase: 'overtime', leftMs: null }), 'OT')
    assert.equal(clock({ phase: 'ended' }), '0:00')
})

test('you play the best rival, or the best two play each other', () => {
    const [you, rival] = scoreFace(LIVE, PLAYERS).sides
    assert.deepEqual(you, { label: 'YOU', score: 5, fill: 0.25 })
    assert.deepEqual(rival, { label: 'NYX', score: 9, fill: 0.45 })
    const watching = scoreFace(LIVE, PLAYERS.slice(0, 2)).sides
    assert.deepEqual(
        watching.map((s) => s.score),
        [9, 7],
    )
})

test('rounds count wins and teams show red against blue', () => {
    const rounds = scoreFace({ ...LIVE, rules: { rounds: true } }, PLAYERS).sides
    assert.deepEqual(
        rounds.map((s) => [s.score, s.fill]),
        [
            [2, 1],
            [1, 0],
        ],
    )
    const teams = scoreFace({ ...LIVE, teams: true, teamScores: [4, 11] }, PLAYERS).sides
    assert.deepEqual(
        teams.map((s) => [s.label, s.score]),
        [
            ['RED', 4],
            ['BLUE', 11],
        ],
    )
})
