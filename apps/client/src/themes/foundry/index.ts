import { FOUNDRY_HARMONY } from './harmony'
import type { ThemePack } from '../types'
import { bakeFoundryMap, foundryBackground } from './map'
import { FOUNDRY_SIZES, foundryCharacter, foundrySkinColor } from './character'
import { foundryWeapon } from './weapons'
import { foundryItem } from './items'
import { foundryProjectile } from './projectiles'
import { FOUNDRY_AMBIENCE, FOUNDRY_ROOM, FOUNDRY_SOUND } from './sound'
import { FOUNDRY_FX, FOUNDRY_TERRAIN, FOUNDRY_UI, FOUNDRY_WEAPON_NAMES } from './fx'

export const foundry: ThemePack = {
    id: 'foundry',
    name: 'Neon Foundry',
    clearColor: 0x0a1822,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeFoundryMap,
    background: foundryBackground,
    weather: {
        color: 0xffc06a,
        shade: 0xff8a45,
        slant: 0.1,
        amount: 12,
        splashColor: 0xff9a4a,
        splashMs: 1400,
        snow: { sway: 7, minSpeed: 0.006, maxSpeed: 0.012, embers: true },
    },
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
    ambience: FOUNDRY_AMBIENCE,
    room: FOUNDRY_ROOM,
    harmony: FOUNDRY_HARMONY,
}
