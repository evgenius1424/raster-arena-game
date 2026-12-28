import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadArena } from './load.ts'
import { playLastTwo, TICKS_PER_SECOND } from './lastTwo.ts'

const lab = await loadArena()
const ROUNDS = 6
const LONGEST_ROUND_S = 40
const LONGEST_STAY_S = 20

for (const map of ['crucible', 'spire', 'bornagain', 'facecontrol', 'overlook', 'caldera']) {
    test(`the last two bots of an arena round look for each other on ${map}`, () => {
        const mapText = readFileSync(new URL(`../public/maps/${map}.txt`, import.meta.url), 'utf8')
        for (let seed = 1; seed <= ROUNDS; seed++) {
            const { ticks, longestStay } = playLastTwo(lab, mapText, seed, 'rookie')
            assert.ok(ticks < LONGEST_ROUND_S * TICKS_PER_SECOND, `seed ${seed}: ${ticks} ticks`)
            assert.ok(
                longestStay < LONGEST_STAY_S * TICKS_PER_SECOND,
                `seed ${seed}: ${longestStay} ticks in one place`,
            )
        }
    })
}
