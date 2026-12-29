import { Projectiles } from '../game/projectiles'
import type { Point } from '../themes/types'
import type { Rig } from './rig'

export const shownRigs: Rig[] = []

export type Items = readonly (Point & { active: boolean })[]

export function inFight(
    { x, y, middle = y }: Point & { middle?: number },
    items: Items,
    offset?: Point,
) {
    if (offset) {
        x += offset.x
        y += offset.y
        middle += offset.y
    }
    for (let i = 0; i < shownRigs.length; i++) {
        const { pose, last: seen } = shownRigs[i]
        if (!seen?.dead && Math.abs(pose.x - x) < 36 && Math.abs(pose.y - middle) < 45) return true
    }
    const shots = Projectiles.getAll()
    for (let i = 0; i < shots.length; i++)
        if (Math.abs(shots[i].x - x) < 35 && Math.abs(shots[i].y - y) < 40) return true
    for (let i = 0; i < items.length; i++)
        if (items[i].active && Math.abs(items[i].x - x) < 28 && Math.abs(items[i].y - y) < 36)
            return true
    return false
}
