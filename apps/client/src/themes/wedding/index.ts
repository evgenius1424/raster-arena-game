import type { ThemePack } from '../types'
import { WEDDING_SIZES, weddingCharacter, weddingSkinColor } from './character'
import { WEDDING_FX, WEDDING_TERRAIN, WEDDING_UI, WEDDING_WEAPON_NAMES } from './fx'
import { WEDDING_HARMONY } from './harmony'
import { weddingItem } from './items'
import { bakeWeddingMap, weddingBackground } from './map'
import { weddingProjectile } from './projectiles'
import { WEDDING_ROOM, WEDDING_SOUND } from './sound'
import { weddingWeapon } from './weapons'

export const wedding: ThemePack = {
    id: 'wedding',
    name: 'Plus One',
    clearColor: 0x1b1628,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeWeddingMap,
    background: weddingBackground,
    weather: {
        color: 0xff9cc0,
        shade: 0xc4507f,
        slant: -0.12,
        amount: 12,
        splashColor: 0xe87aa4,
        splashMs: 1600,
        snow: { sway: 9, minSpeed: 0.006, maxSpeed: 0.012, petals: true },
    },
    sizes: WEDDING_SIZES,
    skinColor: weddingSkinColor,
    character: weddingCharacter,
    lookNames: ['Bride', 'Groom', 'Content Creator', 'The Ex'],
    weapon: weddingWeapon,
    weaponName: (id) => WEDDING_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'OPEN BAR',
    item: weddingItem,
    projectile: weddingProjectile,
    fx: WEDDING_FX,
    terrain: WEDDING_TERRAIN,
    ui: WEDDING_UI,
    sound: WEDDING_SOUND,
    room: WEDDING_ROOM,
    harmony: WEDDING_HARMONY,
}
