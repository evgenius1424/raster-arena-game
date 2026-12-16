import type { ThemePack } from '../types'
import { bakeFoundryMap } from './map'
import { foundryBackground } from './background'
import { FOUNDRY_SIZES, foundryCharacter, foundrySkinColor } from './character'
import { foundryWeapon } from './weapons'

export const foundry: ThemePack = {
    id: 'foundry',
    name: 'Neon Foundry',
    clearColor: 0x05060a,
    bakeMap: bakeFoundryMap,
    background: foundryBackground,
    sizes: FOUNDRY_SIZES,
    skinColor: foundrySkinColor,
    character: foundryCharacter,
    weapon: foundryWeapon,
}
