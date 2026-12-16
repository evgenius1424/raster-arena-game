export const ModelId = {
    RIG: 'rig',
}

export const SkinId = {
    BLUE: 'b',
    RED: 'r',
    WHITE: 'white',
    DARK: 'dk',
    BROWN: 'bn',
    NUKER: 'nuker',
}

export const DEFAULT_MODEL = ModelId.RIG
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

    let hash = 2166136261
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i)
        hash = Math.imul(hash, 16777619)
    }
    const idx = (hash >>> 0) % MULTIPLAYER_SKINS.length
    return MULTIPLAYER_SKINS[idx]
}
