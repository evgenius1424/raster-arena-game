import { initWasm } from '../wasm/client'
import type { Point } from '../themes/types'
import type { Player } from './player'
import type { WasmMap, WasmPlayerState, WasmProjectile } from '@game/game-wasm'

const MAX_TICKS_PER_FRAME = 5
const PLAYER_EXPORT_LEN = 10
export const ROLLOUT_STRIDE = 5

export interface Rollout {
    state: WasmPlayerState
    keys: Uint8Array
    out: Float32Array
    ticks: number
}

export interface Hittable extends Point {
    crouch?: boolean
}

export interface RolloutStart extends Hittable {
    velocityX?: number
    velocityY?: number
    doublejumpCountdown?: number
    speedJump?: number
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

// Rust physics_core/src/constants.rs is the source of truth
export const PhysicsConstants = readConstants()

const runtime = {
    time: 0,
    alpha: 1,
    kernel: new module.WasmPhysicsKernel(),
    map: null as WasmMap | null,
    scratchInput: new module.WasmPlayerInput(),
    scratchOutput: new Float32Array(PLAYER_EXPORT_LEN),
    scratchStatus: new Int32Array(8 + 2 * module.get_weapon_count()),
    rayTracer: new module.WasmRayTracer(),
    weaponKernel: new module.WasmWeaponKernel(),
    blankState: null as WasmPlayerState | null,
    playerStates: new Map<number, { state: WasmPlayerState; mirror: Mirror }>(),
    tickMs: module.get_tick_millis(),
}

export const Physics = {
    setMap(text: string) {
        runtime.map?.free()
        runtime.map = new module.WasmMap(text)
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

    setTickRateHz(tickRateHz: number) {
        const hz = Number(tickRateHz)
        if (!Number.isFinite(hz) || hz <= 0) return
        runtime.tickMs = 1000 / hz
    },

    getTickMs() {
        return runtime.tickMs
    },

    stepPlayers(players: Player[], ticks = 1) {
        if (!runtime.map) return
        let remaining = Math.max(0, ticks | 0)
        while (remaining-- > 0) {
            for (const player of players) {
                stepPlayer(player)
            }
        }
    },

    getAlpha() {
        return runtime.alpha
    },

    createRollout(maxTicks = 160): Rollout {
        return {
            state: new module.WasmPlayerState(0n),
            keys: new Uint8Array(maxTicks),
            out: new Float32Array(maxTicks * ROLLOUT_STRIDE),
            ticks: 0,
        }
    },

    rolloutFromPlayer(rollout: Rollout, player: Player, ticks: number) {
        rollout.state.copy_from(syncedEntry(player).state)
        return runRollout(rollout, ticks)
    },

    rolloutFromState(rollout: Rollout, start: RolloutStart, ticks: number) {
        runtime.blankState ??= new module.WasmPlayerState(0n)
        rollout.state.copy_from(runtime.blankState)
        rollout.state.import_host_state(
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
        return runRollout(rollout, ticks)
    },

    hasMap() {
        return !!runtime.map
    },

    createWasmProjectile(
        id: bigint,
        kind: number,
        x: number,
        y: number,
        velocityX: number,
        velocityY: number,
        ownerId: bigint,
    ) {
        return new module.WasmProjectile(id, kind, x, y, velocityX, velocityY, ownerId)
    },

    stepWasmProjectile(projectile: WasmProjectile | null) {
        if (!runtime.map || !projectile) return false
        return projectile.step(runtime.map)
    },

    rayTrace(startX: number, startY: number, angle: number, maxDistance: number) {
        if (!runtime.map) {
            return {
                hit: false,
                hitWall: false,
                x: startX + Math.cos(angle) * maxDistance,
                y: startY + Math.sin(angle) * maxDistance,
                distance: maxDistance,
            }
        }

        runtime.rayTracer.trace(runtime.map, startX, startY, angle, maxDistance)
        const hitWall = runtime.rayTracer.hit_wall()
        return {
            hit: hitWall,
            hitWall,
            x: runtime.rayTracer.x(),
            y: runtime.rayTracer.y(),
            distance: runtime.rayTracer.distance(),
        }
    },

    hitscanReach(from: Point, to: Point, target: Hittable) {
        return module.hitscan_reach(from.x, from.y, to.x, to.y, target.x, target.y, !!target.crouch)
    },

    fireOrigin(player: Player, weaponId = player.currentWeapon) {
        if (!runtime.map) return { x: player.x, y: player.y }
        const kernel = runtime.weaponKernel
        kernel.fire_origin(
            runtime.map,
            player.x,
            player.y,
            !!player.crouch,
            player.aimAngle,
            weaponId,
        )
        return { x: kernel.origin_x(), y: kernel.origin_y() }
    },

    adoptState(player: Player, copyInto: (state: WasmPlayerState) => boolean) {
        const entry = entryOf(player)
        if (!copyInto(entry.state)) return
        entry.state.export_to_host(runtime.scratchOutput)
        entry.state.export_status(runtime.scratchStatus)
        applyStatus(player, runtime.scratchStatus)
        applyOutput(player, entry.mirror, runtime.scratchOutput)
    },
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
        SHOTGUN_PELLETS: module.get_shotgun_pellets(),
        GAUNTLET_RANGE: module.get_gauntlet_range(),
        GRENADE_LOFT: module.get_grenade_loft(),

        // Weapon stats (indexed by WeaponId)
        getDamage: module.get_damage,
        getFireRate: module.get_fire_rate,
        getProjectileSpeed: module.get_projectile_speed,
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

function runRollout(rollout: Rollout, ticks: number) {
    const n = Math.min(ticks, rollout.keys.length)
    rollout.ticks = runtime.kernel.rollout(
        rollout.state,
        rollout.keys.subarray(0, n),
        runtime.map!,
        rollout.out,
    )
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

function stepPlayer(player: Player) {
    const entry = syncedEntry(player)
    runtime.scratchInput.set(player.keyUp, player.keyDown, player.keyLeft, player.keyRight)
    runtime.kernel.step_player(entry.state, runtime.scratchInput, runtime.map!)

    entry.state.export_to_host(runtime.scratchOutput)
    applyOutput(player, entry.mirror, runtime.scratchOutput)
}

function createEntry(player: Player) {
    const state = new module.WasmPlayerState(BigInt(Math.trunc(player.id)))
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

function applyOutput(player: Player, mirror: Mirror, out: Float32Array) {
    player.x = out[0]
    player.y = out[1]
    player.prevX = out[2]
    player.prevY = out[3]
    player.velocityX = out[4]
    player.velocityY = out[5]
    player.crouch = out[6] !== 0
    player.doublejumpCountdown = out[7] | 0
    player.speedJump = out[8] | 0
    player.cacheOnGround = out[9] !== 0

    mirror.x = player.x
    mirror.y = player.y
    mirror.prevX = player.prevX
    mirror.prevY = player.prevY
    mirror.velocityX = player.velocityX
    mirror.velocityY = player.velocityY
    mirror.crouch = player.crouch
    mirror.doublejumpCountdown = player.doublejumpCountdown
    mirror.speedJump = player.speedJump
    mirror.dead = player.dead
}

function applyStatus(player: Player, status: Int32Array) {
    const weaponCount = PhysicsConstants.WEAPON_COUNT
    player.health = status[0]
    player.armor = status[1]
    player.respawnTimer = status[2]
    player.spawnProtection = status[3]
    player.currentWeapon = status[4]
    player.fireCooldown = status[5]
    player.boostTimer = status[6]
    player.boosted = status[6] > 0
    player.dead = status[7] !== 0
    for (let id = 0; id < weaponCount; id++) {
        player.ammo[id] = status[8 + id]
        player.weapons[id] = status[8 + weaponCount + id] !== 0
    }
}
