import { CHRISTMAS_HARMONY } from './harmony'
import type { ThemePack } from '../types'
import { CHRISTMAS_SIZES, christmasCharacter, christmasSkinColor, deathPowder } from './character'
import { CHRISTMAS_FX, CHRISTMAS_TERRAIN, CHRISTMAS_UI, CHRISTMAS_WEAPON_NAMES } from './fx'
import { christmasItem } from './items'
import { bakeChristmasMap, christmasBackground } from './map'
import { christmasProjectile } from './projectiles'
import { CHRISTMAS_AMBIENCE, CHRISTMAS_ROOM, CHRISTMAS_SOUND } from './sound'
import { christmasWeapon } from './weapons'

export const christmas: ThemePack = {
    id: 'christmas',
    name: 'Christmas Eve',
    clearColor: 0x0b1430,
    bakeMap: bakeChristmasMap,
    background: christmasBackground,
    weather: {
        color: 0xffffff,
        shade: 0xc3def5,
        slant: -0.06,
        amount: 100,
        splashColor: 0xffffff,
        splashMs: 900,
        snow: { sway: 5, minSpeed: 0.016, maxSpeed: 0.03 },
    },
    sizes: CHRISTMAS_SIZES,
    skinColor: christmasSkinColor,
    character: christmasCharacter,
    lookNames: ['Santa', 'Elf', 'Snowman', 'Reindeer'],
    deathPowder,
    weapon: christmasWeapon,
    weaponName: (id) => CHRISTMAS_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'SUGAR RUSH',
    item: christmasItem,
    projectile: christmasProjectile,
    fx: CHRISTMAS_FX,
    terrain: CHRISTMAS_TERRAIN,
    ui: CHRISTMAS_UI,
    sound: CHRISTMAS_SOUND,
    ambience: CHRISTMAS_AMBIENCE,
    room: CHRISTMAS_ROOM,
    harmony: CHRISTMAS_HARMONY,
}
