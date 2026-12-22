import { FOUNDRY_SOUND, FOUNDRY_ROOM } from '../foundry/sound'
import { noirWeapon } from './weapons'
import { noirItem } from './items'
import { noirProjectile } from './projectiles'
import type { ThemePack } from '../types'
import { noirCharacter, noirSkinColor, NOIR_SIZES } from './character'
import { NOIR_FX, NOIR_UI, NOIR_WEAPON_NAMES } from './fx'
import { bakeNoirMap, noirBackground } from './map'

export const noir: ThemePack = {
    weapon: noirWeapon,
    item: noirItem,
    projectile: noirProjectile,
    weaponName: (id) => NOIR_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'HARD-BOILED',
    sound: FOUNDRY_SOUND,
    room: FOUNDRY_ROOM,
    id: 'noir',
    name: 'Rain Noir',
    weather: {
        color: 0xeff8ff,
        shade: 0x52647a,
        slant: -0.065,
        amount: 112,
        splashColor: 0xc2e3ff,
        splashMs: 105,
    },
    clearColor: 0x101217,
    bakeMap: bakeNoirMap,
    background: noirBackground,
    sizes: NOIR_SIZES,
    skinColor: noirSkinColor,
    character: noirCharacter,
    fx: NOIR_FX,
    ui: NOIR_UI,
}
