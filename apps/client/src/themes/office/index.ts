import type { ThemePack } from '../types'
import { OFFICE_SIZES, officeCharacter, officeSkinColor } from './character'
import { OFFICE_FX, OFFICE_TERRAIN, OFFICE_UI, OFFICE_WEAPON_NAMES } from './fx'
import { OFFICE_HARMONY } from './harmony'
import { officeItem } from './items'
import { bakeOfficeMap, officeBackground } from './map'
import { officeProjectile } from './projectiles'
import { OFFICE_ROOM, OFFICE_SOUND } from './sound'
import { officeWeapon } from './weapons'

export const office: ThemePack = {
    id: 'office',
    name: 'Casual Friday',
    clearColor: 0x1b1a25,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeOfficeMap,
    background: officeBackground,
    weather: {
        color: 0xffe2b8,
        shade: 0xc99a78,
        slant: -0.05,
        amount: 7,
        splashColor: 0xe0a87a,
        splashMs: 1600,
        snow: { sway: 8, minSpeed: 0.004, maxSpeed: 0.008 },
    },
    sizes: OFFICE_SIZES,
    skinColor: officeSkinColor,
    character: officeCharacter,
    lookNames: ['Boss', 'Accountant', 'Intern', 'IT Support'],
    weapon: officeWeapon,
    weaponName: (id) => OFFICE_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'NO DRESS CODE',
    item: officeItem,
    projectile: officeProjectile,
    fx: OFFICE_FX,
    terrain: OFFICE_TERRAIN,
    ui: OFFICE_UI,
    sound: OFFICE_SOUND,
    room: OFFICE_ROOM,
    harmony: OFFICE_HARMONY,
}
