import type { ThemePack } from '../types'
import { bakeFoundryMap } from './map'
import { foundryBackground } from './background'
import { FOUNDRY_SIZES, foundryCharacter, foundrySkinColor } from './character'
import { foundryWeapon } from './weapons'
import { foundryItem } from './items'
import { foundryProjectile } from './projectiles'
import { FOUNDRY_ROOM, FOUNDRY_SOUND } from './sound'
import { FOUNDRY_FX, FOUNDRY_TERRAIN, FOUNDRY_UI, FOUNDRY_WEAPON_NAMES } from './fx'

export const foundry: ThemePack = {
    id: 'foundry',
    name: 'Neon Foundry',
    clearColor: 0x05060a,
    bakeMap: bakeFoundryMap,
    background: foundryBackground,
    sizes: FOUNDRY_SIZES,
    skinColor: foundrySkinColor,
    character: foundryCharacter,
    weapon: foundryWeapon,
    weaponName: (id) => FOUNDRY_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'OVERDRIVE',
    item: foundryItem,
    projectile: foundryProjectile,
    fx: FOUNDRY_FX,
    terrain: FOUNDRY_TERRAIN,
    ui: FOUNDRY_UI,
    sound: FOUNDRY_SOUND,
    room: FOUNDRY_ROOM,
}
