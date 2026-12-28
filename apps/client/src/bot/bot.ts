import { Player } from '../game/player'
import { Map as ArenaMap, Tile, type Item } from '../game/map'
import { Match } from '../game/match'
import {
    Physics,
    PhysicsConstants,
    FORECAST_STRIDE,
    ROLLOUT_STRIDE,
    type Rollout,
} from '../game/physics'
import { Projectiles } from '../game/projectiles'
import { aimPitch, clearInputFrame, KeyBit, nextFacing } from '../game/input'
import { hypot } from '../core/math'
import { chooseAutoSwitch, createWeaponTracker, hasAmmo, PickupSwitch } from '../game/weaponChoice'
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
    lineClear,
    predictProjectile,
    shotWindow,
    weaponValue,
} from './combat'
import { Memory } from './memory'
import { perchesOf, type Perch } from './perches'
import { planThrow, type Throw } from './throws'
import { WeaponId } from '../core/weaponId'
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
const FORGET_TICKS = 75
const TURN_STEP_TICKS = 4
const USELESS_WEAPON_PATIENCE = 0.3
const NEUTRAL_DISTANCE = 160
const PERCH_MAX_TRAVEL = 300
const PERCH_ARRIVE_TICKS = 450
const PERCH_CLOSE_ENEMY = 130
const PERCH_PAIN = 25
const PERCH_LONGEST = 2
const PERCH_SLACK = 12
const ALERT_NOTICE = 0.6
const FASTEST_NOTICE = 8
const THROW_MEMORY = 200
const THROW_RETRY = 20
const THROW_PATIENCE = 160
const THROW_AIM_ERROR = 0.03
const THROW_WATCH_TICKS = 45
const WANDER_RETURN = 0.04
const HUNT_TICKS = 500
const HEAL_SOON_TICKS = 200
const HURT_WEIGHT = 0.25
const DEATH_WEIGHT = 1
const HIT_WEIGHT = -0.15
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

interface Hold {
    perch: Perch
    settled: boolean
    until: number
    latest: number
    health: number
}

interface PlannedThrow extends Throw {
    until: number
    weaponBefore: number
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
    readonly memory = new Memory()
    private restlessAt!: number
    private huntUntil!: number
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
    targetId!: number | null
    private idleTicks!: number
    private departedGoal!: number
    private revisitAt!: number
    private edgePenalty!: Map<number, number>
    private readonly progress = { best: Infinity, since: 0 }
    private pendingWeapon!: number
    private weaponTimer!: number
    private weaponSince!: number
    private readonly weaponTracker = createWeaponTracker()
    private focusUntil!: number
    private noticedId!: number | null
    private noticeTimer!: number
    private unseenTicks!: number
    private goalUntil!: number
    private goalFighting!: boolean
    private goalHadItem!: boolean
    private nextTurnShot!: number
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
    private turnStep = 0
    hold!: Hold | null
    planned!: PlannedThrow | null
    private nextPerch!: number
    private nextThrow!: number
    private readonly lastSeen = { x: 0.5, y: 0.5, tick: -Infinity }
    private readonly holdKeys: MoveKeys = { left: false, right: false, up: false, down: false }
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
        this.weaponSince = -Infinity
        this.weaponTracker.ready = false
        this.focusUntil = 0
        this.noticedId = null
        this.noticeTimer = 0
        this.unseenTicks = 0
        this.goalUntil = 0
        this.goalFighting = false
        this.goalHadItem = false
        this.nextTurnShot = 0
        this.hold = null
        this.planned = null
        this.nextPerch = this.after(this.params.perchInterval * 0.5)
        this.nextThrow = this.after(this.params.throwInterval * 0.3)
        this.lastSeen.tick = -Infinity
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
        this.calmDown()
        this.motor.reset()
        this.executor.reset()
        clearInputFrame(this.player.input)
    }

    onDamaged(attacker: Player) {
        if (!attacker || attacker === this.player) return
        this.calmDown()
        this.memory.mark(getNavGraph(), this.player, HURT_WEIGHT)
        if (this.fighting) return
        const watching = this.targetId !== null && this.unseenTicks === 0
        if (watching) return
        this.focusOn(attacker.id)
    }

    onHit() {
        this.calmDown()
        this.memory.mark(getNavGraph(), this.player, HIT_WEIGHT)
    }

    clearInputs() {
        clearInputFrame(this.player.input)
    }

    update(allPlayers: Player[]) {
        const player = this.player
        const input = player.input
        this.memory.step()
        if (player.dead) {
            if (!this.wasDead) this.memory.mark(getNavGraph(), player, DEATH_WEIGHT)
            clearInputFrame(input)
            this.motor.reset()
            this.executor.reset()
            this.evasion = null
            this.wasDead = true
            return
        }
        if (this.wasDead) this.reset()
        this.tick++
        if (this.tick > this.huntUntil) this.calmDown()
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

        this.updateHold(graph, target)
        input.lookLeft = false
        input.lookRight = false
        const keys = this.move(graph, target)
        input.up = keys.up
        input.down = keys.down && !keys.up
        input.left = keys.left
        input.right = keys.right

        if (this.planned) this.aimThrow(this.planned)
        else this.aimAndFire(target)
        this.handleWeapon(target)
        this.trace?.(this, graph, target)
    }

    think(graph: NavGraph, target: Sighting | null) {
        const p = this.params
        this.nextThink = this.tick + p.thinkTicks + Math.floor(this.random() * 3)
        this.updateItemMemory()
        const previousMode = this.mode
        this.mode = chooseMode(this, target)

        const source = this.currentNode(graph)
        if (source < 0) return
        const paths = this.pathsFrom(graph, source)
        let goal
        if (this.goalOverride) {
            goal = this.goalOverride(graph, this)
        } else if (this.hold || this.considerHold(graph, paths, source, target)) {
            goal = this.hold!.perch.node
        } else if (source !== this.goal && this.mode === previousMode && this.keepsGoal(graph)) {
            goal = this.goal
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
            this.commitToGoal(graph)
            this.startProgress(Infinity)
        }
        this.trackProgress(paths.dist[goal])
        if (!this.executor.inScript) this.executor.follow(routeTo(graph, paths, goal))
    }

    commitToGoal(graph: NavGraph) {
        const { goalCommit } = this.params
        this.goalFighting = this.fighting
        this.goalUntil = this.tick + goalCommit * (this.fighting ? 0.5 : 1)
        this.goalHadItem = this.goalHasItem(graph)
    }

    keepsGoal(graph: NavGraph) {
        return (
            this.goal >= 0 &&
            this.tick < this.goalUntil &&
            this.fighting === this.goalFighting &&
            (!this.goalHadItem || this.goalHasItem(graph))
        )
    }

    goalHasItem(graph: NavGraph) {
        const item = itemsByNode(graph).get(this.goal)
        return !!item && this.itemValue(item, this.paths.dist[this.goal]) > 0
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
        if (this.hold?.settled) return this.holdStill(this.hold, target)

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
            this.turnStep++
            const stepping = this.turnStep <= TURN_STEP_TICKS
            keys.left = stepping && dir < 0
            keys.right = stepping && dir > 0
            keys.up = false
            return
        }
        const facingLeft = nextFacing(player, keys)
        if (facingLeft === dir < 0) return
        const ready = player.fireCooldown <= this.params.turnShotLead
        if (!ready || this.tick < this.nextTurnShot || !this.canSee(target)) return
        const { turnShotHold, turnShotRest } = this.params
        this.turnStep = 0
        this.turnTimer = Math.round(turnShotHold * (0.7 + this.random() * 0.6))
        this.nextTurnShot = this.tick + this.turnTimer + turnShotRest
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
            const restPitch = this.hold?.settled ? this.hold.perch.pitch : 0
            input.pitchDelta = this.motor.step(pitch, restPitch, 0)
            this.triggerTimer = 0
            this.holdTimer = 0
            this.lastTargetPitch = NaN
            return
        }

        const p = this.params
        const weapon = player.currentWeapon
        const origin = Physics.fireOrigin(player, weapon)
        const aim = aimPoint(weapon, origin, target, this.leadFor(target))
        const targetPitch =
            Math.atan2(aim.y - origin.y, Math.abs(aim.x - origin.x)) + this.stepWander()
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
            PhysicsConstants.getSplashRadius(weapon) > 0 || lineClear(origin, 0, target, 10)
        const open =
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
        const armed = !this.passive && weapon !== WeaponId.GRENADE
        input.fire = armed && wantsFire && !this.resting()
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
        chooseAutoSwitch(this.weaponTracker, player, input, PickupSwitch.BETTER)
        if (input.weaponSwitch === WeaponId.GRENADE) input.weaponSwitch = -1
        if (input.weaponSwitch >= 0) {
            this.pendingWeapon = -1
            this.weaponTimer = 0
            this.weaponSince = this.tick
            return
        }
        if (this.weaponTimer > 0) {
            if (--this.weaponTimer === 0 && this.pendingWeapon >= 0) {
                input.weaponSwitch = this.pendingWeapon
                this.pendingWeapon = -1
                this.weaponSince = this.tick
            }
            return
        }
        if (this.planned) {
            if (player.currentWeapon !== WeaponId.GRENADE) this.switchTo(WeaponId.GRENADE)
            return
        }
        const { weaponCommit, weaponSwitchMargin } = this.params
        const empty = !hasAmmo(player, player.currentWeapon)
        const watching = !!this.hold?.settled && !this.fighting
        const armed = player.currentWeapon !== WeaponId.GRENADE
        if (!empty && armed && !watching && !(target && this.fighting)) return
        const distance = watching
            ? this.hold!.perch.reach
            : target
              ? hypot(target.x - player.x, target.y - player.y)
              : NEUTRAL_DISTANCE
        const current = weaponValue(player, player.currentWeapon, distance, target)
        const useless = current <= 0 || this.restless
        const patience = weaponCommit * (useless ? USELESS_WEAPON_PATIENCE : 1)
        if (!empty && this.tick - this.weaponSince < patience) return
        const weapon = mostValuableWeapon(player, distance, target)
        if (weapon === player.currentWeapon) return
        const value = weaponValue(player, weapon, distance, target)
        if (value <= current * (1 + weaponSwitchMargin)) return
        this.switchTo(weapon)
    }

    switchTo(weapon: number) {
        const { weaponSwitchDelay } = this.params
        this.pendingWeapon = weapon
        this.weaponTimer = Math.max(1, Math.round(weaponSwitchDelay * (0.6 + this.random() * 0.8)))
    }

    considerHold(graph: NavGraph, paths: Paths, source: number, target: Sighting | null) {
        if (this.passive || this.fighting || !this.player.isOnGround()) return false
        if (this.considerThrow(source)) return true
        const perches = perchesOf(graph)
        if (this.tick < this.nextPerch) return false
        if (this.mode === Mode.RETREAT || this.mode === Mode.HUNT) return false
        this.nextPerch = this.after(this.params.perchInterval * 0.2)
        let best: Perch | null = null
        let bestScore = -Infinity
        for (let i = 0; i < perches.length; i++) {
            const perch = perches[i]
            const travel = paths.dist[perch.node]
            if (!(travel <= PERCH_MAX_TRAVEL)) continue
            const { x } = graph.nodes[perch.node]
            if (target && target.x < x !== perch.facingLeft) continue
            const score =
                perch.value / perches[0].value -
                travel / PERCH_MAX_TRAVEL -
                this.memory.at(graph, perch.node) +
                this.random() * 0.6
            if (score <= bestScore) continue
            bestScore = score
            best = perch
        }
        if (best) this.startHold(best, PERCH_ARRIVE_TICKS)
        return !!best
    }

    considerThrow(source: number) {
        const { player, lastSeen } = this
        if (this.tick < this.nextThrow || this.planned) return false
        if (this.tick - lastSeen.tick > THROW_MEMORY) return false
        if (!hasAmmo(player, WeaponId.GRENADE)) return false
        this.nextThrow = this.tick + THROW_RETRY
        const plan = planThrow(player, lastSeen)
        if (!plan) return false
        this.planned = {
            ...plan,
            until: this.tick + THROW_PATIENCE,
            weaponBefore: player.currentWeapon,
        }
        this.nextThrow = this.after(this.params.throwInterval)
        const reach = hypot(lastSeen.x - player.x, lastSeen.y - player.y)
        if (!this.hold) this.startHold({ ...plan, node: source, reach, value: 0 }, THROW_PATIENCE)
        return true
    }

    startHold(perch: Perch, patience: number) {
        this.hold = {
            perch,
            settled: false,
            until: this.tick + patience,
            latest: Infinity,
            health: this.player.health,
        }
    }

    updateHold(graph: NavGraph, target: Sighting | null) {
        const { hold, player } = this
        if (!hold) return
        const node = graph.nodes[hold.perch.node]
        const near = Math.abs(player.x - node.x) < PERCH_SLACK && Math.abs(player.y - node.y) < 8
        const { perchHold } = this.params
        if (!hold.settled && near && player.isOnGround()) {
            hold.settled = true
            this.executor.follow([])
            hold.until = this.planned ? this.planned.until : this.after(perchHold)
            hold.latest = this.tick + perchHold * PERCH_LONGEST
        }
        if (this.planned && (this.fighting || this.tick > this.planned.until)) this.dropThrow()
        const enemyNear =
            this.fighting &&
            !!target &&
            hypot(target.x - player.x, target.y - player.y) < PERCH_CLOSE_ENEMY
        const hurt = player.health < hold.health - PERCH_PAIN
        const interrupted = hold.settled ? enemyNear || hurt || !near : this.fighting
        if (interrupted || (!this.planned && this.restless)) return this.endHold()
        if (hold.settled && this.fighting)
            hold.until = Math.max(hold.until, this.tick + FIGHT_LINGER)
        if (this.tick > Math.min(hold.until, hold.latest)) this.endHold()
        else if (hold.settled && !this.fighting) this.considerThrow(hold.perch.node)
    }

    endHold() {
        if (this.planned) this.dropThrow()
        const sniping = hasAmmo(this.player, WeaponId.RAIL)
        const pause = !this.hold?.settled ? 0.3 : sniping ? 0.6 : 1
        this.nextPerch = this.after(this.params.perchInterval * pause)
        this.hold = null
        this.goal = -1
        this.nextThink = this.tick
    }

    dropThrow() {
        this.planned = null
        this.pendingWeapon = -1
        this.weaponTimer = 0
        this.weaponSince = -Infinity
    }

    holdStill(hold: Hold, target: Sighting | null) {
        const { player, holdKeys } = this
        let { facingLeft } = hold.perch
        if (this.planned) facingLeft = this.planned.facingLeft
        else if (this.fighting && target) facingLeft = target.x < player.x
        player.input.lookLeft = facingLeft
        player.input.lookRight = !facingLeft
        setKeys(holdKeys, KeyBit.DOWN)
        return holdKeys
    }

    aimThrow(planned: PlannedThrow) {
        const { player } = this
        const { input } = player
        const pitch = aimPitch(player)
        input.fire = false
        input.pitchDelta = this.motor.step(pitch, planned.pitch, 0)
        const error = Math.abs(pitch + input.pitchDelta - planned.pitch)
        const ready =
            player.currentWeapon === WeaponId.GRENADE &&
            player.crouch &&
            player.fireCooldown === 0 &&
            nextFacing(player, input) === planned.facingLeft
        if (!ready || error > Math.max(THROW_AIM_ERROR, this.params.aimSettle)) return
        input.fire = true
        this.planned = null
        if (this.hold) this.hold.until = Math.max(this.hold.until, this.tick + THROW_WATCH_TICKS)
        this.switchTo(planned.weaponBefore)
    }

    after(ticks: number) {
        return this.tick + Math.round(ticks * (0.6 + this.random() * 0.8))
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
            if (hypot(dx, dy) > 420 || !this.canSee(proj)) continue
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
            if (enemy.id === this.targetId && this.tick < this.focusUntil) return enemy
            const dist = hypot(enemy.x - player.x, enemy.y - player.y)
            let score = -dist / 100
            if (enemy.id === this.targetId) score += 2.5
            if (this.canSee(enemy)) score += 2
            if (score > bestScore) {
                bestScore = score
                best = enemy
            }
        }
        if (best!.id !== this.targetId) this.focusOn(best!.id)
        return best
    }

    focusOn(id: number) {
        this.targetId = id
        this.focusUntil = this.tick + this.params.focusTicks
    }

    updateFight(target: Sighting | null) {
        if (target) {
            const distance = hypot(target.x - this.player.x, target.y - this.player.y)
            const reach = WEAPON_PROFILE[this.player.currentWeapon].far * FIGHT_RANGE
            const visible = distance <= reach && this.canSee(target)
            if (this.notices(target, visible)) {
                this.fightUntil = this.tick + FIGHT_LINGER
                this.lastSeen.x = target.x
                this.lastSeen.y = target.y
                this.lastSeen.tick = this.tick
            }
        } else {
            this.fightUntil = 0
        }
        this.fighting = this.tick < this.fightUntil
    }

    notices(target: Sighting, visible: boolean) {
        this.unseenTicks = visible ? 0 : this.unseenTicks + 1
        if (target.id !== this.noticedId || this.unseenTicks > FORGET_TICKS) {
            const { noticeTicks, reactionTicks, reactionJitter } = this.params
            this.noticedId = target.id
            const alert = this.hold?.settled ? ALERT_NOTICE : 1
            const delay = noticeTicks * alert * (0.8 + this.random() * 0.6)
            this.noticeTimer = Math.max(FASTEST_NOTICE, Math.round(delay))
            this.reaction = reactionTicks + Math.floor(this.random() * (reactionJitter + 1))
            this.fightUntil = 0
        }
        if (!visible) return false
        if (this.noticeTimer > 0) this.noticeTimer--
        return this.noticeTimer === 0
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
            if (!seen)
                this.itemSeen.set(item, {
                    active: item.active,
                    at: item.active ? this.tick : -Infinity,
                })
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
        const due = seen.at + item.respawnTicks - this.tick
        return due <= travel + 20 && due > -60 ? benefit * 0.8 : 0
    }

    hasUsefulItem() {
        for (const item of itemsByNode(getNavGraph()).values()) {
            if (item.active && itemBenefit(this.player, item) > 0.3) return true
        }
        return false
    }

    canRecover() {
        for (const item of itemsByNode(getNavGraph()).values()) {
            const { kind } = item.effect
            if (kind !== 'health' && kind !== 'armor') continue
            if (this.itemValue(item, HEAL_SOON_TICKS) > 0) return true
        }
        return false
    }

    get restless() {
        return !this.passive && this.tick >= this.restlessAt
    }

    calmDown() {
        this.restlessAt = this.after(this.params.patience)
        this.huntUntil = this.restlessAt + Math.round(HUNT_TICKS * (0.6 + this.random() * 0.8))
    }

    goalNoise(nodeId: number) {
        const bucket = Math.floor(this.tick / 240)
        const h = Math.imul(nodeId * 374761393 + bucket * 668265263 + this.noiseSeed, 1274126177)
        return ((h >>> 0) % 1000) / 1000 - 0.5
    }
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
