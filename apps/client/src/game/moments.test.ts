import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CHAIN_MS, createMoments, type MomentKill } from './moments'

const ME = 1
const VEX = 2
const RUNE = 3
const LATER = CHAIN_MS + 1

test('a plain frag has no title', () => {
    assert.equal(titles([frag(ME, VEX)])[0], '')
})

test('frags close together chain, and a pause ends the chain', () => {
    const moments = createMoments()
    const at = (now: number) => moments.note(frag(ME, VEX), ME, now)?.title
    assert.equal(at(0), '')
    assert.equal(at(CHAIN_MS), 'Double frag')
    assert.equal(at(CHAIN_MS * 2), 'Triple frag')
    assert.equal(at(CHAIN_MS * 4), '')
})

test('payback answers two unanswered deaths to one rival, once', () => {
    assert.deepEqual(titles([frag(VEX, ME), frag(ME, VEX)]), [null, ''])
    const twice = [frag(VEX, ME), frag(RUNE, ME), frag(VEX, ME)]
    assert.deepEqual(titles([...twice, frag(ME, VEX), frag(ME, VEX)]).slice(3), ['Payback', ''])
    assert.equal(titles([...twice, frag(ME, RUNE)]).at(-1), '')
})

test('a death resets the run but keeps the best one', () => {
    const moments = createMoments()
    const run = Array.from({ length: 5 }, () => frag(ME, RUNE))
    const kills = [...run, frag(VEX, ME), frag(ME, VEX)]
    const seen = kills.map((kill, i) => moments.note(kill, ME, i * LATER)?.title)
    assert.equal(seen[4], '5 in one life')
    assert.equal(seen[6], '')
    assert.equal(moments.bestRun(), 5)
    moments.clear()
    assert.equal(moments.bestRun(), 0)
})

test('ending a rival run is worth a title', () => {
    const run = [frag(VEX, RUNE), frag(VEX, RUNE), frag(VEX, RUNE)]
    assert.equal(titles([...run, frag(ME, VEX)]).at(-1), 'Ended a run of 3')
})

test('a frag on low health is named, unless you went down too', () => {
    assert.deepEqual(titles([frag(ME, VEX, { attackerHealth: 9 })]), ['Won with 9 health'])
    assert.deepEqual(titles([frag(ME, VEX, { attackerHealth: 0 })]), [''])
})

test('a self-inflicted death owes nothing and earns nothing', () => {
    assert.deepEqual(titles([frag(null, ME), frag(ME, VEX)]), [null, ''])
})

function titles(kills: MomentKill[]) {
    const moments = createMoments()
    return kills.map((kill, i) => moments.note(kill, ME, i * LATER)?.title ?? null)
}

function frag(
    attackerId: number | null,
    victimId: number,
    changes: Partial<MomentKill> = {},
): MomentKill {
    return {
        attackerId,
        victimId,
        victim: `P${victimId}`,
        attackerHealth: 100,
        ...changes,
    }
}
