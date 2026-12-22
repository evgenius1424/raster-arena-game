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

export function assignSkins(ids) {
    const skins = new Map()
    const taken = new Set()
    for (const id of ids) {
        if (taken.size === MULTIPLAYER_SKINS.length) taken.clear()
        let index = id % MULTIPLAYER_SKINS.length
        while (taken.has(index)) index = (index + 1) % MULTIPLAYER_SKINS.length
        taken.add(index)
        skins.set(id, MULTIPLAYER_SKINS[index])
    }
    return skins
}
