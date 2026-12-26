import type { ThemePack } from '../types'
import { FORTISSIMO_SIZES, fortissimoCharacter, fortissimoSkinColor } from './character'
import { FORTISSIMO_FX, FORTISSIMO_TERRAIN, FORTISSIMO_UI, FORTISSIMO_WEAPON_NAMES } from './fx'
import { FORTISSIMO_HARMONY } from './harmony'
import { fortissimoItem } from './items'
import { bakeFortissimoMap, fortissimoBackground } from './map'
import { fortissimoProjectile } from './projectiles'
import { FORTISSIMO_AMBIENCE, FORTISSIMO_ROOM, FORTISSIMO_SOUND } from './sound'
import { fortissimoWeapon } from './weapons'

export const fortissimo: ThemePack = {
    id: 'fortissimo',
    name: 'Fortissimo',
    clearColor: 0x1c0b14,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeFortissimoMap,
    background: fortissimoBackground,
    weather: {
        color: 0xffe0a8,
        shade: 0xc98a4a,
        slant: -0.08,
        amount: 7,
        splashColor: 0xe0a85a,
        splashMs: 1600,
        snow: { sway: 8, minSpeed: 0.004, maxSpeed: 0.008 },
    },
    sizes: FORTISSIMO_SIZES,
    skinColor: fortissimoSkinColor,
    character: fortissimoCharacter,
    lookNames: ['Maestro', 'Diva', 'Soloist', 'Timpanist'],
    weapon: fortissimoWeapon,
    weaponName: (id) => FORTISSIMO_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'STANDING OVATION',
    item: fortissimoItem,
    projectile: fortissimoProjectile,
    fx: FORTISSIMO_FX,
    terrain: FORTISSIMO_TERRAIN,
    ui: FORTISSIMO_UI,
    sound: FORTISSIMO_SOUND,
    ambience: FORTISSIMO_AMBIENCE,
    room: FORTISSIMO_ROOM,
    harmony: FORTISSIMO_HARMONY,
}
