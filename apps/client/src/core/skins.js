import { hashString } from './random'

export const SkinId = {
    BLUE: 'b',
    RED: 'r',
    WHITE: 'white',
    DARK: 'dk',
    BROWN: 'bn',
    NUKER: 'nuker',
}

export const DEFAULT_SKIN = SkinId.BLUE
export const MULTIPLAYER_SKINS = Object.freeze([
    SkinId.BLUE,
    SkinId.RED,
    SkinId.WHITE,
    SkinId.DARK,
    SkinId.BROWN,
    SkinId.NUKER,
])

export function pickMultiplayerSkin(seed) {
    const text = String(seed ?? '')
        .trim()
        .toLowerCase()
    if (!text) return DEFAULT_SKIN

    return MULTIPLAYER_SKINS[hashString(text) % MULTIPLAYER_SKINS.length]
}
