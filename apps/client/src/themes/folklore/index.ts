import { FOLKLORE_HARMONY } from './harmony'
import type { ThemePack } from '../types'
import { FOLKLORE_SIZES, folkloreCharacter, folkloreSkinColor } from './character'
import { FOLKLORE_FX, FOLKLORE_TERRAIN, FOLKLORE_UI, FOLKLORE_WEAPON_NAMES } from './fx'
import { folkloreItem } from './items'
import { bakeFolkloreMap, folkloreBackground } from './map'
import { folkloreProjectile } from './projectiles'
import { FOLKLORE_AMBIENCE, FOLKLORE_ROOM, FOLKLORE_SOUND } from './sound'
import { folkloreWeapon } from './weapons'

export const folklore: ThemePack = {
    id: 'folklore',
    name: 'Firebird Vespers',
    clearColor: 0x110f1b,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeFolkloreMap,
    background: folkloreBackground,
    weather: {
        color: 0xffd36a,
        shade: 0xd9702c,
        slant: -0.12,
        amount: 6,
        splashColor: 0xe0a040,
        splashMs: 1600,
        snow: { sway: 9, minSpeed: 0.005, maxSpeed: 0.01, petals: true },
    },
    sizes: FOLKLORE_SIZES,
    skinColor: folkloreSkinColor,
    character: folkloreCharacter,
    lookNames: ['Bogatyr', 'Vasilisa', 'Bear', 'Ivan'],
    weapon: folkloreWeapon,
    weaponName: (id) => FOLKLORE_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'FIREBIRD FEATHER',
    item: folkloreItem,
    projectile: folkloreProjectile,
    fx: FOLKLORE_FX,
    terrain: FOLKLORE_TERRAIN,
    ui: FOLKLORE_UI,
    sound: FOLKLORE_SOUND,
    ambience: FOLKLORE_AMBIENCE,
    room: FOLKLORE_ROOM,
    harmony: FOLKLORE_HARMONY,
}
