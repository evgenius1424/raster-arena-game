import { SAKURA_HARMONY } from './harmony'
import type { ThemePack } from '../types'
import { SAKURA_SIZES, deathPowder, sakuraCharacter, sakuraSkinColor } from './character'
import { SAKURA_FX, SAKURA_TERRAIN, SAKURA_UI, SAKURA_WEAPON_NAMES } from './fx'
import { sakuraItem } from './items'
import { bakeSakuraMap, sakuraBackground } from './map'
import { sakuraProjectile } from './projectiles'
import { SAKURA_AMBIENCE, SAKURA_ROOM, SAKURA_SOUND } from './sound'
import { sakuraWeapon } from './weapons'

export const sakura: ThemePack = {
    id: 'sakura',
    name: 'Sakura Dawn',
    clearColor: 0x1b1d33,
    bakeCombatArt: true,
    bakeMap: bakeSakuraMap,
    background: sakuraBackground,
    weather: {
        color: 0xffe6ed,
        shade: 0xf4a9bf,
        slant: -0.16,
        amount: 30,
        splashColor: 0xf7bccb,
        splashMs: 1600,
        snow: { sway: 9, minSpeed: 0.007, maxSpeed: 0.014, petals: true },
    },
    sizes: SAKURA_SIZES,
    skinColor: sakuraSkinColor,
    character: sakuraCharacter,
    lookNames: ['Samurai', 'Ninja', 'Ronin', 'Kitsune'],
    deathPowder,
    weapon: sakuraWeapon,
    weaponName: (id) => SAKURA_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'FULL BLOOM',
    item: sakuraItem,
    projectile: sakuraProjectile,
    fx: SAKURA_FX,
    terrain: SAKURA_TERRAIN,
    ui: SAKURA_UI,
    sound: SAKURA_SOUND,
    ambience: SAKURA_AMBIENCE,
    room: SAKURA_ROOM,
    harmony: SAKURA_HARMONY,
}
