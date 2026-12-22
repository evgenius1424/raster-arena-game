import type { ThemePack } from '../types'
import { bakeWizardMap } from './map'
import { wizardBackground } from './background'
import { WIZARD_SIZES, wizardCharacter, wizardSkinColor } from './character'
import { wizardWeapon } from './weapons'
import { wizardItem } from './items'
import { wizardProjectile } from './projectiles'
import { WIZARD_ROOM, WIZARD_SOUND } from './sound'
import { WIZARD_FX, WIZARD_TERRAIN, WIZARD_UI, WIZARD_WEAPON_NAMES } from './fx'

export const wizard: ThemePack = {
    id: 'wizard',
    name: 'Wizard Duel',
    clearColor: 0x06050c,
    bakeMap: bakeWizardMap,
    background: wizardBackground,
    sizes: WIZARD_SIZES,
    skinColor: wizardSkinColor,
    character: wizardCharacter,
    weapon: wizardWeapon,
    weaponName: (id) => WIZARD_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'ENCHANTED',
    item: wizardItem,
    projectile: wizardProjectile,
    fx: WIZARD_FX,
    terrain: WIZARD_TERRAIN,
    ui: WIZARD_UI,
    sound: WIZARD_SOUND,
    room: WIZARD_ROOM,
}
