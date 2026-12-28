import { getWasmModuleSync } from '../wasm/client'
import type { Player } from './player'
import type { InputFrame } from './input'

export const PickupSwitch = Object.freeze({
    BETTER: 'better',
    ALWAYS: 'always',
    NEVER: 'never',
} as const)

export type PickupMode = (typeof PickupSwitch)[keyof typeof PickupSwitch]

export type WeaponTracker = ReturnType<typeof createWeaponTracker>

export function hasAmmo(player: Player, weaponId: number) {
    return player.weapons[weaponId] && player.ammo[weaponId] !== 0
}

export function createWeaponTracker() {
    return { previous: undefined as number | undefined, playerId: 0 }
}

export function chooseAutoSwitch(
    tracker: WeaponTracker,
    player: Player,
    input: InputFrame,
    mode: PickupMode,
) {
    if (tracker.playerId !== player.id || player.dead) tracker.previous = undefined
    tracker.playerId = player.id
    if (player.dead) return
    let usable = 0
    for (let id = 0; id < player.weapons.length; id++) if (hasAmmo(player, id)) usable |= 1 << id
    const previous = tracker.previous
    tracker.previous = usable
    if (input.weaponSwitch >= 0 || input.weaponScroll) return
    input.weaponSwitch = getWasmModuleSync().auto_switch(
        previous,
        usable,
        player.currentWeapon,
        input.fire,
        mode,
    )
}
