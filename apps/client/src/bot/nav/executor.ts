import { Physics, ROLLOUT_STRIDE } from '../../game/physics'
import { KeyBit } from '../../game/input'
import {
    EdgeKind,
    MAX_SCRIPT_TICKS,
    Start,
    findFinalLanding,
    lastUpTick,
    locateNode,
    type AirEdge,
    type NavEdge,
    type NavGraph,
} from './graph'
import type { Player } from '../../game/player'

export interface MoveKeys {
    left: boolean
    right: boolean
    up: boolean
    down: boolean
}

interface RunningScript {
    edge: NavEdge
    hop: boolean
    keys: Uint8Array
    path: Float32Array
    length: number
    tick: number
}

export const ExecEvent = Object.freeze({ NONE: 0, ARRIVED: 1, FAILED: 2, DISTURBED: 3 })

const LAUNCH_TOLERANCE_X = 3
const STILL_SPEED = 0.35
const TAKEOFF_SPEED = 2.55
const MIN_RUNWAY = 10
const BACKUP_RUNWAY = 18
const OVERSHOOT = 8
const DISTURBANCE = 6
const REPAIR_SHIFTS = [1, -1, 2, -2, 3, -3, 4, -4]
const MAX_REPAIRS = 24
const GROUND_ACCEL = 0.35
const LANDING_SLACK = 8
const MAX_ROLLOUT_TICKS = MAX_SCRIPT_TICKS + LANDING_SLACK + 8
const HOP_MIN_AIR = 3
const REVERSE_DECEL = 1.15
const GROUND_FRICTION = 1.14

export class Executor {
    readonly keys: MoveKeys = { left: false, right: false, up: false, down: false }
    route: NavEdge[] = []
    index = 0
    event: number = ExecEvent.NONE
    failedEdge: NavEdge | null = null
    rolloutsUsed = 0
    private readonly rollout = Physics.createRollout(MAX_ROLLOUT_TICKS)
    private readonly scriptKeys = new Uint8Array(MAX_ROLLOUT_TICKS)
    private readonly scriptPath = new Float32Array(MAX_ROLLOUT_TICKS * 2)
    script: RunningScript | null = null
    private backingUp = false
    private backupStall = NaN

    constructor(private readonly player: Player) {}

    reset() {
        this.route = []
        this.index = 0
        this.script = null
        this.backingUp = false
        this.event = ExecEvent.NONE
        this.failedEdge = null
    }

    follow(route: NavEdge[] | null) {
        const current = this.route[this.index]
        this.route = route ?? []
        this.index = 0
        if (this.route[0] !== current) this.backingUp = false
    }

    hop(graph: NavGraph, count: number) {
        const player = this.player
        const first = this.route[this.index]
        const allowed = new Set<number>()
        for (let i = 0; i < count; i++) allowed.add(this.route[this.index + i].to)
        const target = graph.nodes[this.route[this.index + count - 1].to]
        const dir = first.dir
        const mask = (dir < 0 ? KeyBit.LEFT : KeyBit.RIGHT) | KeyBit.UP
        const rollout = this.rollout
        const ticks = Math.min(
            rollout.keys.length,
            Math.ceil(Math.abs(target.x - player.x) / 3) + 20,
        )
        rollout.keys.fill(mask, 0, ticks)
        Physics.rolloutFromPlayer(rollout, player, ticks)
        this.rolloutsUsed++
        const out = rollout.out
        let air = 0
        let landing = -1
        for (let t = 0; t < ticks; t++) {
            const base = t * ROLLOUT_STRIDE
            if ((out[base + 4] & 1) === 0) {
                air++
                continue
            }
            if (air >= HOP_MIN_AIR) {
                const node = locateNode(graph, out[base], out[base + 1])
                if (!allowed.has(node)) break
                if (dir * (target.x - out[base]) < -4) break
                landing = t
            }
            air = 0
        }
        if (landing < 0) return false
        this.recordRollout(landing + 1)
        this.scriptKeys[landing] = mask & ~KeyBit.UP
        const to = locateNode(
            graph,
            out[landing * ROLLOUT_STRIDE],
            out[landing * ROLLOUT_STRIDE + 1],
        )
        this.startScript({ ...first, to }, landing + 1, true)
        return true
    }

    get edge(): NavEdge | null {
        return this.script?.edge ?? this.route[this.index] ?? null
    }

    get inScript() {
        return !!this.script
    }

    update(graph: NavGraph) {
        this.event = ExecEvent.NONE
        this.failedEdge = null
        this.rolloutsUsed = 0
        setKeys(this.keys, 0)
        if (this.script) return this.stepScript(graph)

        const edge = this.route[this.index]
        if (!edge) return this.keys
        const player = this.player

        if (!player.isOnGround()) {
            const from = graph.nodes[edge.from]
            const dx = from.x - player.x
            if (Math.abs(dx) > 6) setDir(this.keys, Math.sign(dx))
            return this.keys
        }

        if (edge.kind === EdgeKind.WALK) this.walk(graph, edge)
        else if (edge.start === Start.STILL) this.approachStill(graph, edge)
        else this.approachRun(graph, edge)
        return this.keys
    }

    walk(graph: NavGraph, edge: NavEdge) {
        const player = this.player
        const to = graph.nodes[edge.to]
        const next = this.route[this.index + 1]
        const remaining = edge.dir * (to.x - player.x)

        if (remaining <= 1) {
            this.arrive()
            return
        }

        const speed = edge.dir * player.velocityX
        const mustStop = next && next.kind === EdgeKind.AIR && next.start === Start.STILL
        const action = mustStop ? stopAction(remaining, speed) : 1
        if (action !== 0) setDir(this.keys, action * edge.dir)
        this.keys.down = edge.crouch
    }

    approachStill(graph: NavGraph, edge: AirEdge) {
        const player = this.player
        const from = graph.nodes[edge.from]
        const dx = from.x - player.x
        const vx = player.velocityX

        if (Math.abs(dx) <= LAUNCH_TOLERANCE_X && Math.abs(vx) < STILL_SPEED) {
            this.launch(graph, edge)
            return
        }
        const towards = Math.sign(dx)
        const action =
            Math.abs(dx) <= LAUNCH_TOLERANCE_X ? 0 : stopAction(Math.abs(dx), towards * vx)
        if (action !== 0) setDir(this.keys, action * towards)
        this.keys.down = from.crouch
    }

    approachRun(graph: NavGraph, edge: AirEdge) {
        const player = this.player
        const from = graph.nodes[edge.from]
        const dir = edge.dir
        const ahead = dir * (from.x - player.x)
        const speed = dir * player.velocityX

        if (this.backingUp) {
            const blocked = Math.abs(player.velocityX) < 0.5 && ++this.backupStall > 3
            if (ahead >= BACKUP_RUNWAY || blocked) {
                this.backingUp = false
                if (blocked) {
                    this.launch(graph, edge)
                    return
                }
            } else {
                setDir(this.keys, -dir)
                return
            }
        }

        if (ahead <= 0 && ahead >= -OVERSHOOT && speed >= TAKEOFF_SPEED) {
            this.launch(graph, edge)
            return
        }
        if (
            ahead < -OVERSHOOT ||
            (ahead < MIN_RUNWAY && reachableSpeed(speed, ahead) < TAKEOFF_SPEED)
        ) {
            this.backingUp = true
            setDir(this.keys, -dir)
            return
        }
        setDir(this.keys, dir)
    }

    launch(graph: NavGraph, edge: AirEdge) {
        const length = this.verify(graph, edge, edge.keys) || this.repair(graph, edge)
        if (!length) {
            this.fail(edge)
            return
        }
        this.startScript(edge, length, false)
        this.stepScript(graph)
    }

    verify(graph: NavGraph, edge: AirEdge, keys: Uint8Array) {
        const rollout = this.rollout
        const tail = keys[keys.length - 1] & ~KeyBit.UP
        const ticks = Math.min(rollout.keys.length, keys.length + LANDING_SLACK)
        rollout.keys.set(keys)
        rollout.keys.fill(tail, keys.length, ticks)
        Physics.rolloutFromPlayer(rollout, this.player, ticks)
        this.rolloutsUsed++
        const landing = findFinalLanding(rollout.out, ticks, lastUpTick(keys))
        if (landing < 0) return 0
        const base = landing * ROLLOUT_STRIDE
        if (locateNode(graph, rollout.out[base], rollout.out[base + 1]) !== edge.to) return 0
        this.recordRollout(landing + 1)
        return landing + 1
    }

    repair(graph: NavGraph, edge: AirEdge) {
        const changes = changePoints(edge.keys)
        let tries = 0
        for (const shift of REPAIR_SHIFTS) {
            for (const point of changes) {
                if (tries++ >= MAX_REPAIRS) return 0
                const keys = shiftChange(edge.keys, point, shift)
                if (!keys) continue
                const length = this.verify(graph, edge, keys)
                if (length) return length
            }
        }
        return 0
    }

    startScript(edge: NavEdge, length: number, hop: boolean) {
        const { scriptKeys: keys, scriptPath: path } = this
        this.script = { edge, hop, keys, path, length, tick: 0 }
    }

    recordRollout(length: number) {
        const { scriptKeys, scriptPath } = this
        const { keys, out } = this.rollout
        for (let t = 0; t < length; t++) {
            scriptKeys[t] = keys[t]
            scriptPath[t * 2] = out[t * ROLLOUT_STRIDE]
            scriptPath[t * 2 + 1] = out[t * ROLLOUT_STRIDE + 1]
        }
    }

    stepScript(graph: NavGraph) {
        const script = this.script!
        const player = this.player
        if (script.tick > 0) {
            const t = script.tick - 1
            const dx = Math.abs(player.x - script.path[t * 2])
            const dy = Math.abs(player.y - script.path[t * 2 + 1])
            if (dx > DISTURBANCE || dy > DISTURBANCE) {
                this.script = null
                this.event = ExecEvent.DISTURBED
                return this.keys
            }
        }
        if (script.tick >= script.length) {
            this.script = null
            const node = locateNode(graph, player.x, player.y)
            if (script.hop) {
                this.route = []
                this.index = 0
                this.event = ExecEvent.ARRIVED
            } else if (player.isOnGround() && node === script.edge.to) this.arrive()
            else this.fail(script.edge)
            return this.keys
        }
        setKeys(this.keys, script.keys[script.tick++])
        return this.keys
    }

    arrive() {
        this.index++
        this.backingUp = false
        this.event = ExecEvent.ARRIVED
    }

    fail(edge: NavEdge) {
        this.script = null
        this.backingUp = false
        this.event = ExecEvent.FAILED
        this.failedEdge = edge
        this.route = []
        this.index = 0
    }
}

export function setKeys(keys: MoveKeys, mask: number) {
    keys.up = (mask & KeyBit.UP) !== 0
    keys.down = (mask & KeyBit.DOWN) !== 0
    keys.left = (mask & KeyBit.LEFT) !== 0
    keys.right = (mask & KeyBit.RIGHT) !== 0
}

function setDir(keys: MoveKeys, dir: number) {
    keys.left = dir < 0
    keys.right = dir > 0
}

function stopAction(distance: number, speed: number) {
    if (speed <= STILL_SPEED) return 1
    const coast = coastDistance(speed)
    if (coast <= distance - LAUNCH_TOLERANCE_X) return 1
    if (coast > distance + LAUNCH_TOLERANCE_X && brakeDistance(speed) >= distance) return -1
    return 0
}

function coastDistance(speed: number) {
    let distance = 0
    let v = speed
    while (v > 0.2) {
        v /= GROUND_FRICTION
        distance += v
    }
    return distance
}

function brakeDistance(speed: number) {
    let distance = 0
    let v = speed
    while (v > STILL_SPEED) {
        v -= REVERSE_DECEL
        distance += Math.max(0, v)
    }
    return distance + 1
}

function reachableSpeed(speed: number, distance: number) {
    if (distance <= 0) return speed
    return Math.sqrt(Math.max(0, speed) ** 2 + 2 * GROUND_ACCEL * distance)
}

function changePoints(keys: Uint8Array) {
    const points: number[] = []
    for (let t = 1; t < keys.length; t++) {
        if (keys[t] !== keys[t - 1]) points.push(t)
    }
    return points
}

function shiftChange(keys: Uint8Array, point: number, shift: number) {
    const target = point + shift
    if (target <= 0 || target >= keys.length) return null
    const next = keys.slice()
    if (shift > 0) next.fill(keys[point - 1], point, target)
    else next.fill(keys[point], target, point)
    return next
}
