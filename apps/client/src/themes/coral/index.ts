import type { ThemePack } from '../types'
import { CORAL_SIZES, coralCharacter, coralSkinColor } from './character'
import { CORAL_FX, CORAL_TERRAIN, CORAL_UI, CORAL_WEAPON_NAMES } from './fx'
import { CORAL_HARMONY } from './harmony'
import { coralItem } from './items'
import { CORAL_LOOK_NAMES } from './looks'
import { bakeCoralMap, coralBackground } from './map'
import { coralProjectile } from './projectiles'
import { CORAL_AMBIENCE, CORAL_ROOM, CORAL_SOUND } from './sound'
import { coralWeapon } from './weapons'

export const coral: ThemePack = {
    id: 'coral',
    name: 'Coral Crown',
    clearColor: 0x0c3049,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeCoralMap,
    background: coralBackground,
    weather: {
        color: 0xf2ffff,
        shade: 0xb8f4f2,
        slant: 0.04,
        amount: 22,
        splashColor: 0xe6ffff,
        splashMs: 500,
        snow: { sway: 7, minSpeed: 0.012, maxSpeed: 0.024, embers: true, bubbles: true },
    },
    sizes: CORAL_SIZES,
    skinColor: coralSkinColor,
    character: coralCharacter,
    lookNames: CORAL_LOOK_NAMES,
    weapon: coralWeapon,
    weaponName: (id) => CORAL_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'HIGH TIDE',
    item: coralItem,
    projectile: coralProjectile,
    fx: CORAL_FX,
    terrain: CORAL_TERRAIN,
    ui: CORAL_UI,
    sound: CORAL_SOUND,
    ambience: CORAL_AMBIENCE,
    room: CORAL_ROOM,
    harmony: CORAL_HARMONY,
}
