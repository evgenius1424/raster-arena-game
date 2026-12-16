import type { ThemePack } from '../types'
import { bakeFoundryMap } from './map'
import { foundryFarBackground } from './background'
import { FOUNDRY_SIZES, foundryCharacter, foundrySkinColor } from './character'
import { foundryWeapon } from './weapons'

export const foundry: ThemePack = {
    id: 'foundry',
    name: 'Neon Foundry',
    renderMode: 'pixel',
    clearColor: 0x07080d,
    parallax: 0.35,
    bakeMap: bakeFoundryMap,
    farBackground: foundryFarBackground,
    sizes: FOUNDRY_SIZES,
    skinColor: foundrySkinColor,
    character: foundryCharacter,
    weapon: foundryWeapon,
}
