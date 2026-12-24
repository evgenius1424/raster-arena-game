import { WeaponId } from '../core/weaponId'
import { activeTheme as theme } from '../themes/active'
import { packAtlas, type Atlas } from './atlas'
import type { Art, ItemId, WeaponArt } from '../themes/types'

const ITEMS: ItemId[] = [
    'health5',
    'health25',
    'health50',
    'health100',
    'armor50',
    'armor100',
    'boost',
]
const ATLAS_WIDTH = 1024

type Name = ItemId | `weapon${number}`

export interface Gear extends Atlas<Name> {
    weapons: WeaponArt[]
    items: Record<ItemId, Art>
}

const cache = new Map<string, Gear>()

// The weapons and items of the current theme in one texture.
export function gearFor(density: number) {
    const key = `${theme.id}:${density}`
    let gear = cache.get(key)
    if (!gear) cache.set(key, (gear = drawGear(density)))
    return gear
}

function drawGear(density: number): Gear {
    const weapons: WeaponArt[] = []
    const items = {} as Record<ItemId, Art>
    const pictures = {} as Record<Name, HTMLCanvasElement>
    for (const id of Object.values(WeaponId)) {
        weapons[id] = theme.weapon(id, density)
        pictures[`weapon${id}`] = weapons[id].canvas
    }
    for (const id of ITEMS) {
        items[id] = theme.item(id, density)
        pictures[id] = items[id].canvas
    }
    return { ...packAtlas(pictures, ATLAS_WIDTH), weapons, items }
}
