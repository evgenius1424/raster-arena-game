import { WeaponId } from '../core/weaponId'
import { PhysicsConstants } from './physics'

export const ITEM_DEFS = {
    health5: { kind: 'health', amount: 5, max: PhysicsConstants.MAX_HEALTH },
    health25: { kind: 'health', amount: 25, max: PhysicsConstants.MAX_HEALTH },
    health50: { kind: 'health', amount: 50, max: PhysicsConstants.MAX_HEALTH },
    health100: { kind: 'health', amount: 100, max: PhysicsConstants.MEGA_HEALTH },
    armor50: { kind: 'armor', amount: 50 },
    armor100: { kind: 'armor', amount: 100 },
    boost: { kind: 'boost' },
    weapon_machine: { kind: 'weapon', weaponId: WeaponId.MACHINE },
    weapon_shotgun: { kind: 'weapon', weaponId: WeaponId.SHOTGUN },
    weapon_grenade: { kind: 'weapon', weaponId: WeaponId.GRENADE },
    weapon_rocket: { kind: 'weapon', weaponId: WeaponId.ROCKET },
    weapon_rail: { kind: 'weapon', weaponId: WeaponId.RAIL },
    weapon_plasma: { kind: 'weapon', weaponId: WeaponId.PLASMA },
    weapon_shaft: { kind: 'weapon', weaponId: WeaponId.SHAFT },
    weapon_bfg: { kind: 'weapon', weaponId: WeaponId.BFG },
}

export function itemPosition(item) {
    return {
        x: item.col * PhysicsConstants.TILE_W + PhysicsConstants.TILE_W / 2,
        y: item.row * PhysicsConstants.TILE_H + PhysicsConstants.TILE_H / 2,
    }
}
