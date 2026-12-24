import { Physics, type Rollout } from '../../game/physics'
import {
    EdgeKind,
    MAX_SCRIPT_TICKS,
    RUN_SPEED,
    Start,
    replayKeys,
    type AirEdge,
    type NavEdge,
    type NavGraph,
    type NavNode,
    type StartVariant,
} from './graph'

type Evaluation = ReturnType<typeof evaluateKeys>

type Candidate = Evaluation & { keys: Uint8Array }

type ClimbResult = ReturnType<typeof climbEdge>

interface ClimbOptions {
    budget?: number
    sideways?: number
    onEdge?(edge: NavEdge, result: ClimbResult): void
}

const PERTURB_X = [-8, -4, 0, 4, 8]
const PERTURB_VX = [-0.5, -0.25, 0.2]
const SHIFTS = [1, -1, 2, -2, 4, -4]
const TILE_W = 32

export function climbEdges(
    graph: NavGraph,
    { budget = 300, sideways = 8, onEdge }: ClimbOptions = {},
) {
    const rollout = Physics.createRollout(MAX_SCRIPT_TICKS + 16)
    const stats = { edges: 0, improved: 0, ticksBefore: 0, ticksAfter: 0, evaluations: 0 }
    for (const edge of graph.edges) {
        if (edge.kind !== EdgeKind.AIR) continue
        const result = climbEdge(graph, rollout, edge, budget, sideways)
        stats.edges++
        stats.evaluations += result.evaluations
        stats.ticksBefore += result.before.ticks
        stats.ticksAfter += result.best.ticks
        if (result.improved) {
            stats.improved++
            edge.keys = result.best.keys.slice(0, result.best.ticks)
            edge.cost = result.best.ticks
            edge.path = result.best.path!
        }
        onEdge?.(edge, result)
    }
    return stats
}

function climbEdge(
    graph: NavGraph,
    rollout: Rollout,
    edge: AirEdge,
    budget: number,
    sideways: number,
) {
    const node = graph.nodes[edge.from]
    const variant = {
        start: edge.start,
        dir: edge.dir,
        velocityX: edge.start === Start.RUN ? edge.dir * RUN_SPEED : 0,
    }
    const evaluate = (keys: Uint8Array) =>
        evaluateKeys(graph, rollout, node, variant, keys, edge.to)
    const visited = new Set<string>()
    let evaluations = 0
    let current: Candidate = { keys: edge.keys, ...evaluate(edge.keys) }
    evaluations++
    const before = current
    let best = current
    let flat = 0

    while (evaluations < budget) {
        let moved = false
        for (const keys of neighbours(current.keys)) {
            const id = keys.join(',')
            if (visited.has(id)) continue
            visited.add(id)
            const candidate: Candidate = { keys, ...evaluate(keys) }
            evaluations++
            const order = compare(candidate, current)
            if (order < 0 || (order === 0 && flat < sideways)) {
                flat = order < 0 ? 0 : flat + 1
                current = candidate
                if (compare(current, best) < 0) best = current
                moved = true
                break
            }
            if (evaluations >= budget) break
        }
        if (!moved) break
    }
    return { before, best, improved: compare(best, before) < 0 && best.ok, evaluations }
}

function evaluateKeys(
    graph: NavGraph,
    rollout: Rollout,
    node: NavNode,
    variant: StartVariant,
    keys: Uint8Array,
    to: number,
) {
    let ok = true
    let margin = Infinity
    let nominal: ReturnType<typeof replayKeys> = null
    const vxs = variant.start === Start.RUN ? [0, ...PERTURB_VX] : [0]
    for (const dx of PERTURB_X) {
        for (const dvx of vxs) {
            const result = replayKeys(graph, rollout, node, variant, keys, dx, dvx)
            if (!result || result.node !== to) {
                ok = false
                margin = -1
                continue
            }
            const landed = result.landX - graph.nodes[to].col * TILE_W
            margin = Math.min(margin, landed, TILE_W - landed)
            if (dx === 0 && dvx === 0) nominal = result
        }
    }
    return {
        ok: ok && !!nominal,
        ticks: nominal?.ticks ?? Infinity,
        margin,
        path: nominal?.path ?? null,
    }
}

function compare(a: Evaluation, b: Evaluation) {
    if (a.ok !== b.ok) return a.ok ? -1 : 1
    if (a.ticks !== b.ticks) return a.ticks - b.ticks
    return b.margin - a.margin
}

function* neighbours(keys: Uint8Array) {
    const points: number[] = []
    for (let t = 1; t < keys.length; t++) if (keys[t] !== keys[t - 1]) points.push(t)
    for (const shift of SHIFTS) {
        for (const point of points) {
            const target = point + shift
            if (target <= 0 || target >= keys.length) continue
            const next = keys.slice()
            if (shift > 0) next.fill(keys[point - 1], point, target)
            else next.fill(keys[point], target, point)
            yield next
        }
    }
}
