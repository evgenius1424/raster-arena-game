import { Player } from '../game/player'
import { Map as ArenaMap, Tile, type Item, type ItemType } from '../game/map'
import { Match } from '../game/match'
import {
    Physics,
    PhysicsConstants,
    FORECAST_STRIDE,
    ROLLOUT_STRIDE,
    type Rollout,
} from '../game/physics'
import { Projectiles } from '../game/projectiles'
import { hasAmmo } from '../game/weaponChoice'
import { WeaponId } from '../core/weaponId'
import { aimPitch, clearInputFrame, KeyBit, nextFacing } from '../game/input'
import { hypot } from '../core/math'
import { createRandom, type Rng } from '../core/random'
import { DEFAULT_LEVEL } from './levels'
import { resolveParams, type BotParams } from './params'
import { Perception, type Sighting } from './perception'
import { AimMotor, gaussian } from './aim'
import { Executor, ExecEvent, setKeys, type MoveKeys } from './nav/executor'
import {
    getNavGraph,
    locateNode,
    nearestNode,
    EdgeKind,
    type NavEdge,
    type NavGraph,
} from './nav/graph'
import { createPaths, shortestPaths, routeTo, type Paths } from './nav/planner'
import {
    Mode,
    bestGoal,
    chooseMode,
    itemBenefit,
    itemsByNode,
    scoreGoals,
    type ModeName,
} from './brain'
import {
    CONTINUOUS_WEAPONS,
    EYE_OFFSET,
    WEAPON_PROFILE,
    aimPoint,
    mostValuableWeapon,
    grenadePitch,
    lineClear,
    predictProjectile,
    shotWindow,
    weaponValue,
} from './combat'
import type { Point } from '../themes/types'

const EDGE_PENALTY_TICKS = 150
const EDGE_PENALTY_COST = 400
const PROGRESS_WINDOW = 90
const GOAL_PAUSE_TICKS = 18
const REVISIT_DELAY = 60
const EVADE_CANDIDATES = 6
const DANGER_DIRECT = 26
const DANGER_SPLASH = 58
const HOP_MIN_EDGES = 3
const JUKE_MAX_COST = 45
const FIGHT_RANGE = 1.15
const FIGHT_LINGER = 40
const THROW_NEAR = 90
const THROW_RETRY = 15
const THROW_PATIENCE = 60
const WANDER_RETURN = 0.04
const RESPAWN_TICKS: Partial<Record<ItemType, number>> = {
    health100: 900,
    armor100: 900,
    boost: 1200,
    health5: 300,
    health25: 300,
}

let nextSeed = 1

export interface BotOptions {
    level?: string
    player?: Player
    seed?: number
    params?: Partial<BotParams>
    passive?: boolean
    trace?: Trace | null
    goalOverride?: GoalOverride | null
}

type Trace = (bot: Bot, graph: NavGraph, target: Sighting | null) => void
type GoalOverride = (graph: NavGraph, bot: Bot) => number

interface Evasion {
    keys: Uint8Array
    tick: number
    length: number
}

interface Threat {
    id: number
    path: Float32Array
    ticks: number
}

export class Bot {
    readonly player: Player
    readonly executor: Executor
    nameIndex = 0
    level!: string
    params!: BotParams
    tick!: number
    goal!: number
    mode!: ModeName
    fighting!: boolean
    reaction!: number
    dangerMap!: Map<number, number> | null
    goalOverride: GoalOverride | null
    passive: boolean
    trace: Trace | null
    paths: Paths = createPaths(0)
    private readonly random: Rng
    private readonly enemies: Sighting[] = []
    private readonly penaltyOf = (edge: NavEdge) => this.penalty(edge)
    private readonly perception: Perception
    private readonly motor: AimMotor
    private readonly noiseSeed: number
    private wasDead!: boolean
    private nextThink!: number
    private targetId!: number | null
    private idleTicks!: number
    private departedGoal!: number
    private revisitAt!: number
    private edgePenalty!: Map<number, number>
    private readonly progress = { best: Infinity, since: 0 }
    private pendingWeapon!: number
    private weaponTimer!: number
    private nextThrow!: number
    private throwUntil!: number
    private grenadesHeld = 0
    private triggerTimer!: number
    private holdTimer!: number
    private burst!: number
    private restTimer!: number
    private wander = 0.5
    evasion!: Evasion | null
    private evadedProjectiles!: Set<number>
    private nextJuke!: number
    private fightUntil!: number
    private turnTimer!: number
    private itemSeen!: Map<Item, { active: boolean; at: number }>
    private hopCheckedAt?: number
    private lastTargetPitch = NaN
    private leadTarget?: number
    private leadUntil = 0
    private lead = 0.5
    private evadeRollout?: Rollout
    private evasionKeys?: MoveKeys
    private readonly threats: Threat[] = []
    private threatPool: Threat[] = []
    private candidates?: Uint8Array[]

    constructor(options: BotOptions = {}) {
        this.player = options.player ?? new Player()
        this.random = createRandom(options.seed ?? nextSeed++ * 7919)
        this.perception = new Perception()
        this.motor = new AimMotor(this.random)
        this.executor = new Executor(this.player)
        this.noiseSeed = Math.floor(this.random() * 1e9)
        this.trace = options.trace ?? null
        this.goalOverride = options.goalOverride ?? null
        this.passive = !!options.passive
        this.setLevel(options.level ?? DEFAULT_LEVEL, options.params)
        this.reset()
    }

    setLevel(level: string, overrides?: Partial<BotParams>) {
        this.level = level
        this.params = resolveParams(level, overrides)
        this.threatPool = []
        this.candidates = undefined
        this.evadeRollout = undefined
        this.motor.params = this.params
    }

    reset() {
        this.wasDead = false
        this.tick = 0
        this.nextThink = 0
        this.targetId = null
        this.goal = -1
        this.idleTicks = 0
        this.departedGoal = -1
        this.revisitAt = 0
        this.mode = Mode.ROAM
        this.edgePenalty = new Map()
        this.startProgress(Infinity)
        this.pendingWeapon = -1
        this.weaponTimer = 0
        this.throwUntil = 0
        this.scheduleThrow()
        this.triggerTimer = 0
        this.holdTimer = 0
        this.burst = 0
        this.restTimer = 0
        this.wander = 0
        this.evasion = null
        this.evadedProjectiles = new Set()
        this.nextJuke = 0
        this.fightUntil = 0
        this.fighting = false
        this.turnTimer = 0
        this.reaction = this.params.reactionTicks
        this.itemSeen = new Map()
        this.dangerMap = null
        this.motor.reset()
        this.executor.reset()
        clearInputFrame(this.player.input)
    }

    onDamaged(attacker: Player) {
        if (attacker && attacker !== this.player) this.targetId = attacker.id
    }

    clearInputs() {
        clearInputFrame(this.player.input)
    }

    update(allPlayers: Player[]) {
        const player = this.player
        const input = player.input
        if (player.dead) {
            clearInputFrame(input)
            this.motor.reset()
            this.executor.reset()
            this.evasion = null
            this.wasDead = true
            return
        }
        if (this.wasDead) this.reset()
        this.tick++
        this.perception.record(allPlayers, player)
        const graph = getNavGraph()
        const view = this.perception.observe(this.reaction)
        const team = Match.teamOf(player.id)
        const { enemies } = this
        let count = 0
        for (let i = 0; i < view.length; i++) {
            const e = view[i]
            if (e.dead || e.protected) continue
            if (team === 0 || Match.teamOf(e.id) !== team) enemies[count++] = e
        }
        enemies.length = count
        const target = this.pickTarget(enemies)

        this.updateFight(target)
        if (this.fighting) {
            this.idleTicks = 0
            this.departedGoal = -1
        } else if (this.evasion || this.executor.edge || !player.isOnGround()) {
            this.idleTicks = 0
        } else {
            this.idleTicks++
        }
        if (this.tick >= this.nextThink) this.think(graph, target)

        const keys = this.move(graph, target)
        input.up = keys.up
        input.down = keys.down && !keys.up
        input.left = keys.left
        input.right = keys.right

        this.aimAndFire(target)
        this.handleWeapon(target)
        this.trace?.(this, graph, target)
    }

    think(graph: NavGraph, target: Sighting | null) {
        const p = this.params
        this.nextThink = this.tick + p.thinkTicks + Math.floor(this.random() * 3)
        this.reaction = p.reactionTicks + Math.floor(this.random() * (p.reactionJitter + 1))
        this.updateItemMemory()
        this.mode = chooseMode(this, target)

        const source = this.currentNode(graph)
        if (source < 0) return
        const paths = this.pathsFrom(graph, source)
        let goal
        if (this.goalOverride) {
            goal = this.goalOverride(graph, this)
        } else {
            const scores = scoreGoals(this, graph, paths, target, this.mode)
            // A completed route has zero distance, so trackProgress cannot detect this stall.
            if (source === this.goal && this.idleTicks >= GOAL_PAUSE_TICKS) {
                this.departedGoal = source
                this.revisitAt = this.tick + REVISIT_DELAY
            }
            // Keep the old spot from winning again before the bot can leave it.
            if (this.departedGoal >= 0 && this.tick < this.revisitAt) {
                scores[this.departedGoal] = -Infinity
            }
            goal = bestGoal(scores, this.goal, p.goalStickiness)
        }
        if (goal < 0) return

        if (goal !== this.goal) {
            this.goal = goal
            this.startProgress(Infinity)
        }
        this.trackProgress(paths.dist[goal])
        if (!this.executor.inScript) this.executor.follow(routeTo(graph, paths, goal))
    }

    pathsFrom(graph: NavGraph, source: number) {
        const nodes = graph.nodes.length
        if (this.paths.dist.length !== nodes) this.paths = createPaths(nodes)
        shortestPaths(this.paths, graph, source, this.penaltyOf)
        return this.paths
    }

    move(graph: NavGraph, target: Sighting | null) {
        const exec = this.executor
        if (this.evasion) {
            const keys = this.stepEvasion()
            if (keys) return keys
        }
        if (!exec.inScript) this.considerEvasion()
        if (this.evasion) return this.stepEvasion() ?? exec.keys

        if (
            this.fighting &&
            !exec.inScript &&
            exec.route.length === exec.index &&
            this.tick >= this.nextJuke
        ) {
            this.juke(graph, target)
        }
        if (!exec.inScript) this.considerHop(graph)

        const keys = exec.update(graph)
        if (exec.event === ExecEvent.FAILED) {
            this.penalize(exec.failedEdge)
            this.replan(graph)
        } else if (exec.event === ExecEvent.ARRIVED || exec.event === ExecEvent.DISTURBED) {
            if (exec.index >= exec.route.length || exec.event === ExecEvent.DISTURBED) {
                this.replan(graph)
            }
        }
        this.applyTurnShot(keys, target)
        return keys
    }

    replan(graph: NavGraph) {
        if (this.goal < 0) return
        const source = this.currentNode(graph)
        if (source < 0) return
        const paths = this.pathsFrom(graph, source)
        this.executor.follow(routeTo(graph, paths, this.goal))
        if (!this.executor.route.length && source !== this.goal) this.nextThink = this.tick
    }

    juke(graph: NavGraph, target: Sighting | null) {
        const p = this.params
        this.nextJuke = this.tick + Math.round(p.jukeInterval * (0.6 + this.random() * 0.8))
        const source = this.currentNode(graph)
        if (source < 0 || source !== this.goal) return
        const options: { edge: NavEdge; weight: number }[] = []
        for (const edgeId of graph.out[source]) {
            const edge = graph.edges[edgeId]
            if (edge.cost > JUKE_MAX_COST || this.penalty(edge) > 0) continue
            const to = graph.nodes[edge.to]
            if (to.lava) continue
            if (target && this.canSee(target) && !lineClear(to, EYE_OFFSET, target, 8)) continue
            const air = edge.kind === EdgeKind.AIR
            const weight = air ? p.jukeJumpChance : 1 - p.jukeJumpChance
            if (weight > 0) options.push({ edge, weight })
        }
        const pick = weightedPick(options, this.random)
        if (pick) this.executor.follow([pick.edge, ...backRoute(graph, pick.edge, source)])
    }

    considerHop(graph: NavGraph) {
        const exec = this.executor
        const route = exec.route
        if (route.length - exec.index < HOP_MIN_EDGES || !this.player.isOnGround()) return
        const first = route[exec.index]
        if (first.kind !== EdgeKind.WALK || first.crouch) return
        let count = 0
        while (
            exec.index + count < route.length &&
            route[exec.index + count].kind === EdgeKind.WALK &&
            route[exec.index + count].dir === first.dir &&
            !route[exec.index + count].crouch
        ) {
            count++
        }
        if (count < HOP_MIN_EDGES) return
        if (this.hopCheckedAt === exec.index + route.length * 1000 + first.id) return
        this.hopCheckedAt = exec.index + route.length * 1000 + first.id
        if (this.random() > this.params.hopChance) return
        exec.hop(graph, count)
    }

    applyTurnShot(keys: MoveKeys, target: Sighting | null) {
        const player = this.player
        if (!target || !this.fighting || this.executor.inScript || this.evasion) {
            this.turnTimer = 0
            return
        }
        const dir = Math.sign(target.x - player.x)
        if (!dir) return
        if (this.turnTimer > 0) {
            this.turnTimer--
            keys.left = dir < 0
            keys.right = dir > 0
            return
        }
        const facingLeft = nextFacing(player, keys)
        if (facingLeft === dir < 0) return
        const ready = player.fireCooldown <= this.params.turnShotLead
        if (!ready || !this.canSee(target)) return
        this.turnTimer = 3 + this.params.triggerDelay + Math.floor(this.random() * 3)
        keys.left = dir < 0
        keys.right = dir > 0
    }

    aimAndFire(target: Sighting | null) {
        const player = this.player
        const input = player.input
        input.fire = false
        input.pitchDelta = 0
        const facingLeft = nextFacing(player, input)
        const pitch = aimPitch(player)

        const ahead = target && (facingLeft ? target.x <= player.x + 4 : target.x >= player.x - 4)
        if (!ahead || !this.fighting) {
            input.pitchDelta = this.motor.step(pitch, 0, 0)
            this.triggerTimer = 0
            this.holdTimer = 0
            this.lastTargetPitch = NaN
            return
        }

        const p = this.params
        const weapon = player.currentWeapon
        const origin = Physics.fireOrigin(player, weapon)
        const aim = aimPoint(weapon, origin, target, this.leadFor(target))
        let targetPitch
        let hasShot = true
        if (aim.lob) {
            const lob = grenadePitch(origin, facingLeft, target)
            hasShot = lob !== null
            targetPitch = lob ?? 0
        } else {
            targetPitch = Math.atan2(aim.y - origin.y, Math.abs(aim.x - origin.x))
        }
        targetPitch += this.stepWander()
        const targetSpeed = Number.isNaN(this.lastTargetPitch)
            ? 0
            : targetPitch - this.lastTargetPitch
        this.lastTargetPitch = targetPitch
        const delta = this.motor.step(pitch, targetPitch, clamp(targetSpeed, -0.1, 0.1))
        input.pitchDelta = delta

        const inFront = facingLeft ? aim.x <= origin.x + 4 : aim.x >= origin.x - 4
        const distance = hypot(aim.x - origin.x, aim.y - origin.y)
        const nextPitch = clamp(pitch + delta, -Math.PI / 2, Math.PI / 2)
        const angle = facingLeft ? Math.PI - nextPitch : nextPitch
        const reachable =
            aim.lob ||
            PhysicsConstants.getSplashRadius(weapon) > 0 ||
            lineClear(origin, 0, target, 10)
        const open =
            hasShot &&
            inFront &&
            reachable &&
            shotWindow(
                player,
                weapon,
                angle,
                targetPitch - nextPitch,
                distance,
                aim,
                p.fireTolerance,
            )
        if (open) {
            this.triggerTimer = this.holdTimer > 0 ? p.triggerDelay + 1 : this.triggerTimer + 1
            if (this.triggerTimer > p.triggerDelay) {
                this.holdTimer = CONTINUOUS_WEAPONS.has(weapon) ? p.fireHold : 2
            }
        } else {
            this.triggerTimer = 0
            if (this.holdTimer > 0) this.holdTimer--
        }
        const holding = this.holdTimer > 0 && inFront && CONTINUOUS_WEAPONS.has(weapon)
        const wantsFire = (open && this.triggerTimer > p.triggerDelay) || holding
        input.fire = !this.passive && wantsFire && !this.resting()
    }

    stepWander() {
        const { aimWander } = this.params
        if (!aimWander) return 0
        const drift = gaussian(this.random) * aimWander * Math.sqrt(2 * WANDER_RETURN)
        this.wander += drift - this.wander * WANDER_RETURN
        return this.wander
    }

    resting() {
        const { fireBurst, fireRest } = this.params
        if (!fireRest) return false
        if (this.restTimer > 0) {
            this.restTimer--
            return true
        }
        if (++this.burst >= fireBurst) {
            this.burst = 0
            this.restTimer = Math.round(fireRest * (0.6 + this.random() * 0.8))
        }
        return false
    }

    leadFor(target: Sighting) {
        if (this.leadTarget !== target.id || this.tick >= this.leadUntil) {
            this.leadTarget = target.id
            this.leadUntil = this.tick + 25 + Math.floor(this.random() * 40)
            this.lead = Math.max(0, 1 + gaussian(this.random) * this.params.leadNoise)
        }
        return this.lead
    }

    handleWeapon(target: Sighting | null) {
        const player = this.player
        const input = player.input
        input.weaponSwitch = -1
        if (this.weaponTimer > 0) {
            if (--this.weaponTimer === 0 && this.pendingWeapon >= 0) {
                input.weaponSwitch = this.pendingWeapon
                this.pendingWeapon = -1
            }
            return
        }
        if (!target || this.throwing()) return
        const distance = hypot(target.x - player.x, target.y - player.y)
        if (this.considerThrow(target, distance)) return
        const weapon = mostValuableWeapon(player, distance, target)
        if (weapon === player.currentWeapon) return
        const value = weaponValue(player, weapon, distance, target)
        const current = weaponValue(player, player.currentWeapon, distance, target)
        if (value <= current * (1 + this.params.weaponSwitchMargin) && current > 0) return
        this.switchTo(weapon)
    }

    switchTo(weapon: number) {
        this.pendingWeapon = weapon
        this.weaponTimer = Math.max(
            1,
            Math.round(this.params.weaponSwitchDelay * (0.6 + this.random() * 0.8)),
        )
    }

    throwing() {
        const thrown = this.player.ammo[WeaponId.GRENADE] < this.grenadesHeld
        if (thrown) this.throwUntil = 0
        return this.tick < this.throwUntil
    }

    considerThrow(target: Sighting, distance: number) {
        const player = this.player
        if (this.passive || !this.fighting || this.tick < this.nextThrow) return false
        this.nextThrow = this.tick + THROW_RETRY
        const { far } = WEAPON_PROFILE[WeaponId.GRENADE]
        if (distance < THROW_NEAR || distance > far) return false
        if (!hasAmmo(player, WeaponId.GRENADE)) return false
        const facingLeft = target.x < player.x
        if (grenadePitch(player, facingLeft, target) === null) return false
        this.grenadesHeld = player.ammo[WeaponId.GRENADE]
        this.throwUntil = this.tick + THROW_PATIENCE
        this.scheduleThrow()
        if (player.currentWeapon !== WeaponId.GRENADE) this.switchTo(WeaponId.GRENADE)
        return true
    }

    scheduleThrow() {
        this.nextThrow =
            this.tick + Math.round(this.params.grenadeInterval * (0.4 + this.random() * 1.2))
    }

    considerEvasion() {
        if (!this.player.isOnGround() && this.executor.inScript) return
        const threats = this.observedThreats()
        if (!threats.length) return
        const p = this.params
        const horizon = p.dodgeHorizon
        const candidates = this.evasionCandidates(horizon)
        const rollout = (this.evadeRollout ??= Physics.createRollout(horizon + 2))
        let best: Uint8Array | null = null
        let bestClearance = 0
        let baseline = 0
        for (const keys of candidates) {
            rollout.keys.set(keys)
            Physics.rolloutFromPlayer(rollout, this.player, horizon)
            const clearance = endsInLava(rollout.out, horizon)
                ? 0
                : threatClearance(rollout.out, horizon, threats)
            if (!baseline) baseline = clearance
            if (best && clearance <= bestClearance) continue
            best = keys
            bestClearance = clearance
        }
        if (!best || baseline >= DANGER_SPLASH || bestClearance < baseline + 16) return
        for (const threat of threats) this.evadedProjectiles.add(threat.id)
        if (this.random() > p.dodgeSkill) return
        this.evasion = { keys: best, tick: 0, length: Math.min(horizon, 18) }
        this.executor.follow([])
    }

    stepEvasion() {
        const evasion = this.evasion!
        if (evasion.tick >= evasion.length) {
            this.evasion = null
            this.nextThink = this.tick
            return null
        }
        const keys =
            this.evasionKeys ??
            (this.evasionKeys = { left: false, right: false, up: false, down: false })
        setKeys(keys, evasion.keys[evasion.tick++])
        return keys
    }

    evasionCandidates(horizon: number) {
        const exec = this.executor
        const current = exec.keys
        const dir =
            current.left !== current.right
                ? current.left
                    ? -1
                    : 1
                : this.player.facingLeft
                  ? -1
                  : 1
        const side = dir < 0 ? KeyBit.LEFT : KeyBit.RIGHT
        const back = dir < 0 ? KeyBit.RIGHT : KeyBit.LEFT
        const candidates = (this.candidates ??= Array.from(
            { length: EVADE_CANDIDATES },
            () => new Uint8Array(horizon),
        ))
        fillKeys(candidates[0], current.left === current.right ? 0 : side)
        fillKeys(candidates[1], side, KeyBit.UP)
        fillKeys(candidates[2], back)
        fillKeys(candidates[3], back, KeyBit.UP)
        fillKeys(candidates[4], 0, KeyBit.UP)
        fillKeys(candidates[5], KeyBit.DOWN)
        return candidates
    }

    observedThreats() {
        const { threats, threatPool } = this
        const horizon = this.params.dodgeHorizon
        const projectiles = Projectiles.getAll()
        let count = 0
        for (let i = 0; i < projectiles.length; i++) {
            const proj = projectiles[i]
            if (!proj.active || proj.ownerId === this.player.id) continue
            if (proj.age < this.reaction) continue
            if (this.evadedProjectiles.has(proj.id)) continue
            const dx = this.player.x - proj.x
            const dy = this.player.y - proj.y
            if (dx * proj.velocityX + dy * proj.velocityY <= 0 && proj.type !== 'grenade') continue
            if (hypot(dx, dy) > 420) continue
            const threat = (threatPool[count] ??= {
                id: 0,
                path: new Float32Array(horizon * FORECAST_STRIDE),
                ticks: 0,
            })
            threat.id = proj.id
            threat.ticks = predictProjectile(proj, horizon, threat.path)
            threats[count++] = threat
        }
        threats.length = count
        return threats
    }

    pickTarget(enemies: Sighting[]) {
        if (!enemies.length) {
            this.targetId = null
            return null
        }
        const player = this.player
        let best: Sighting | null = null
        let bestScore = -Infinity
        for (let i = 0; i < enemies.length; i++) {
            const enemy = enemies[i]
            const dist = hypot(enemy.x - player.x, enemy.y - player.y)
            let score = -dist / 100
            if (enemy.id === this.targetId) score += 1.5
            if (this.canSee(enemy)) score += 2
            if (score > bestScore) {
                bestScore = score
                best = enemy
            }
        }
        this.targetId = best!.id
        return best
    }

    updateFight(target: Sighting | null) {
        if (target) {
            const distance = hypot(target.x - this.player.x, target.y - this.player.y)
            const reach = WEAPON_PROFILE[this.player.currentWeapon].far * FIGHT_RANGE
            if (distance <= reach && this.canSee(target)) this.fightUntil = this.tick + FIGHT_LINGER
        } else {
            this.fightUntil = 0
        }
        this.fighting = this.tick < this.fightUntil
    }

    canSee(target: Point) {
        return lineClear(this.player, EYE_OFFSET, target, 8)
    }

    currentNode(graph: NavGraph) {
        const player = this.player
        if (player.isOnGround()) {
            const node = locateNode(graph, player.x, player.y)
            if (node >= 0) return node
        }
        const edge = this.executor.edge
        if (edge && this.executor.inScript) return edge.to
        return nearestNode(graph, player.x, player.y)
    }

    penalty(edge: NavEdge) {
        const until = this.edgePenalty.get(edge.id)
        if (until == null) return 0
        if (until <= this.tick) {
            this.edgePenalty.delete(edge.id)
            return 0
        }
        return EDGE_PENALTY_COST
    }

    penalize(edge: NavEdge | null) {
        if (edge) this.edgePenalty.set(edge.id, this.tick + EDGE_PENALTY_TICKS)
    }

    trackProgress(distance: number) {
        if (distance < this.progress.best - 2) {
            this.startProgress(distance)
            return
        }
        if (distance > 0 && this.tick - this.progress.since > PROGRESS_WINDOW) {
            this.penalize(this.executor.edge)
            this.startProgress(Infinity)
            this.goal = -1
        }
    }

    startProgress(best: number) {
        this.progress.best = best
        this.progress.since = this.tick
    }

    updateItemMemory() {
        for (const item of itemsByNode(getNavGraph()).values()) {
            const seen = this.itemSeen.get(item)
            if (!seen) this.itemSeen.set(item, { active: item.active, at: this.tick })
            else if (item.active || seen.active) {
                seen.active = item.active
                seen.at = this.tick
            }
        }
    }

    itemValue(item: Item, travel: number) {
        const benefit = itemBenefit(this.player, item)
        if (benefit <= 0) return 0
        if (item.active) return benefit
        const seen = this.itemSeen.get(item)
        if (!seen || seen.active) return 0
        const respawn = respawnTicks(item)
        const due = seen.at + respawn - this.tick
        return due <= travel + 20 && due > -60 ? benefit * 0.8 : 0
    }

    hasUsefulItem() {
        for (const item of itemsByNode(getNavGraph()).values()) {
            if (item.active && itemBenefit(this.player, item) > 0.3) return true
        }
        return false
    }

    goalNoise(nodeId: number) {
        const bucket = Math.floor(this.tick / 240)
        const h = Math.imul(nodeId * 374761393 + bucket * 668265263 + this.noiseSeed, 1274126177)
        return ((h >>> 0) % 1000) / 1000 - 0.5
    }
}

function respawnTicks(item: Item) {
    return RESPAWN_TICKS[item.type] ?? 600
}

function fillKeys(keys: Uint8Array, mask: number, first = 0) {
    keys.fill(mask)
    keys[0] |= first
}

function endsInLava(out: Float32Array, horizon: number) {
    const base = (horizon - 1) * ROLLOUT_STRIDE
    const { TILE_W, TILE_H, PLAYER_HALF_H } = PhysicsConstants
    const col = Math.trunc(out[base] / TILE_W)
    const row = Math.trunc((out[base + 1] + PLAYER_HALF_H - 1) / TILE_H)
    return ArenaMap.getTile(col, row) === Tile.LAVA
}

function threatClearance(out: Float32Array, horizon: number, threats: Threat[]) {
    let clearance = Infinity
    for (let i = 0; i < threats.length; i++) {
        const threat = threats[i]
        const n = Math.min(threat.ticks, horizon)
        for (let t = 0; t < n; t++) {
            const bx = out[t * ROLLOUT_STRIDE]
            const by = out[t * ROLLOUT_STRIDE + 1]
            const px = threat.path[t * FORECAST_STRIDE]
            const py = threat.path[t * FORECAST_STRIDE + 1]
            const exploded = threat.path[t * FORECAST_STRIDE + 2] === 1
            const d = hypot(bx - px, by - py)
            const margin = exploded ? d - DANGER_SPLASH + DANGER_DIRECT : d
            if (margin < clearance) clearance = margin
            if (exploded) break
        }
    }
    return clearance
}

function backRoute(graph: NavGraph, edge: NavEdge, home: number) {
    for (const id of graph.out[edge.to]) {
        const back = graph.edges[id]
        if (back.to === home) return [back]
    }
    return []
}

function weightedPick(options: { edge: NavEdge; weight: number }[], random: Rng) {
    const total = options.reduce((sum, o) => sum + o.weight, 0)
    if (total <= 0) return null
    let roll = random() * total
    for (const option of options) {
        roll -= option.weight
        if (roll <= 0) return option
    }
    return options.at(-1)
}

function clamp(v: number, min: number, max: number) {
    return v < min ? min : v > max ? max : v
}
