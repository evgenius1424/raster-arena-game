import { initWasm, wasmMemory } from '../wasm/client'
import { KeyBit } from './keyBits'
import type { Point } from '../themes/types'
import type { Player } from './player'
import type { WasmMap, WasmPlayerState, WasmRollout } from '@game/game-wasm'

const MAX_TICKS_PER_FRAME = 5
const MAX_FORECAST_TICKS = 256
const AMMO_AT = 21
export const ROLLOUT_STRIDE = 5
export const FORECAST_STRIDE = 5

export interface RayHit extends Point {
    hitWall: boolean
    distance: number
}

export interface RolloutStart extends Point {
    crouch?: boolean
    velocityX?: number
    velocityY?: number
    doublejumpCountdown?: number
    speedJump?: number
}

// Keys and path of a simulated run, kept in WebAssembly memory.
export class Rollout {
    readonly engine: WasmRollout
    ticks = 0
    private keyView: Uint8Array
    private outView: Float32Array

    constructor(private readonly maxTicks: number) {
        this.engine = new module.WasmRollout(maxTicks)
        this.keyView = this.viewKeys()
        this.outView = this.viewOut()
    }

    get keys() {
        if (this.keyView.buffer !== wasmMemory().u8.buffer) this.keyView = this.viewKeys()
        return this.keyView
    }

    get out() {
        if (this.outView.buffer !== wasmMemory().u8.buffer) this.outView = this.viewOut()
        return this.outView
    }

    private viewKeys() {
        return new Uint8Array(wasmMemory().u8.buffer, this.engine.keys_ptr(), this.maxTicks)
    }

    private viewOut() {
        const length = this.maxTicks * ROLLOUT_STRIDE
        return new Float32Array(wasmMemory().u8.buffer, this.engine.out_ptr(), length)
    }
}

interface FlyingShot extends Point {
    velocityX: number
    velocityY: number
    age: number
}

type Mirror = Pick<
    Player,
    | 'x'
    | 'y'
    | 'prevX'
    | 'prevY'
    | 'velocityX'
    | 'velocityY'
    | 'crouch'
    | 'doublejumpCountdown'
    | 'speedJump'
    | 'dead'
>

const module = await initWasm()

export const physicsName = readPhysicsName()

// Rust physics_core/src/constants.rs is the source of truth
export const PhysicsConstants = readConstants()

const runtime = {
    time: 0,
    alpha: 1,
    map: null as WasmMap | null,
    rayTracer: new module.WasmRayTracer(),
    weaponKernel: new module.WasmWeaponKernel(),
    startState: null as WasmPlayerState | null,
    forecast: new module.WasmForecast(MAX_FORECAST_TICKS),
    rayHit: { hitWall: false, x: 0.5, y: 0.5, distance: 0.5 } as RayHit,
    origin: { x: 0.5, y: 0.5 } as Point,
    playerStates: new Map<number, { state: WasmPlayerState; mirror: Mirror }>(),
    tickMs: module.get_tick_millis(),
}

export const Physics = {
    setMap(text: string) {
        runtime.map?.free()
        runtime.map = new module.WasmMap(text, physicsName)
        runtime.playerStates.clear()
    },

    consumeTicks(timestamp: number) {
        if (!runtime.map) return 0
        if (runtime.time === 0) runtime.time = timestamp - runtime.tickMs

        const delta = timestamp - runtime.time
        let ticks = Math.trunc(delta / runtime.tickMs)
        if (ticks === 0) {
            runtime.alpha = delta / runtime.tickMs
            return 0
        }

        if (ticks > MAX_TICKS_PER_FRAME) {
            ticks = MAX_TICKS_PER_FRAME
            runtime.time = timestamp - ticks * runtime.tickMs
        }

        runtime.time += ticks * runtime.tickMs
        runtime.alpha = (timestamp - runtime.time) / runtime.tickMs
        return ticks
    },

    hold(timestamp: number) {
        runtime.time = timestamp - runtime.alpha * runtime.tickMs
    },

    setTickRateHz(tickRateHz: number) {
        const hz = Number(tickRateHz)
        if (!Number.isFinite(hz) || hz <= 0) return
        runtime.tickMs = 1000 / hz
    },

    getTickMs() {
        return runtime.tickMs
    },

    getAlpha() {
        return runtime.alpha
    },

    setAlpha(alpha: number) {
        runtime.alpha = alpha
    },

    createRollout: (maxTicks = 160) => new Rollout(maxTicks),

    rolloutFromPlayer(rollout: Rollout, player: Player, ticks: number) {
        return runRollout(rollout, syncedEntry(player).state, ticks)
    },

    rolloutFromState(rollout: Rollout, start: RolloutStart, ticks: number) {
        runtime.startState?.free()
        const state = (runtime.startState = new module.WasmPlayerState(0))
        state.import_host_state(
            start.x,
            start.y,
            start.x,
            start.y,
            start.velocityX ?? 0,
            start.velocityY ?? 0,
            !!start.crouch,
            start.doublejumpCountdown ?? 0,
            start.speedJump ?? 0,
            false,
            runtime.map!,
        )
        return runRollout(rollout, state, ticks)
    },

    // Fills out with rows of x, y, whether the shot ended there, and its velocity.
    forecast(kind: number, shot: FlyingShot, ticks: number, out: Float32Array) {
        const { x, y, velocityX, velocityY, age } = shot
        const count = runtime.forecast.run(
            kind,
            x,
            y,
            velocityX,
            velocityY,
            age,
            Math.min(ticks, MAX_FORECAST_TICKS, Math.floor(out.length / FORECAST_STRIDE)),
            runtime.map!,
        )
        const { f32 } = wasmMemory()
        const base = runtime.forecast.ptr() >> 2
        for (let i = 0; i < count * FORECAST_STRIDE; i++) out[i] = f32[base + i]
        return count
    },

    wallDistance(x: number, y: number, angle: number, maxDistance: number) {
        return runtime.map ? module.wall_distance(runtime.map, x, y, angle, maxDistance) : Infinity
    },

    // The result is one shared object, valid until the next call.
    rayTrace(startX: number, startY: number, angle: number, maxDistance: number): RayHit {
        const { rayHit, rayTracer, map } = runtime
        if (!map) {
            rayHit.hitWall = false
            rayHit.x = startX + Math.cos(angle) * maxDistance
            rayHit.y = startY + Math.sin(angle) * maxDistance
            rayHit.distance = maxDistance
            return rayHit
        }
        rayTracer.trace(map, startX, startY, angle, maxDistance)
        rayHit.hitWall = rayTracer.hit_wall()
        rayHit.x = rayTracer.x()
        rayHit.y = rayTracer.y()
        rayHit.distance = rayTracer.distance()
        return rayHit
    },

    hitscanReach(from: Point, to: Point, x: number, y: number, crouch: boolean) {
        return module.hitscan_reach(from.x, from.y, to.x, to.y, x, y, crouch)
    },

    // The result is one shared object, valid until the next call.
    fireOrigin(player: Player, weaponId = player.currentWeapon) {
        const { origin, weaponKernel: kernel } = runtime
        if (!runtime.map) {
            origin.x = player.x
            origin.y = player.y
            return origin
        }
        kernel.fire_origin(
            runtime.map,
            player.x,
            player.y,
            !!player.crouch,
            player.aimAngle,
            weaponId,
        )
        origin.x = kernel.origin_x()
        origin.y = kernel.origin_y()
        return origin
    },

    stateOf: (player: Player) => entryOf(player).state,

    adoptState(player: Player) {
        const entry = entryOf(player)
        readPlayerRow(player, entry.mirror, wasmMemory().f64, entry.state.write_row() >> 3)
    },

    readControls(player: Player) {
        readControlRow(player, wasmMemory().f64, entryOf(player).state.write_row() >> 3)
    },
}

function readPhysicsName() {
    if (typeof location === 'undefined') return ''
    return new URLSearchParams(location.search).get('physics') ?? ''
}

function readConstants() {
    const weaponCount = module.get_weapon_count()
    return {
        WEAPON_COUNT: weaponCount,
        // Projectile physics
        GRENADE_GRAVITY: module.get_grenade_gravity(),
        GRENADE_MAX_FALL_SPEED: module.get_grenade_max_fall_speed(),
        PLASMA_SPLASH_RADIUS: module.get_plasma_splash_radius(),

        // Weapon ranges
        SHAFT_RANGE: module.get_shaft_range(),
        GAUNTLET_RANGE: module.get_gauntlet_range(),
        GRENADE_LOFT: module.get_grenade_loft(),

        // Weapon stats (indexed by WeaponId)
        getDamage: module.get_damage,
        getFireRate: module.get_fire_rate,
        getProjectileSpeed: (weaponId: number) =>
            module.get_projectile_speed(weaponId, physicsName),
        getBarrelLength: module.get_barrel_length,
        WEAPON_PIVOT: {
            stand: { x: module.get_weapon_pivot_x(false), y: module.get_weapon_pivot_y(false) },
            crouch: { x: module.get_weapon_pivot_x(true), y: module.get_weapon_pivot_y(true) },
        },
        getSplashRadius: module.get_splash_radius,
        DEFAULT_AMMO: Array.from({ length: weaponCount }, (_, i) => module.get_default_ammo(i)),

        // Game constants
        MAX_HEALTH: module.get_max_health(),
        MAX_ARMOR: module.get_max_armor(),
        MEGA_HEALTH: module.get_mega_health(),
        BOOST_DURATION: module.get_boost_duration(),
        PLAYER_HALF_H: module.get_player_half_h(),
        PICKUP_RADIUS: module.get_pickup_radius(),

        // Tile sizes (for validation)
        TILE_W: module.get_tile_w(),
        TILE_H: module.get_tile_h(),
    }
}

function runRollout(rollout: Rollout, start: WasmPlayerState, ticks: number) {
    rollout.ticks = Math.min(ticks, rollout.keys.length)
    rollout.engine.run(start, rollout.ticks, runtime.map!)
    return rollout.ticks
}

function syncedEntry(player: Player) {
    const entry = entryOf(player)
    if (hasHostDiverged(player, entry.mirror)) {
        entry.state.import_host_state(
            player.x,
            player.y,
            player.prevX,
            player.prevY,
            player.velocityX,
            player.velocityY,
            player.crouch,
            player.doublejumpCountdown,
            player.speedJump,
            player.dead,
            runtime.map!,
        )
        entry.mirror.dead = player.dead
    }
    return entry
}

function entryOf(player: Player) {
    let entry = runtime.playerStates.get(player.id)
    if (!entry) {
        entry = createEntry(player)
        runtime.playerStates.set(player.id, entry)
    }
    return entry
}

function createEntry(player: Player) {
    const state = new module.WasmPlayerState(Math.trunc(player.id))
    state.import_host_state(
        player.x,
        player.y,
        player.prevX,
        player.prevY,
        player.velocityX,
        player.velocityY,
        player.crouch,
        player.doublejumpCountdown,
        player.speedJump,
        player.dead,
        runtime.map!,
    )
    return {
        state,
        mirror: {
            x: player.x,
            y: player.y,
            prevX: player.prevX,
            prevY: player.prevY,
            velocityX: player.velocityX,
            velocityY: player.velocityY,
            crouch: player.crouch,
            doublejumpCountdown: player.doublejumpCountdown,
            speedJump: player.speedJump,
            dead: player.dead,
        },
    }
}

function hasHostDiverged(player: Player, mirror: Mirror) {
    return (
        player.x !== mirror.x ||
        player.y !== mirror.y ||
        player.prevX !== mirror.prevX ||
        player.prevY !== mirror.prevY ||
        player.velocityX !== mirror.velocityX ||
        player.velocityY !== mirror.velocityY ||
        player.crouch !== mirror.crouch ||
        player.doublejumpCountdown !== mirror.doublejumpCountdown ||
        player.speedJump !== mirror.speedJump ||
        player.dead !== mirror.dead
    )
}

function readPlayerRow(player: Player, mirror: Mirror, row: Float64Array, at: number) {
    mirror.x = player.x = row[at]
    mirror.y = player.y = row[at + 1]
    mirror.prevX = player.prevX = row[at + 2]
    mirror.prevY = player.prevY = row[at + 3]
    mirror.velocityX = player.velocityX = row[at + 4]
    mirror.velocityY = player.velocityY = row[at + 5]
    mirror.crouch = player.crouch = row[at + 6] !== 0
    mirror.doublejumpCountdown = player.doublejumpCountdown = row[at + 7] | 0
    mirror.speedJump = player.speedJump = row[at + 8] | 0
    player.cacheOnGround = row[at + 9] !== 0
    player.health = row[at + 10] | 0
    player.armor = row[at + 11] | 0
    player.respawnTimer = row[at + 12] | 0
    player.spawnProtection = row[at + 13] | 0
    player.currentWeapon = row[at + 14] | 0
    player.fireCooldown = row[at + 15] | 0
    player.boostTimer = row[at + 16] | 0
    player.boosted = player.boostTimer > 0
    mirror.dead = player.dead = row[at + 17] !== 0
    const { WEAPON_COUNT } = PhysicsConstants
    for (let id = 0; id < WEAPON_COUNT; id++) {
        player.ammo[id] = row[at + AMMO_AT + id] | 0
        player.weapons[id] = row[at + AMMO_AT + WEAPON_COUNT + id] !== 0
    }
}

function readControlRow(player: Player, row: Float64Array, at: number) {
    const aimAngle = row[at + 18]
    const facingLeft = row[at + 19] !== 0
    const keys = row[at + 20]
    player.keyUp = (keys & KeyBit.UP) !== 0
    player.keyDown = (keys & KeyBit.DOWN) !== 0
    player.keyLeft = (keys & KeyBit.LEFT) !== 0
    player.keyRight = (keys & KeyBit.RIGHT) !== 0
    player.prevAimAngle = player.facingLeft !== facingLeft ? aimAngle : player.aimAngle
    player.facingLeft = facingLeft
    player.aimAngle = aimAngle
}
