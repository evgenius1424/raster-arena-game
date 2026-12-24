import { WeaponId } from '../core/weaponId'
import type { ItemType } from '../game/map'

export const WEAPON_ITEM_MAP: Partial<Record<ItemType, number>> = {
    weapon_machine: WeaponId.MACHINE,
    weapon_shotgun: WeaponId.SHOTGUN,
    weapon_grenade: WeaponId.GRENADE,
    weapon_rocket: WeaponId.ROCKET,
    weapon_rail: WeaponId.RAIL,
    weapon_plasma: WeaponId.PLASMA,
    weapon_shaft: WeaponId.SHAFT,
    weapon_bfg: WeaponId.BFG,
}
