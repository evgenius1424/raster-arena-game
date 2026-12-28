import { mock } from 'node:test'
import { readFile } from 'node:fs/promises'
import { initWasm } from '../wasm/client'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PickupSwitch, chooseAutoSwitch, createWeaponTracker } from './weaponChoice'
import { createInputFrame } from './input'
import type { Player } from './player'

const DEFAULT_AMMO = [-1, 100, 0, 0, 0, 0, 0, 0, 0]

mock.method(
    globalThis,
    'fetch',
    async (url: URL) =>
        new Response(await readFile(url), { headers: { 'Content-Type': 'application/wasm' } }),
)
await initWasm()

test('picking up a stronger weapon switches to it', () => {
    const { player, tracker, input } = setup()
    give(player, 4, 5)
    chooseAutoSwitch(tracker, player, input, PickupSwitch.BETTER)
    assert.equal(input.weaponSwitch, 4)
})

test('picking up a weaker weapon keeps the current one unless set to always', () => {
    const { player, tracker, input } = setup()
    player.currentWeapon = 4
    give(player, 4, 5)
    chooseAutoSwitch(tracker, player, input, PickupSwitch.BETTER)
    give(player, 3, 5)
    chooseAutoSwitch(tracker, player, input, PickupSwitch.BETTER)
    assert.equal(input.weaponSwitch, -1)
    give(player, 2, 5)
    chooseAutoSwitch(tracker, player, input, PickupSwitch.ALWAYS)
    assert.equal(input.weaponSwitch, 2)
})

test('never mode ignores pickups', () => {
    const { player, tracker, input } = setup()
    give(player, 8, 2)
    chooseAutoSwitch(tracker, player, input, PickupSwitch.NEVER)
    assert.equal(input.weaponSwitch, -1)
})

test('running dry switches to the best weapon with ammo', () => {
    const { player, tracker, input } = setup()
    give(player, 2, 5)
    give(player, 4, 1)
    player.currentWeapon = 4
    chooseAutoSwitch(tracker, player, input, PickupSwitch.NEVER)
    player.ammo[4] = 0
    chooseAutoSwitch(tracker, player, input, PickupSwitch.NEVER)
    assert.equal(input.weaponSwitch, 2)
})

test('respawning with the default loadout does not count as a pickup', () => {
    const { player, tracker, input } = setup()
    player.dead = true
    chooseAutoSwitch(tracker, player, input, PickupSwitch.ALWAYS)
    player.dead = false
    player.currentWeapon = 1
    chooseAutoSwitch(tracker, player, input, PickupSwitch.ALWAYS)
    assert.equal(input.weaponSwitch, -1)
})

function setup() {
    const player = makePlayer()
    const tracker = createWeaponTracker()
    const input = createInputFrame()
    chooseAutoSwitch(tracker, player, input, PickupSwitch.BETTER)
    return { player, tracker, input }
}

function makePlayer() {
    return {
        dead: false,
        currentWeapon: 1,
        ammo: [...DEFAULT_AMMO],
        weapons: DEFAULT_AMMO.map((a) => a !== 0),
    } as Player
}

function give(player: Player, id: number, ammo: number) {
    player.weapons[id] = true
    player.ammo[id] += ammo
}
