import { hypot } from '../core/math'
import { Map, type Item } from '../game/map'
import { PhysicsConstants } from '../game/physics'
import { itemPosition, ITEM_DEFS } from '../game/items'
import { EYE_OFFSET, WEAPON_PROFILE, lineClear } from './combat'
import type { Bot } from './bot'
import type { Sighting } from './perception'
import type { NavGraph } from './nav/graph'
import type { Paths } from './nav/planner'
import type { Player } from '../game/player'

const HORIZON_TICKS = 900
const ITEM_REACH = 20

export const Mode = Object.freeze({
    ENGAGE: 'engage',
    RETREAT: 'retreat',
    COLLECT: 'collect',
    ROAM: 'roam',
} as const)

export type ModeName = (typeof Mode)[keyof typeof Mode]

let scores = new Float64Array(0)
let placed: { graph: NavGraph; items: Item[]; byNode: globalThis.Map<number, Item> } | null = null

export function chooseMode(bot: Bot, target: Sighting | null): ModeName {
    const p = bot.player
    const params = bot.params
    const strength = p.health + p.armor * 0.67
    if (!target) return Mode.ROAM
    if (strength < params.retreatHealth) return Mode.RETREAT
    if (strength < params.pressureHealth && bot.hasUsefulItem()) return Mode.COLLECT
    return Mode.ENGAGE
}

// The scores are one shared array, valid until the next call.
export function scoreGoals(
    bot: Bot,
    graph: NavGraph,
    paths: Paths,
    target: Sighting | null,
    mode: ModeName,
) {
    const p = bot.params
    const weapon = bot.player.currentWeapon
    const profile = WEAPON_PROFILE[weapon]
    const items = itemsByNode(graph)
    if (scores.length < graph.nodes.length) scores = new Float64Array(graph.nodes.length)
    scores.fill(-Infinity)
    const hotspots = bot.dangerMap

    for (let i = 0; i < graph.nodes.length; i++) {
        const node = graph.nodes[i]
        if (node.lava) continue
        const travel = paths.dist[node.id]
        if (!Number.isFinite(travel) || travel > HORIZON_TICKS) continue
        let score = -p.goalTravel * (travel / 60)

        if (target) {
            const dx = target.x - node.x
            const dy = target.y - node.y
            const dist = hypot(dx, dy)
            const sight = lineClear(node, EYE_OFFSET, target, 8)
            if (mode === Mode.ENGAGE || mode === Mode.COLLECT) {
                const rangeFit = Math.exp(
                    -(((dist - profile.ideal) / Math.max(80, profile.ideal)) ** 2),
                )
                score += p.goalRange * rangeFit
                score += p.goalSight * (sight ? 1 : -0.4)
                score += p.goalHeight * clamp(dy / 120, -1, 1)
            } else {
                score += p.goalRange * clamp(dist / 300, 0, 1.5)
                score += p.goalSight * (sight ? -1 : 0.6)
            }
        }

        const item = items.get(node.id)
        if (item) score += p.goalItem * bot.itemValue(item, travel)

        if (hotspots) score -= p.goalDanger * (hotspots.get(node.id) ?? 0)
        score += bot.goalNoise(node.id) * p.goalNoise
        scores[node.id] = score
    }
    return scores
}

export function bestGoal(scores: Float64Array, current: number, stickiness: number) {
    let best = -1
    let bestScore = -Infinity
    for (let i = 0; i < scores.length; i++) {
        const score = scores[i] + (i === current ? stickiness : 0)
        if (score > bestScore) {
            bestScore = score
            best = i
        }
    }
    return best
}

export function itemsByNode(graph: NavGraph) {
    const items = Map.getItems()
    if (placed?.graph !== graph || placed.items !== items)
        placed = { graph, items, byNode: placeItems(graph, items) }
    return placed.byNode
}

export function itemBenefit(player: Player, item: Item) {
    const def = ITEM_DEFS[item.type]
    if (!def) return 0
    switch (def.kind) {
        case 'health': {
            const room = Math.max(0, def.max - player.health)
            return Math.min(room, def.amount) / 50
        }
        case 'armor':
            return Math.min(PhysicsConstants.MAX_ARMOR - player.armor, def.amount) / 70
        case 'boost':
            return 2.5
        case 'weapon': {
            const ammo = player.ammo[def.weaponId]
            return ammo === -1 ? 0 : 0.8 / (1 + ammo / 5)
        }
        default:
            return 0
    }
}

function placeItems(graph: NavGraph, items: Item[]) {
    const byNode = new globalThis.Map<number, Item>()
    for (const item of items) {
        const pos = itemPosition(item)
        let best = -1
        let bestDist = ITEM_REACH
        for (const node of graph.nodes) {
            const d = hypot(node.x - pos.x, node.y - pos.y)
            if (d < bestDist) {
                bestDist = d
                best = node.id
            }
        }
        if (best >= 0) byNode.set(best, item)
    }
    return byNode
}

function clamp(v: number, min: number, max: number) {
    return v < min ? min : v > max ? max : v
}
