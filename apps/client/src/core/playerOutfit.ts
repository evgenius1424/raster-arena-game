import { LOOK_COUNT, MULTIPLAYER_SKINS } from './outfits'

export type Outfit = { look: number | null; color: number | null }

const KEYS = { look: 'ra-look', color: 'ra-color' }

export function playerOutfit(): Outfit {
    return {
        look: read(KEYS.look, LOOK_COUNT),
        color: read(KEYS.color, MULTIPLAYER_SKINS.length),
    }
}

export function savePlayerOutfit(changes: Partial<Outfit>) {
    for (const [part, value] of Object.entries(changes)) {
        const key = KEYS[part as keyof Outfit]
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, String(value))
    }
    return playerOutfit()
}

function read(key: string, count: number) {
    const value = Number.parseInt(localStorage.getItem(key) ?? '', 10)
    return value >= 0 && value < count ? value : null
}
