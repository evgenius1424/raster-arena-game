import { Map } from '../src/game/map'
import { Physics } from '../src/game/physics'
import { buildNavGraph, serializeNavGraph, restoreNavGraph } from '../src/bot/nav/graph'
import { climbEdges } from '../src/bot/nav/climb'

export function bake(mapText, options) {
    Map.loadFromText(mapText)
    Physics.setMap(Map.getRows(), Map.getCols(), Map.getBricksFlat())
    const t0 = performance.now()
    const graph = buildNavGraph()
    const built = performance.now() - t0
    const stats = climbEdges(graph, options)
    const data = serializeNavGraph(graph)
    const t1 = performance.now()
    const restored = restoreNavGraph(data)
    const restoreMs = performance.now() - t1
    return {
        data,
        stats,
        built,
        restoreMs,
        restoredEdges: restored?.edges.length ?? 0,
        edges: graph.edges.length,
    }
}
