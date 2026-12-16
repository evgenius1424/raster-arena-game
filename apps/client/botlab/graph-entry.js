import { Map } from '../src/game/map'
import { Physics } from '../src/game/physics'
import { buildNavGraph } from '../src/bot/nav/graph'

export function graphFor(text) {
    Map.loadFromText(text)
    Physics.setMap(Map.getRows(), Map.getCols(), Map.getBricksFlat())
    const t0 = performance.now()
    const graph = buildNavGraph()
    return { graph, ms: performance.now() - t0 }
}

export function debugRollout(text, x, y, keysArr) {
    Map.loadFromText(text)
    Physics.setMap(Map.getRows(), Map.getCols(), Map.getBricksFlat())
    const r = Physics.createRollout(keysArr.length)
    r.keys.set(keysArr)
    const n = Physics.rolloutFromState(r, { x, y }, keysArr.length)
    const rows = []
    for (let t = 0; t < n; t++)
        rows.push(Array.from(r.out.slice(t * 5, t * 5 + 5)).map((v) => +v.toFixed(2)))
    return rows
}

export function debugGraph(text) {
    Map.loadFromText(text)
    Physics.setMap(Map.getRows(), Map.getCols(), Map.getBricksFlat())
    const graph = buildNavGraph({ keepCandidates: true })
    return graph
}
