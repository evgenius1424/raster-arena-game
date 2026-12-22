import type { ThemePack } from '../types'
import { PALEKH_SIZES, palekhCharacter, palekhSkinColor } from './character'
import { PALEKH_FX, PALEKH_TERRAIN, PALEKH_UI, PALEKH_WEAPON_NAMES } from './fx'
import { palekhItem } from './items'
import { bakePalekhMap, palekhBackground } from './map'
import { palekhProjectile } from './projectiles'
import { PALEKH_ROOM, PALEKH_SOUND } from './sound'
import { palekhWeapon } from './weapons'

export const palekh: ThemePack = {
    id: 'palekh',
    name: 'Palekh Tale',
    clearColor: 0x0c0a10,
    bakeMap: bakePalekhMap,
    background: palekhBackground,
    weather: {
        color: 0xffd36a,
        shade: 0xd9702c,
        slant: -0.12,
        amount: 14,
        splashColor: 0xe0a040,
        splashMs: 1600,
        snow: { sway: 9, minSpeed: 0.011, maxSpeed: 0.02, petals: true },
    },
    sizes: PALEKH_SIZES,
    skinColor: palekhSkinColor,
    character: palekhCharacter,
    lookNames: ['Bogatyr', 'Vasilisa', 'Bear', 'Ivan'],
    weapon: palekhWeapon,
    weaponName: (id) => PALEKH_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'FIREBIRD FEATHER',
    item: palekhItem,
    projectile: palekhProjectile,
    fx: PALEKH_FX,
    terrain: PALEKH_TERRAIN,
    ui: PALEKH_UI,
    sound: PALEKH_SOUND,
    room: PALEKH_ROOM,
}
