import { Start, type NavEdge, type NavGraph } from './graph'

export type Paths = ReturnType<typeof shortestPaths>

const STILL_START_COST = 6
const RUN_START_COST = 3
const TRAP_COST = 1e6
const LAVA_COST = 250

export function shortestPaths(
    graph: NavGraph,
    source: number,
    penalty: ((edge: NavEdge) => number) | null = null,
) {
    const n = graph.nodes.length
    const dist = new Float64Array(n).fill(Infinity)
    const via = new Int32Array(n).fill(-1)
    const done = new Uint8Array(n)
    if (source < 0) return { source, dist, via }
    dist[source] = 0

    for (;;) {
        let u = -1
        let best = Infinity
        for (let i = 0; i < n; i++) {
            if (!done[i] && dist[i] < best) {
                best = dist[i]
                u = i
            }
        }
        if (u < 0) break
        done[u] = 1
        for (const edgeId of graph.out[u]) {
            const edge = graph.edges[edgeId]
            const trap = graph.trap?.[edge.to] && !graph.trap[source] ? TRAP_COST : 0
            const lava = graph.nodes[edge.to].lava ? LAVA_COST : 0
            const cost = edgeCost(edge) + trap + lava + (penalty ? penalty(edge) : 0)
            const next = best + cost
            if (next < dist[edge.to]) {
                dist[edge.to] = next
                via[edge.to] = edgeId
            }
        }
    }
    return { source, dist, via }
}

export function routeTo(graph: NavGraph, paths: Paths, target: number) {
    if (target < 0 || !Number.isFinite(paths.dist[target])) return null
    const route: NavEdge[] = []
    let node = target
    while (node !== paths.source) {
        const edgeId = paths.via[node]
        if (edgeId < 0) return null
        const edge = graph.edges[edgeId]
        route.push(edge)
        node = edge.from
    }
    return route.reverse()
}

function edgeCost(edge: NavEdge) {
    if (edge.kind === 0) return edge.cost
    return edge.cost + (edge.start === Start.STILL ? STILL_START_COST : RUN_START_COST)
}
