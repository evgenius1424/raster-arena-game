import { test } from 'node:test'
import assert from 'node:assert/strict'
import { noteMatch, type MatchFacts } from './personalBest'

test('a first match gets a fact, not a record', () => {
    assert.equal(noteMatch(facts({ bestRun: 3 }), memory()), 'Your best life: 3 frags')
})

test('better aim than before is named with both numbers', () => {
    const store = memory()
    noteMatch(facts({ hits: 30 }), store)
    assert.equal(noteMatch(facts({ hits: 38 }), store), 'Your sharpest match yet: 38%, up from 30%')
})

test('a worse match never mentions the record it missed', () => {
    const store = memory()
    noteMatch(facts({ hits: 50, bestRun: 6 }), store)
    assert.equal(noteMatch(facts({ hits: 12, bestRun: 1 }), store), 'You landed 12 hits')
    assert.equal(noteMatch(facts({ hits: 0 }), store), '')
})

test('a handful of shots cannot set an aim record', () => {
    const store = memory()
    noteMatch(facts({ hits: 20 }), store)
    assert.equal(noteMatch(facts({ shots: 5, hits: 5 }), store), 'You landed 5 hits')
})

test('modes keep separate records and broken storage starts afresh', () => {
    const store = memory('not json')
    noteMatch(facts({ mode: 'rail', bestRun: 2 }), store)
    assert.equal(noteMatch(facts({ mode: 'duel', bestRun: 5 }), store), 'Your best life: 5 frags')
    assert.match(noteMatch(facts({ mode: 'rail', bestRun: 4 }), store), /up from 2$/)
})

function facts(changes: Partial<MatchFacts>): MatchFacts {
    return { mode: 'ffa', shots: 100, hits: 0, bestRun: 0, ...changes }
}

function memory(initial: string | null = null) {
    let value = initial
    return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) }
}
