import { Map } from '../../game/map'
import { Physics, PhysicsConstants, ROLLOUT_STRIDE } from '../../game/physics'
import { KeyBit } from '../../game/input'

export const EdgeKind = Object.freeze({ WALK: 0, AIR: 1 })
export const Start = Object.freeze({ STILL: 0, RUN: 1 })

export const RUN_SPEED = 3
export const MAX_SCRIPT_TICKS = 110

const TILE_W = PhysicsConstants.TILE_W
const TILE_H = PhysicsConstants.TILE_H
const HALF_H = PhysicsConstants.PLAYER_HALF_H
const MIN_AIR_TICKS = 3
const KEEP_PER_LINK = 4
const PERTURB_X = [-6, 6]
const PERTURB_VX = [-0.45, 0.25]
const SWITCH_TICKS = [0, 3, 6, 10, 15, 21, 28, 36]
const STILL_JUMP_TICKS = [0, 3, 7, 12]
const RUN_JUMP_TICKS = [-1, 0, 2]
const CROUCH_SPEED = 2

let cached = null

export function getNavGraph() {
    const key = mapKey()
    if (cached?.key !== key) cached = { key, graph: buildNavGraph() }
    return cached.graph
}

export function buildNavGraph(options = {}) {
    const rollout = Physics.createRollout(MAX_SCRIPT_TICKS)
    const graph = {
        cols: Map.getCols(),
        rows: Map.getRows(),
        nodes: [],
        nodeAt: new Int32Array(Map.getCols() * (Map.getRows() + 1)).fill(-1),
        out: [],
        edges: [],
    }
    findNodes(graph, rollout)
    for (const node of graph.nodes) graph.out[node.id] = []
    addWalkEdges(graph, rollout)
    addAirEdges(graph, rollout, options)
    return graph
}

export function nodeCenter(node) {
    return { x: node.x, y: node.y }
}

export function locateNode(graph, x, y) {
    const row = Math.round((y + HALF_H) / TILE_H)
    if (row < 0 || row > graph.rows) return -1
    const col = Math.trunc(x / TILE_W)
    const direct = nodeIndex(graph, col, row)
    if (direct >= 0) return direct
    const offset = x - col * TILE_W < TILE_W / 2 ? -1 : 1
    return nodeIndex(graph, col + offset, row)
}

export function nearestNode(graph, x, y, maxRows = 40) {
    const col = Math.max(0, Math.min(graph.cols - 1, Math.trunc(x / TILE_W)))
    const startRow = Math.round((y + HALF_H) / TILE_H)
    let best = -1
    let bestDist = Infinity
    for (let dr = 0; dr <= maxRows; dr++) {
        for (const row of dr === 0 ? [startRow] : [startRow + dr, startRow - dr]) {
            if (row < 0 || row > graph.rows) continue
            for (let dc = -2; dc <= 2; dc++) {
                const id = nodeIndex(graph, col + dc, row)
                if (id < 0) continue
                const node = graph.nodes[id]
                const dist = Math.hypot(node.x - x, (node.y - y) * 1.5)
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

function nodeIndex(graph, col, row) {
    if (col < 0 || col >= graph.cols || row < 0 || row > graph.rows) return -1
    return graph.nodeAt[row * graph.cols + col]
}

function mapKey() {
    const bricks = Map.getBricksFlat()
    let hash = 2166136261
    for (let i = 0; i < bricks.length; i++) {
        hash ^= bricks[i]
        hash = Math.imul(hash, 16777619)
    }
    return `${Map.getRows()}x${Map.getCols()}:${hash >>> 0}`
}

function findNodes(graph, rollout) {
    for (let row = 1; row <= graph.rows; row++) {
        for (let col = 0; col < graph.cols; col++) {
            if (!Map.isBrick(col, row) || Map.isBrick(col, row - 1) || Map.isBrick(col, row - 2)) {
                continue
            }
            const crouch = Map.isBrick(col, row - 3)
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
            graph.nodes.push({ id, col, row, x, y, crouch })
            graph.nodeAt[row * graph.cols + col] = id
        }
    }
}

function addWalkEdges(graph, rollout) {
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

function walkReach(out, ticks, targetX, targetY, dir) {
    for (let t = 0; t < ticks; t++) {
        const base = t * ROLLOUT_STRIDE
        if ((out[base + 4] & 1) === 0 || Math.abs(out[base + 1] - targetY) > 0.5) return -1
        if ((out[base] - targetX) * dir >= 0) return t + 1
    }
    return -1
}

function addAirEdges(graph, rollout, options) {
    const keys = new Uint8Array(MAX_SCRIPT_TICKS)
    const links = new globalThis.Map()

    for (const node of graph.nodes) {
        for (const variant of startVariants(node)) {
            for (const script of scriptLibrary(variant)) {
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
    if (options.keepCandidates) graph.candidates = links
}

function keepCandidate(links, node, variant, script, landing) {
    const link = `${node.id}:${landing.node}:${variant.start}:${variant.dir}`
    const list = links.get(link) ?? []
    if (list.length >= KEEP_PER_LINK && list.at(-1).ticks <= landing.ticks) return
    list.push({ ...landing, fromNode: node, variant, script })
    list.sort((a, b) => a.ticks - b.ticks)
    if (list.length > KEEP_PER_LINK) list.length = KEEP_PER_LINK
    links.set(link, list)
}

function startVariants(node) {
    const variants = [{ start: Start.STILL, dir: 0, velocityX: 0 }]
    if (!node.crouch) {
        variants.push({ start: Start.RUN, dir: -1, velocityX: -RUN_SPEED })
        variants.push({ start: Start.RUN, dir: 1, velocityX: RUN_SPEED })
    }
    return variants
}

function* scriptLibrary(variant) {
    const jumpTicks = variant.start === Start.RUN ? RUN_JUMP_TICKS : STILL_JUMP_TICKS
    const dirs = variant.start === Start.RUN ? [variant.dir] : [-1, 0, 1]
    for (const runDir of dirs) {
        for (const jumpAt of jumpTicks) {
            if (jumpAt < 0 && runDir === 0) continue
            for (const switchAt of SWITCH_TICKS) {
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

export function writeScript(script, keys, ticks) {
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

function simulate(graph, rollout, node, variant, keys, script, dx = 0, dvx = 0) {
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

function findLanding(graph, out, ticks, script) {
    let airTicks = 0
    let landedAt = -1
    for (let t = 0; t < ticks; t++) {
        const grounded = (out[t * ROLLOUT_STRIDE + 4] & 1) === 1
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

function copyPath(out, ticks) {
    const path = new Float32Array(ticks * 2)
    for (let t = 0; t < ticks; t++) {
        path[t * 2] = out[t * ROLLOUT_STRIDE]
        path[t * 2 + 1] = out[t * ROLLOUT_STRIDE + 1]
    }
    return path
}

function isRobust(graph, rollout, candidate, keys) {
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

function toEdge(candidate, keys) {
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

function addEdge(graph, edge) {
    edge.id = graph.edges.length
    graph.edges.push(edge)
    graph.out[edge.from].push(edge.id)
}
