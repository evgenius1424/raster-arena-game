import type { ThemePack } from '../types'
import { WEDDING_SIZES, weddingCharacter, weddingSkinColor } from './character'
import { WEDDING_FX, WEDDING_TERRAIN, WEDDING_UI, WEDDING_WEAPON_NAMES } from './fx'
import { WEDDING_HARMONY } from './harmony'
import { weddingItem } from './items'
import { bakeWeddingMap, weddingBackground } from './map'
import { weddingProjectile } from './projectiles'
import { WEDDING_AMBIENCE, WEDDING_ROOM, WEDDING_SOUND } from './sound'
import { weddingWeapon } from './weapons'

export const wedding: ThemePack = {
    id: 'wedding',
    name: 'Speak Now',
    clearColor: 0x0f1f28,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeWeddingMap,
    background: weddingBackground,
    weather: {
        color: 0xffe9ee,
        shade: 0xf0a9ba,
        slant: -0.12,
        amount: 12,
        splashColor: 0xf6bcc8,
        splashMs: 1600,
        snow: { sway: 9, minSpeed: 0.006, maxSpeed: 0.012, petals: true },
    },
    sizes: WEDDING_SIZES,
    skinColor: weddingSkinColor,
    character: weddingCharacter,
    lookNames: ['Bride', 'Groom', 'Mother-in-law', 'The Ex'],
    weapon: weddingWeapon,
    weaponName: (id) => WEDDING_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'OPEN BAR',
    item: weddingItem,
    projectile: weddingProjectile,
    fx: WEDDING_FX,
    terrain: WEDDING_TERRAIN,
    ui: WEDDING_UI,
    sound: WEDDING_SOUND,
    ambience: WEDDING_AMBIENCE,
    room: WEDDING_ROOM,
    harmony: WEDDING_HARMONY,
}
