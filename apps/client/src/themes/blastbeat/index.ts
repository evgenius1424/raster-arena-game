import { FORTISSIMO_HARMONY } from '../fortissimo/harmony'
import { FORTISSIMO_ROOM, FORTISSIMO_SOUND } from '../fortissimo/sound'
import type { ThemePack } from '../types'
import { METAL_SIZES, metalCharacter, metalSkinColor } from './character'
import { METAL_FX, METAL_TERRAIN, METAL_UI } from './fx'
import { metalItem } from './items'
import { LOOK_NAMES } from './looks'
import { ABBEY, LAKE, bakeScene, plainBackground } from './map'
import { metalProjectile } from './projectiles'
import { METAL_WEAPON_NAMES, metalWeapon } from './weapons'

export const blastbeat: ThemePack = {
    id: 'blastbeat',
    name: 'Blast Beat',
    clearColor: 0x1a0e16,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeScene(ABBEY),
    background: plainBackground('#1a0e16'),
    weather: {
        color: 0xffc890,
        shade: 0xd9805a,
        slant: 0.05,
        amount: 14,
        splashColor: 0xffc890,
        splashMs: 500,
        snow: { sway: 9, minSpeed: 0.01, maxSpeed: 0.02, embers: true },
    },
    sizes: METAL_SIZES,
    skinColor: metalSkinColor,
    character: metalCharacter,
    lookNames: LOOK_NAMES,
    weapon: metalWeapon,
    weaponName: (id) => METAL_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'OPEN THE PIT',
    item: metalItem,
    projectile: metalProjectile,
    fx: METAL_FX,
    terrain: METAL_TERRAIN,
    ui: METAL_UI,
    sound: FORTISSIMO_SOUND,
    room: FORTISSIMO_ROOM,
    harmony: FORTISSIMO_HARMONY,
}

export const breakdown: ThemePack = {
    ...blastbeat,
    id: 'breakdown',
    name: 'Breakdown',
    clearColor: 0x0c1f1c,
    bakeMap: bakeScene(LAKE),
    background: plainBackground('#0c1f1c'),
    weather: { ...blastbeat.weather!, color: 0xe6f58a, shade: 0x9fce6a, amount: 10 },
}
