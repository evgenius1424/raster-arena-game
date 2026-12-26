import type { ThemePack } from '../types'
import { BUZZER_SIZES, buzzerCharacter, buzzerSkinColor } from './character'
import { BUZZER_FX, BUZZER_TERRAIN, BUZZER_UI, BUZZER_WEAPON_NAMES } from './fx'
import { BUZZER_HARMONY } from './harmony'
import { buzzerItem } from './items'
import { buzzerScoreFace } from './jumbotron'
import { bakeBuzzerMap, buzzerBackground } from './map'
import { buzzerProjectile } from './projectiles'
import { BUZZER_AMBIENCE, BUZZER_ROOM, BUZZER_SOUND } from './sound'
import { buzzerWeapon } from './weapons'

export const buzzer: ThemePack = {
    id: 'buzzer',
    name: 'Buzzer Beater',
    clearColor: 0x0a1020,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakeBuzzerMap,
    background: buzzerBackground,
    scoreFace: buzzerScoreFace,
    weather: {
        color: 0xdce6ff,
        shade: 0x8496c4,
        slant: 0.06,
        amount: 6,
        splashColor: 0x9db0dc,
        splashMs: 1500,
        snow: { sway: 8, minSpeed: 0.004, maxSpeed: 0.008 },
    },
    sizes: BUZZER_SIZES,
    skinColor: buzzerSkinColor,
    character: buzzerCharacter,
    lookNames: ['Guard', 'Center', 'The Goat', 'Referee'],
    weapon: buzzerWeapon,
    weaponName: (id) => BUZZER_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'HOT HAND',
    item: buzzerItem,
    projectile: buzzerProjectile,
    fx: BUZZER_FX,
    terrain: BUZZER_TERRAIN,
    ui: BUZZER_UI,
    sound: BUZZER_SOUND,
    ambience: BUZZER_AMBIENCE,
    room: BUZZER_ROOM,
    harmony: BUZZER_HARMONY,
}
