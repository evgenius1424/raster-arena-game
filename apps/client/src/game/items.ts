import { PhysicsConstants } from './physics'
import type { Item } from './map'

export function itemPosition(item: Pick<Item, 'col' | 'row'>) {
    return {
        x: item.col * PhysicsConstants.TILE_W + PhysicsConstants.TILE_W / 2,
        y: item.row * PhysicsConstants.TILE_H + PhysicsConstants.TILE_H / 2,
    }
}
