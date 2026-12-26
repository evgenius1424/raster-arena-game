import { WIZARD_HARMONY } from './harmony'
import type { ThemePack } from '../types'
import { bakeWizardMap, wizardBackground } from './map'
import { WIZARD_SIZES, wizardCharacter, wizardSkinColor } from './character'
import { WIZARD_LOOK_NAMES } from './looks'
import { wizardWeapon } from './weapons'
import { wizardItem } from './items'
import { wizardProjectile } from './projectiles'
import { WIZARD_AMBIENCE, WIZARD_ROOM, WIZARD_SOUND } from './sound'
import { WIZARD_FX, WIZARD_TERRAIN, WIZARD_UI, WIZARD_WEAPON_NAMES } from './fx'

export const wizard: ThemePack = {
    id: 'wizard',
    name: 'Wizard Duel',
    clearColor: 0x0b1024,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeWizardMap,
    background: wizardBackground,
    weather: {
        color: 0xd8ff9a,
        shade: 0x7fe0b0,
        slant: 0.08,
        amount: 10,
        splashColor: 0xb8f090,
        splashMs: 1400,
        snow: { sway: 10, minSpeed: 0.004, maxSpeed: 0.009, embers: true },
    },
    sizes: WIZARD_SIZES,
    skinColor: wizardSkinColor,
    character: wizardCharacter,
    lookNames: WIZARD_LOOK_NAMES,
    weapon: wizardWeapon,
    weaponName: (id) => WIZARD_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'ENCHANTED',
    item: wizardItem,
    projectile: wizardProjectile,
    fx: WIZARD_FX,
    terrain: WIZARD_TERRAIN,
    ui: WIZARD_UI,
    sound: WIZARD_SOUND,
    ambience: WIZARD_AMBIENCE,
    room: WIZARD_ROOM,
    harmony: WIZARD_HARMONY,
}
