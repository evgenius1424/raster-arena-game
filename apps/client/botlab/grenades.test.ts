import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadBundle } from './load.ts'

const lab = await loadBundle<typeof import('./arena')>('arena.ts')
const mapText = readFileSync(new URL('../public/maps/crucible.txt', import.meta.url), 'utf8')
const TICKS = 6000

test('bots throw grenades and then pick another weapon', () => {
    const { throws, held } = playMatch()
    assert.ok(throws >= 3, `${throws} throws`)
    assert.ok(held < TICKS * 0.2, `held for ${held} ticks`)
})

function playMatch() {
    const { GRENADE } = lab.WeaponId
    const arena = lab.createArena({ mapText, seed: 1 })
    const players = [1, 2, 3].map(() => arena.addBot({ level: 'rookie' }).player)
    let throws = 0
    let held = 0
    for (let tick = 0; tick < TICKS; tick++) {
        const before = players.map((player) => player.ammo[GRENADE])
        arena.step()
        players.forEach((player, i) => {
            if (player.ammo[GRENADE] < before[i] && player.currentWeapon === GRENADE) throws++
        })
        if (players[0].currentWeapon === GRENADE) held++
    }
    return { throws, held }
}
