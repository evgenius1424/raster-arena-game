import type { ThemePack } from '../types'
import { PIZZA_SIZES, pizzaCharacter, pizzaSkinColor } from './character'
import { PIZZA_FX, PIZZA_TERRAIN, PIZZA_UI, PIZZA_WEAPON_NAMES } from './fx'
import { PIZZA_HARMONY } from './harmony'
import { pizzaItem } from './items'
import { PIZZA_LOOK_NAMES } from './looks'
import { bakePizzaMap, pizzaBackground } from './map'
import { pizzaProjectile } from './projectiles'
import { PIZZA_ROOM, PIZZA_SOUND } from './sound'
import { pizzaWeapon } from './weapons'

export const pizza: ThemePack = {
    id: 'pizza',
    name: 'Extra Cheese',
    clearColor: 0x1f0c14,
    bakeCombatArt: true,
    solidBackdrop: true,
    bakeMap: bakePizzaMap,
    background: pizzaBackground,
    weather: {
        color: 0x7fb04c,
        shade: 0xb9cf6a,
        slant: 0.12,
        amount: 14,
        splashColor: 0x7fb04c,
        splashMs: 2600,
        snow: { sway: 15, minSpeed: 0.014, maxSpeed: 0.027, petals: true },
    },
    sizes: PIZZA_SIZES,
    skinColor: pizzaSkinColor,
    character: pizzaCharacter,
    lookNames: PIZZA_LOOK_NAMES,
    weapon: pizzaWeapon,
    weaponName: (id) => PIZZA_WEAPON_NAMES[id] ?? 'Unknown',
    boostName: 'DOUBLE CHEESE',
    item: pizzaItem,
    projectile: pizzaProjectile,
    fx: PIZZA_FX,
    terrain: PIZZA_TERRAIN,
    ui: PIZZA_UI,
    sound: PIZZA_SOUND,
    room: PIZZA_ROOM,
    harmony: PIZZA_HARMONY,
}
