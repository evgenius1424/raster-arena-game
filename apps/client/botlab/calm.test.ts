import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadBundle } from './load.ts'

const lab = await loadBundle<typeof import('./arena')>('arena.ts')
const mapText = readFileSync(new URL('../public/maps/crucible.txt', import.meta.url), 'utf8')
const TICKS = 9000
const TICKS_PER_MINUTE = 3000

const game = playMatch()

test('bots keep a weapon instead of switching all the time', () => {
    const perMinute = game.switches / game.minutes
    assert.ok(perMinute > 1 && perMinute < 15, `${perMinute} switches per minute`)
})

test('bots crouch and wait at a perch some of the time', () => {
    const share = game.crouchedHolds / game.alive
    assert.ok(share > 0.03 && share < 0.35, `${share} of the time`)
})

test('bots throw grenades rarely, and only while crouched', () => {
    const perMinute = game.throws / game.minutes
    assert.ok(perMinute > 0.2 && perMinute < 3, `${perMinute} throws per minute`)
    assert.equal(game.standingThrows, 0)
})

function playMatch() {
    const { GRENADE } = lab.WeaponId
    const arena = lab.createArena({ mapText, seed: 1 })
    const players = [1, 2, 3].map(() => arena.addBot({ level: 'rookie' }).player)
    const total = { alive: 0, switches: 0, crouchedHolds: 0, throws: 0, standingThrows: 0 }
    for (let tick = 0; tick < TICKS; tick++) {
        const before = players.map(({ dead, currentWeapon, ammo }) => ({
            dead,
            currentWeapon,
            grenades: ammo[GRENADE],
        }))
        arena.step()
        for (const [i, player] of players.entries()) {
            if (player.dead || before[i].dead) continue
            total.alive++
            if (player.currentWeapon !== before[i].currentWeapon) total.switches++
            if (arena.bots[i].hold?.settled && player.crouch) total.crouchedHolds++
            if (player.ammo[GRENADE] >= before[i].grenades) continue
            total.throws++
            if (!player.crouch) total.standingThrows++
        }
    }
    return { ...total, minutes: total.alive / TICKS_PER_MINUTE }
}
