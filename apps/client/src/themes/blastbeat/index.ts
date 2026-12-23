import { FORTISSIMO_HARMONY } from '../fortissimo/harmony'
import { FORTISSIMO_ROOM, FORTISSIMO_SOUND } from '../fortissimo/sound'
import type { ThemePack } from '../types'
import { METAL_SIZES, metalCharacter, metalSkinColor } from './character'
import { METAL_FX, METAL_TERRAIN, METAL_UI } from './fx'
import { metalItem } from './items'
import { LOOK_NAMES } from './looks'
import { ABBEY, bakeScene, plainBackground } from './map'
import { metalProjectile } from './projectiles'
import { METAL_WEAPON_NAMES, metalWeapon } from './weapons'

export const blastbeat: ThemePack = {
    id: 'blastbeat',
    name: 'Black Rose Breakdown',
    clearColor: 0x130d1a,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeScene(ABBEY),
    background: plainBackground('#130d1a'),
    weather: {
        color: 0xcfc4ee,
        shade: 0x5b5078,
        slant: -0.06,
        amount: 38,
        splashColor: 0xb8aee0,
        splashMs: 200,
    },
    sizes: METAL_SIZES,
    skinColor: metalSkinColor,
    character: metalCharacter,
    lookNames: LOOK_NAMES,
    weapon: metalWeapon,
    weaponName: (id) => METAL_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'DEAR DIARY',
    item: metalItem,
    projectile: metalProjectile,
    fx: METAL_FX,
    terrain: METAL_TERRAIN,
    ui: METAL_UI,
    sound: FORTISSIMO_SOUND,
    room: FORTISSIMO_ROOM,
    harmony: FORTISSIMO_HARMONY,
}
