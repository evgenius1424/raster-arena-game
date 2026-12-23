import type { ThemePack } from '../types'
import { HOSPITAL_SIZES, hospitalCharacter, hospitalSkinColor } from './character'
import { HOSPITAL_FX, HOSPITAL_TERRAIN, HOSPITAL_UI, HOSPITAL_WEAPON_NAMES } from './fx'
import { HOSPITAL_HARMONY } from './harmony'
import { hospitalItem } from './items'
import { bakeHospitalMap, hospitalBackground } from './map'
import { hospitalProjectile } from './projectiles'
import { HOSPITAL_ROOM, HOSPITAL_SOUND } from './sound'
import { hospitalWeapon } from './weapons'

export const hospital: ThemePack = {
    id: 'hospital',
    name: 'Second Opinion',
    clearColor: 0x0a1d26,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeHospitalMap,
    background: hospitalBackground,
    sizes: HOSPITAL_SIZES,
    skinColor: hospitalSkinColor,
    character: hospitalCharacter,
    lookNames: ['Diagnostician', 'Surgeon', 'Intern', 'Patient'],
    weapon: hospitalWeapon,
    weaponName: (id) => HOSPITAL_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'DOUBLE SHIFT',
    item: hospitalItem,
    projectile: hospitalProjectile,
    fx: HOSPITAL_FX,
    terrain: HOSPITAL_TERRAIN,
    ui: HOSPITAL_UI,
    sound: HOSPITAL_SOUND,
    room: HOSPITAL_ROOM,
    harmony: HOSPITAL_HARMONY,
}
