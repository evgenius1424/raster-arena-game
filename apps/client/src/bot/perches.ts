import { hypot } from '../core/math'
import { lineClear } from './combat'
import type { NavGraph, NavNode } from './nav/graph'

export interface Perch {
    node: number
    facingLeft: boolean
    pitch: number
    reach: number
    value: number
}

export const CROUCH_EYE_OFFSET = 6

const NODES_PER_STEP = 4
const TARGETS_PER_NODE = 150
const LANE_NEAR = 200
const LANE_FAR = 900
const LANE_BINS = 24
const LANE_MAX_PITCH = 0.9
const LANE_MIN_TARGETS = 4
const EXPOSED_BACK_COST = 0.4
const MAX_PERCHES = 16
const PERCH_SPACING = 64

let search: { graph: NavGraph; next: number; found: Perch[]; perches: Perch[] } | null = null
const counts = new Float64Array(LANE_BINS * 2)
const pitchSums = new Float64Array(LANE_BINS * 2)
const distanceSums = new Float64Array(LANE_BINS * 2)

// Looks at a few nodes per call, so a large map causes no pause. Empty until every node is done.
export function perchesOf(graph: NavGraph) {
    if (search?.graph !== graph) search = { graph, next: 0, found: [], perches: [] }
    const { nodes } = graph
    if (search.next >= nodes.length) return search.perches
    const end = Math.min(nodes.length, search.next + NODES_PER_STEP)
    for (; search.next < end; search.next++) examine(graph, nodes[search.next], search.found)
    if (end === nodes.length) search.perches = spreadOut(graph, search.found)
    return search.perches
}

function examine(graph: NavGraph, node: NavNode, found: Perch[]) {
    if (node.lava) return
    counts.fill(0)
    pitchSums.fill(0)
    distanceSums.fill(0)
    let onLeft = 0
    let onRight = 0
    const stride = Math.max(1, Math.ceil(graph.nodes.length / TARGETS_PER_NODE))
    for (let i = node.id % stride; i < graph.nodes.length; i += stride) {
        const target = graph.nodes[i]
        const dx = target.x - node.x
        const distance = hypot(dx, target.y - node.y)
        if (distance < LANE_NEAR || distance > LANE_FAR) continue
        const pitch = Math.atan2(target.y - node.y - CROUCH_EYE_OFFSET, Math.abs(dx))
        if (Math.abs(pitch) >= LANE_MAX_PITCH) continue
        if (!lineClear(node, CROUCH_EYE_OFFSET, target, 8)) continue
        if (dx < 0) onLeft++
        else onRight++
        const bin = Math.floor(((pitch / LANE_MAX_PITCH + 1) / 2) * LANE_BINS)
        const slot = bin + (dx < 0 ? 0 : LANE_BINS)
        counts[slot]++
        pitchSums[slot] += pitch
        distanceSums[slot] += distance
    }
    addLane(node, true, onRight, found)
    addLane(node, false, onLeft, found)
}

function addLane(node: NavNode, facingLeft: boolean, behind: number, found: Perch[]) {
    const first = facingLeft ? 0 : LANE_BINS
    let best = first
    for (let slot = first; slot < first + LANE_BINS; slot++)
        if (counts[slot] > counts[best]) best = slot
    const count = counts[best]
    if (count < LANE_MIN_TARGETS) return
    found.push({
        node: node.id,
        facingLeft,
        pitch: pitchSums[best] / count,
        reach: distanceSums[best] / count,
        value: count - behind * EXPOSED_BACK_COST,
    })
}

function spreadOut(graph: NavGraph, found: Perch[]) {
    const chosen: Perch[] = []
    for (const perch of found.sort((a, b) => b.value - a.value)) {
        if (chosen.length === MAX_PERCHES) break
        const { x, y } = graph.nodes[perch.node]
        const crowded = chosen.some((other) => {
            const node = graph.nodes[other.node]
            return hypot(node.x - x, node.y - y) < PERCH_SPACING
        })
        if (!crowded) chosen.push(perch)
    }
    return chosen
}
