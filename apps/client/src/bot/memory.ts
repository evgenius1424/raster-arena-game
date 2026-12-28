import { hypot } from '../core/math'
import type { NavGraph } from './nav/graph'
import type { Point } from '../themes/types'

const REACH = 140
const FADE_TICKS = 3000
const LIMIT = 2

// Outlives deaths and rounds. Positive means the bot got hurt there, negative that it did well.
export class Memory {
    private graph: NavGraph | null = null
    private values = new Float64Array(0)
    private marked = new Float64Array(0)
    private clock = 0

    step() {
        this.clock++
    }

    mark(graph: NavGraph, spot: Point, weight: number) {
        this.open(graph)
        const { nodes } = graph
        for (let i = 0; i < nodes.length; i++) {
            const distance = hypot(nodes[i].x - spot.x, nodes[i].y - spot.y)
            if (distance >= REACH) continue
            const value = this.at(graph, i) + weight * (1 - distance / REACH)
            this.values[i] = Math.max(-LIMIT, Math.min(LIMIT, value))
            this.marked[i] = this.clock
        }
    }

    at(graph: NavGraph, node: number) {
        if (graph !== this.graph || !this.values[node]) return 0
        return this.values[node] * Math.exp((this.marked[node] - this.clock) / FADE_TICKS)
    }

    private open(graph: NavGraph) {
        if (graph === this.graph) return
        this.graph = graph
        this.values = new Float64Array(graph.nodes.length)
        this.marked = new Float64Array(graph.nodes.length)
    }
}
