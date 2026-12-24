import { hypot } from '../../core/math'
import { Map, Tile } from '../../game/map'
import { Physics, PhysicsConstants, ROLLOUT_STRIDE, type Rollout } from '../../game/physics'
import { KeyBit } from '../../game/input'
import type { Point } from '../../themes/types'

export const EdgeKind = Object.freeze({ WALK: 0, AIR: 1 })
export const Start = Object.freeze({ STILL: 0, RUN: 1 })

export interface NavNode extends Point {
    id: number
    col: number
    row: number
    crouch: boolean
    lava: boolean
}

interface Link {
    id: number
    from: number
    to: number
    dir: number
    start: number
    crouch: boolean
    cost: number
}

export interface WalkEdge extends Link {
    kind: typeof EdgeKind.WALK
    keys: null
    path: null
}

export interface AirEdge extends Link {
    kind: typeof EdgeKind.AIR
    keys: Uint8Array
    path: Float32Array
    script?: Script
    landX: number
    landVx?: number
}

export type NavEdge = WalkEdge | AirEdge

type NewEdge = Omit<WalkEdge, 'id'> | Omit<AirEdge, 'id'>

export interface NavGraph {
    cols: number
    rows: number
    nodes: NavNode[]
    nodeAt: Int32Array
    out: number[][]
    edges: NavEdge[]
    trap?: Uint8Array
}

export interface BakedGraph {
    key: string
    nodes: number
    edges: [from: number, to: number, start: number, dir: number, crouch: number, keys: string][]
}

export interface StartVariant {
    start: number
    dir: number
    velocityX: number
}

interface Script {
    runDir: number
    jumpAt: number
    switchAt: number
    afterDir: number
    crouchAfter: boolean
    chainAt: number
}

interface Landing {
    node: number
    ticks: number
    landX: number
    landVx: number
    path: Float32Array
}

interface Candidate extends Landing {
    fromNode: NavNode
    variant: StartVariant
    script: Script
}

type Links = globalThis.Map<string, Candidate[]>

export const RUN_SPEED = 3
export const MAX_SCRIPT_TICKS = 170

const TILE_W = PhysicsConstants.TILE_W
const TILE_H = PhysicsConstants.TILE_H
const HALF_H = PhysicsConstants.PLAYER_HALF_H
const MIN_AIR_TICKS = 3
const KEEP_PER_LINK = 10
const PERTURB_X = [-6, 6]
const PERTURB_VX = [-0.45, 0.25]
const SWITCH_TICKS = [0, 3, 6, 10, 15, 21, 28, 36]
const STILL_JUMP_TICKS = [0, 3, 7, 12]
const RUN_JUMP_TICKS = [-1, 0, 2]
const CROUCH_SPEED = 2
const PAD_SWITCH_TICKS = [50, 65, 80, 95]
const TELEPORT_DISTANCE = TILE_W

const baked = new globalThis.Map<string, BakedGraph>()
const loaded = new Set<string>()
let cached: { text: string; graph: NavGraph } | null = null

export function getNavGraph(): NavGraph {
    const text = Map.getText()
    if (cached?.text !== text) {
        const data = baked.get(mapKey())
        cached = { text, graph: (data && restoreNavGraph(data)) || buildNavGraph() }
    }
    return cached.graph
}

export function registerBakedGraph(data: BakedGraph) {
    if (data?.key) baked.set(data.key, data)
}

export async function preloadNavGraph(mapName: string) {
    if (loaded.has(mapName)) return
    try {
        const response = await fetch(`/maps/${mapName}.nav.json`)
        if (!response.ok) return
        registerBakedGraph(await response.json())
        loaded.add(mapName)
    } catch {}
}

export function buildNavGraph() {
    const rollout = Physics.createRollout(MAX_SCRIPT_TICKS)
    const graph = emptyGraph()
    findNodes(graph, rollout)
    for (const node of graph.nodes) graph.out[node.id] = []
    addWalkEdges(graph, rollout)
    addAirEdges(graph, rollout)
    markTraps(graph)
    return graph
}

export function serializeNavGraph(graph: NavGraph): BakedGraph {
    const edges = graph.edges
        .filter((edge) => edge.kind === EdgeKind.AIR)
        .map((edge): BakedGraph['edges'][number] => [
            edge.from,
            edge.to,
            edge.start,
            edge.dir,
            edge.crouch ? 1 : 0,
            encodeKeys(edge.keys),
        ])
    return { key: mapKey(), nodes: graph.nodes.length, edges }
}

export function restoreNavGraph(data: BakedGraph) {
    const rollout = Physics.createRollout(MAX_SCRIPT_TICKS + 16)
    const graph = emptyGraph()
    findNodes(graph, rollout)
    if (graph.nodes.length !== data.nodes) return null
    for (const node of graph.nodes) graph.out[node.id] = []
    addWalkEdges(graph, rollout)
    let dropped = 0
    for (const [from, to, start, dir, crouch, encoded] of data.edges) {
        const keys = decodeKeys(encoded)
        const node = graph.nodes[from]
        const result = replayKeys(
            graph,
            rollout,
            node,
            { start, dir, velocityX: start === Start.RUN ? dir * RUN_SPEED : 0 },
            keys,
        )
        if (!result || result.node !== to) {
            dropped++
            continue
        }
        addEdge(graph, {
            kind: EdgeKind.AIR,
            from,
            to,
            dir,
            start,
            crouch: !!crouch,
            cost: result.ticks,
            keys: keys.slice(0, result.ticks),
            path: result.path,
            landX: result.landX,
        })
    }
    if (dropped > data.edges.length * 0.2) return null
    markTraps(graph)
    return graph
}

export function replayKeys(
    graph: NavGraph,
    rollout: Rollout,
    node: NavNode,
    variant: StartVariant,
    keys: Uint8Array,
    dx = 0,
    dvx = 0,
) {
    const ticks = Math.min(rollout.keys.length, keys.length + 8)
    rollout.keys.set(keys)
    rollout.keys.fill(keys[keys.length - 1] & ~KeyBit.UP, keys.length, ticks)
    Physics.rolloutFromState(
        rollout,
        {
            x: node.x + dx,
            y: node.y,
            velocityX: variant.velocityX === 0 ? 0 : variant.velocityX + dvx * variant.dir,
            crouch: node.crouch,
        },
        ticks,
    )
    const landing = findFinalLanding(rollout.out, ticks, lastUpTick(keys))
    if (landing < 0) return null
    const base = landing * ROLLOUT_STRIDE
    const at = locateNode(graph, rollout.out[base], rollout.out[base + 1])
    if (at < 0) return null
    return {
        node: at,
        ticks: landing + 1,
        landX: rollout.out[base],
        path: copyPath(rollout.out, landing + 1),
    }
}

export function findFinalLanding(out: Float32Array, ticks: number, after: number) {
    let air = 0
    for (let t = 0; t < ticks; t++) {
        if (teleportedAt(out, t)) air = MIN_AIR_TICKS
        if ((out[t * ROLLOUT_STRIDE + 4] & 1) === 0) {
            air++
            continue
        }
        if (air >= MIN_AIR_TICKS && t > after) return t
        air = 0
    }
    return -1
}

export function lastUpTick(keys: Uint8Array) {
    for (let t = keys.length - 1; t >= 0; t--) {
        if (keys[t] & KeyBit.UP) return t
    }
    return -1
}

function encodeKeys(keys: Uint8Array) {
    let text = ''
    for (let t = 0; t < keys.length; ) {
        let run = 1
        while (t + run < keys.length && keys[t + run] === keys[t]) run++
        text += keys[t].toString(16) + run.toString(36) + '.'
        t += run
    }
    return text
}

function decodeKeys(text: string) {
    const values: number[] = []
    for (const part of text.split('.')) {
        if (!part) continue
        const mask = Number.parseInt(part[0], 16)
        const run = Number.parseInt(part.slice(1), 36)
        for (let i = 0; i < run; i++) values.push(mask)
    }
    return Uint8Array.from(values)
}

function mapKey() {
    const tiles = Map.getTiles()
    let hash = 2166136261
    for (let i = 0; i < tiles.length; i++) {
        hash ^= tiles[i]
        hash = Math.imul(hash, 16777619)
    }
    return `${Map.getRows()}x${Map.getCols()}:${hash >>> 0}`
}

function addEdge(graph: NavGraph, edge: NewEdge) {
    const id = graph.edges.length
    graph.edges.push({ ...edge, id })
    graph.out[edge.from].push(id)
}

function markTraps(graph: NavGraph) {
    const n = graph.nodes.length
    graph.trap = new Uint8Array(n)
    for (const node of graph.nodes) {
        const seen = new Uint8Array(n)
        const stack = [node.id]
        seen[node.id] = 1
        let count = 1
        while (stack.length) {
            for (const edgeId of graph.out[stack.pop()!]) {
                const to = graph.edges[edgeId].to
                if (seen[to]) continue
                seen[to] = 1
                count++
                stack.push(to)
            }
        }
        graph.trap[node.id] = count < n * 0.5 ? 1 : 0
    }
}

export function locateNode(graph: NavGraph, x: number, y: number) {
    const row = Math.round((y + HALF_H) / TILE_H)
    if (row < 0 || row > graph.rows) return -1
    const col = Math.trunc(x / TILE_W)
    const direct = nodeIndex(graph, col, row)
    if (direct >= 0) return direct
    const offset = x - col * TILE_W < TILE_W / 2 ? -1 : 1
    return nodeIndex(graph, col + offset, row)
}

export function nearestNode(graph: NavGraph, x: number, y: number, maxRows = 40) {
    const col = Math.max(0, Math.min(graph.cols - 1, Math.trunc(x / TILE_W)))
    const startRow = Math.round((y + HALF_H) / TILE_H)
    let best = -1
    let bestDist = Infinity
    for (let dr = 0; dr <= maxRows; dr++) {
        for (let side = dr === 0 ? 0 : 1; side >= -1; side -= 2) {
            const row = startRow + dr * side
            if (row < 0 || row > graph.rows) continue
            for (let dc = -2; dc <= 2; dc++) {
                const id = nodeIndex(graph, col + dc, row)
                if (id < 0) continue
                const node = graph.nodes[id]
                const dist = hypot(node.x - x, (node.y - y) * 1.5)
                if (dist < bestDist) {
                    bestDist = dist
                    best = id
                }
            }
        }
        if (best >= 0 && dr > 2) break
    }
    return best
}

function nodeIndex(graph: NavGraph, col: number, row: number) {
    if (col < 0 || col >= graph.cols || row < 0 || row > graph.rows) return -1
    return graph.nodeAt[row * graph.cols + col]
}

function findNodes(graph: NavGraph, rollout: Rollout) {
    for (let row = 1; row <= graph.rows; row++) {
        for (let col = 0; col < graph.cols; col++) {
            if (!Map.isSolid(col, row) || Map.isSolid(col, row - 1) || Map.isSolid(col, row - 2)) {
                continue
            }
            const crouch = Map.isSolid(col, row - 3)
            const x = col * TILE_W + TILE_W / 2
            const y = row * TILE_H - HALF_H
            rollout.keys.fill(crouch ? KeyBit.DOWN : 0, 0, 4)
            Physics.rolloutFromState(rollout, { x, y, crouch }, 4)
            const o = rollout.out
            const last = 3 * ROLLOUT_STRIDE
            const grounded = (o[last + 4] & 1) === 1
            if (!grounded || Math.abs(o[last] - x) > 0.5 || Math.abs(o[last + 1] - y) > 0.5)
                continue
            const id = graph.nodes.length
            const lava = Map.getTile(col, row - 1) === Tile.LAVA
            const node = { id, col, row, x: 0.5, y: 0.5, crouch, lava }
            node.x = x
            node.y = y
            graph.nodes.push(node)
            graph.nodeAt[row * graph.cols + col] = id
        }
    }
}

function addWalkEdges(graph: NavGraph, rollout: Rollout) {
    for (const node of graph.nodes) {
        for (const dir of [-1, 1]) {
            const target = nodeIndex(graph, node.col + dir, node.row)
            if (target < 0) continue
            const to = graph.nodes[target]
            const crouch = node.crouch || to.crouch
            const mask = (dir < 0 ? KeyBit.LEFT : KeyBit.RIGHT) | (crouch ? KeyBit.DOWN : 0)
            const ticks = 40
            rollout.keys.fill(mask, 0, ticks)
            const speed = crouch ? CROUCH_SPEED : RUN_SPEED
            Physics.rolloutFromState(
                rollout,
                { x: node.x, y: node.y, velocityX: dir * speed, crouch: node.crouch },
                ticks,
            )
            const reached = walkReach(rollout.out, ticks, to.x, to.y, dir)
            if (reached < 0) continue
            addEdge(graph, {
                kind: EdgeKind.WALK,
                from: node.id,
                to: to.id,
                dir,
                start: Start.RUN,
                crouch,
                cost: Math.round(TILE_W / speed),
                keys: null,
                path: null,
            })
        }
    }
}

function walkReach(
    out: Float32Array,
    ticks: number,
    targetX: number,
    targetY: number,
    dir: number,
) {
    for (let t = 0; t < ticks; t++) {
        const base = t * ROLLOUT_STRIDE
        if ((out[base + 4] & 1) === 0 || Math.abs(out[base + 1] - targetY) > 0.5) return -1
        if ((out[base] - targetX) * dir >= 0) return t + 1
    }
    return -1
}

function addAirEdges(graph: NavGraph, rollout: Rollout) {
    const keys = new Uint8Array(MAX_SCRIPT_TICKS)
    const links: Links = new globalThis.Map()

    for (const node of graph.nodes) {
        const switchTicks = besidePad(node) ? [...SWITCH_TICKS, ...PAD_SWITCH_TICKS] : SWITCH_TICKS
        for (const variant of startVariants(graph, node)) {
            for (const script of scriptLibrary(variant, switchTicks)) {
                writeScript(script, keys, MAX_SCRIPT_TICKS)
                const landing = simulate(graph, rollout, node, variant, keys, script)
                if (!landing) continue
                if (landing.node !== node.id) keepCandidate(links, node, variant, script, landing)
                if (script.jumpAt < 0 || landing.ticks >= MAX_SCRIPT_TICKS - 20) continue
                const chain = { ...script, chainAt: landing.ticks - 1 }
                writeScript(chain, keys, MAX_SCRIPT_TICKS)
                const second = simulate(graph, rollout, node, variant, keys, chain)
                if (second && second.node !== node.id) {
                    keepCandidate(links, node, variant, chain, second)
                }
            }
        }
    }

    for (const list of links.values()) {
        for (const candidate of list) {
            writeScript(candidate.script, keys, candidate.ticks)
            if (!isRobust(graph, rollout, candidate, keys)) continue
            addEdge(graph, toEdge(candidate, keys))
            break
        }
    }
}

function keepCandidate(
    links: Links,
    node: NavNode,
    variant: StartVariant,
    script: Script,
    landing: Landing,
) {
    const link = `${node.id}:${landing.node}:${variant.start}:${variant.dir}`
    const list = links.get(link) ?? []
    if (list.length >= KEEP_PER_LINK && list.at(-1)!.ticks <= landing.ticks) return
    if (list.some((c) => c.ticks === landing.ticks && Math.abs(c.landX - landing.landX) < 1)) return
    list.push({ ...landing, fromNode: node, variant, script })
    list.sort((a, b) => a.ticks - b.ticks)
    if (list.length > KEEP_PER_LINK) list.length = KEEP_PER_LINK
    links.set(link, list)
}

function startVariants(graph: NavGraph, node: NavNode) {
    const variants: StartVariant[] = [{ start: Start.STILL, dir: 0, velocityX: 0 }]
    if (node.crouch) return variants
    for (const dir of [-1, 1]) {
        const behind = nodeIndex(graph, node.col - dir, node.row)
        if (behind >= 0 && !graph.nodes[behind].crouch) {
            variants.push({ start: Start.RUN, dir, velocityX: dir * RUN_SPEED })
        }
    }
    return variants
}

function* scriptLibrary(variant: StartVariant, switchTicks: number[]): Generator<Script> {
    const jumpTicks = variant.start === Start.RUN ? RUN_JUMP_TICKS : STILL_JUMP_TICKS
    const dirs = variant.start === Start.RUN ? [variant.dir] : [-1, 0, 1]
    for (const runDir of dirs) {
        for (const jumpAt of jumpTicks) {
            if (jumpAt < 0 && runDir === 0) continue
            for (const switchAt of switchTicks) {
                for (const afterDir of [-1, 0, 1]) {
                    if (switchAt === 0 && afterDir !== runDir) continue
                    for (const crouchAfter of [false, true]) {
                        if (crouchAfter && switchAt === 0) continue
                        yield { runDir, jumpAt, switchAt, afterDir, crouchAfter, chainAt: -1 }
                    }
                }
            }
        }
    }
}

function writeScript(script: Script, keys: Uint8Array, ticks: number) {
    const { runDir, jumpAt, switchAt, afterDir, crouchAfter, chainAt } = script
    const jumpEnd = jumpAt < 0 ? -1 : jumpAt + 1
    for (let t = 0; t < ticks; t++) {
        const relative = jumpAt < 0 ? t : t - jumpAt
        const dir = relative < switchAt ? runDir : afterDir
        let mask = dir < 0 ? KeyBit.LEFT : dir > 0 ? KeyBit.RIGHT : 0
        if (t >= jumpAt && t < jumpEnd) mask |= KeyBit.UP
        if (chainAt >= 0 && t === chainAt) mask |= KeyBit.UP
        if (crouchAfter && relative >= switchAt && !(mask & KeyBit.UP)) mask |= KeyBit.DOWN
        keys[t] = mask
    }
}

function simulate(
    graph: NavGraph,
    rollout: Rollout,
    node: NavNode,
    variant: StartVariant,
    keys: Uint8Array,
    script: Script,
    dx = 0,
    dvx = 0,
) {
    rollout.keys.set(keys.subarray(0, MAX_SCRIPT_TICKS))
    const ticks = Physics.rolloutFromState(
        rollout,
        {
            x: node.x + dx,
            y: node.y,
            velocityX: variant.velocityX === 0 ? 0 : variant.velocityX + dvx * variant.dir,
            crouch: node.crouch,
        },
        MAX_SCRIPT_TICKS,
    )
    return findLanding(graph, rollout.out, ticks, script)
}

function findLanding(
    graph: NavGraph,
    out: Float32Array,
    ticks: number,
    script: Script,
): Landing | null {
    let airTicks = 0
    let landedAt = -1
    for (let t = 0; t < ticks; t++) {
        const grounded = (out[t * ROLLOUT_STRIDE + 4] & 1) === 1
        if (teleportedAt(out, t)) airTicks = MIN_AIR_TICKS
        if (!grounded) {
            airTicks++
            continue
        }
        if (airTicks >= MIN_AIR_TICKS && t > script.chainAt) {
            landedAt = t
            break
        }
        airTicks = 0
    }
    if (landedAt < 0) return null
    const base = landedAt * ROLLOUT_STRIDE
    const node = locateNode(graph, out[base], out[base + 1])
    if (node < 0) return null
    return {
        node,
        ticks: landedAt + 1,
        landX: out[base],
        landVx: out[base + 2],
        path: copyPath(out, landedAt + 1),
    }
}

function teleportedAt(out: Float32Array, t: number) {
    if (t === 0) return false
    const base = t * ROLLOUT_STRIDE
    const dx = out[base] - out[base - ROLLOUT_STRIDE]
    const dy = out[base + 1] - out[base + 1 - ROLLOUT_STRIDE]
    return hypot(dx, dy) > TELEPORT_DISTANCE
}

function besidePad({ col, row }: NavNode) {
    return [-1, 1].some((side) => Map.getTile(col + side, row - 1) === Tile.JUMP_PAD)
}

function copyPath(out: Float32Array, ticks: number) {
    const path = new Float32Array(ticks * 2)
    for (let t = 0; t < ticks; t++) {
        path[t * 2] = out[t * ROLLOUT_STRIDE]
        path[t * 2 + 1] = out[t * ROLLOUT_STRIDE + 1]
    }
    return path
}

function isRobust(graph: NavGraph, rollout: Rollout, candidate: Candidate, keys: Uint8Array) {
    const { fromNode: node, variant, script } = candidate
    for (const dx of PERTURB_X) {
        const landing = simulate(graph, rollout, node, variant, keys, script, dx, 0)
        if (!landing || landing.node !== candidate.node) return false
    }
    if (variant.start === Start.RUN) {
        for (const dvx of PERTURB_VX) {
            const landing = simulate(graph, rollout, node, variant, keys, script, 0, dvx)
            if (!landing || landing.node !== candidate.node) return false
        }
    }
    return true
}

function toEdge(candidate: Candidate, keys: Uint8Array): NewEdge {
    const { fromNode: node, variant, script } = candidate
    const firstDir = script.runDir || script.afterDir
    return {
        kind: EdgeKind.AIR,
        from: node.id,
        to: candidate.node,
        dir: variant.start === Start.RUN ? variant.dir : Math.sign(firstDir),
        start: variant.start,
        crouch: script.crouchAfter,
        cost: candidate.ticks,
        keys: keys.slice(0, candidate.ticks),
        path: candidate.path,
        script,
        landX: candidate.landX,
        landVx: candidate.landVx,
    }
}

function emptyGraph(): NavGraph {
    return {
        cols: Map.getCols(),
        rows: Map.getRows(),
        nodes: [],
        nodeAt: new Int32Array(Map.getCols() * (Map.getRows() + 1)).fill(-1),
        out: [],
        edges: [],
    }
}
