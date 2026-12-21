import type { ThemePack } from '../types'
import { foundry } from '../foundry'
import { wizardSkinColor } from '../wizard/character'
import { bakeNoirMap } from './map'
import { noirBackground } from './background'
import { NOIR_SIZES, noirCharacter } from './character'

export const noir: ThemePack = { ...foundry, id: 'noir', name: 'Rain Noir', clearColor: 0x0d1116, bakeMap: bakeNoirMap, background: noirBackground, sizes: NOIR_SIZES, skinColor: wizardSkinColor, character: noirCharacter }
