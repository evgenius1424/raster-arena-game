import { foundry } from '../foundry'
import type { ThemePack } from '../types'
import { noirCharacter, noirSkinColor, NOIR_SIZES } from './character'
import { NOIR_FX, NOIR_UI } from './fx'
import { bakeNoirMap, noirBackground } from './map'

export const noir: ThemePack = {
    ...foundry,
    id: 'noir',
    name: 'Rain Noir',
    weather: {
        color: 0xeff8ff,
        shade: 0x52647a,
        slant: -0.065,
        amount: 112,
        splashColor: 0xc2e3ff,
        splashMs: 105,
    },
    clearColor: 0x101217,
    bakeMap: bakeNoirMap,
    background: noirBackground,
    sizes: NOIR_SIZES,
    skinColor: noirSkinColor,
    character: noirCharacter,
    fx: NOIR_FX,
    ui: NOIR_UI,
}
