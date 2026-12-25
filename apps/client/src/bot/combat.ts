import { hypot } from '../core/math'
import { WeaponId } from '../core/weaponId'
import { Physics, PhysicsConstants } from '../game/physics'
import { hasAmmo } from '../game/weaponChoice'
import type { Point, ProjectileKind } from '../themes/types'
import type { Player } from '../game/player'
import type { Sighting } from './perception'
import type { Projectile } from '../game/projectiles'

export interface AimPoint extends Point {
    lob: boolean
}

interface WeaponProfile {
    ideal: number
    near: number
    far: number
    accuracy: number
}

export const EYE_OFFSET = -10
const HIT_HALF = 14
const SELF_SPLASH_SAFE = 72
const GRENADE_PITCHES = Array.from({ length: 33 }, (_, i) => -1.45 + i * 0.075)
const GRENADE_MAX_TICKS = 90
const GRENADE_MAX_MISS = 30
const PROJECTILE_KIND_OF: Record<number, number> = {
    [WeaponId.GRENADE]: 1,
    [WeaponId.ROCKET]: 0,
    [WeaponId.PLASMA]: 2,
    [WeaponId.BFG]: 3,
}

export const CONTINUOUS_WEAPONS = new Set<number>([
    WeaponId.MACHINE,
    WeaponId.PLASMA,
    WeaponId.SHAFT,
])

export const WEAPON_PROFILE: Record<number, WeaponProfile> = {
    [WeaponId.GAUNTLET]: { ideal: 10, near: 0, far: 34, accuracy: 0.9 },
    [WeaponId.MACHINE]: { ideal: 160, near: 0, far: 600, accuracy: 0.55 },
    [WeaponId.SHOTGUN]: { ideal: 50, near: 0, far: 220, accuracy: 0.75 },
    [WeaponId.GRENADE]: { ideal: 130, near: 70, far: 260, accuracy: 0.3 },
    [WeaponId.ROCKET]: { ideal: 150, near: 70, far: 420, accuracy: 0.55 },
    [WeaponId.RAIL]: { ideal: 320, near: 60, far: 900, accuracy: 0.45 },
    [WeaponId.PLASMA]: { ideal: 120, near: 30, far: 360, accuracy: 0.45 },
    [WeaponId.SHAFT]: { ideal: 50, near: 0, far: PhysicsConstants.SHAFT_RANGE + 6, accuracy: 0.85 },
    [WeaponId.BFG]: { ideal: 160, near: 80, far: 420, accuracy: 0.6 },
}

export function weaponValue(
    player: Player,
    weaponId: number,
    distance: number,
    target: Sighting | null,
) {
    if (!hasAmmo(player, weaponId)) return 0
    const profile = WEAPON_PROFILE[weaponId]
    if (distance > profile.far) return 0
    const damage = PhysicsConstants.getDamage(weaponId) * (weaponId === WeaponId.SHOTGUN ? 11 : 1)
    const rate = Math.max(1, PhysicsConstants.getFireRate(weaponId))
    const falloff = Math.exp(-(((distance - profile.ideal) / Math.max(60, profile.far * 0.6)) ** 2))
    let accuracy = profile.accuracy * falloff
    const speed = PhysicsConstants.getProjectileSpeed(weaponId)
    if (speed > 0) {
        const flight = distance / speed
        const evasion = target && !target.grounded ? 0.6 : 1
        accuracy *= evasion * Math.exp(-flight / 90)
        if (distance < profile.near) accuracy *= distance / profile.near
    }
    const ammo = player.ammo[weaponId]
    const scarcity = ammo === -1 ? 1 : Math.min(1, ammo / 4)
    return (damage / rate) * accuracy * (0.6 + 0.4 * scarcity)
}

export function mostValuableWeapon(player: Player, distance: number, target: Sighting | null) {
    let best = player.currentWeapon
    let bestValue = weaponValue(player, best, distance, target)
    for (let w = 0; w < PhysicsConstants.WEAPON_COUNT; w++) {
        const value = weaponValue(player, w, distance, target)
        if (value > bestValue) {
            best = w
            bestValue = value
        }
    }
    return best
}

const flight = { x: 0.5, y: 0.5 }
const ahead = { x: 0.5, y: 0.5 }
const aimed: AimPoint = { x: 0.5, y: 0.5, lob: false }

// The result is one shared object, valid until the next call.
export function aimPoint(weaponId: number, origin: Point, target: Sighting, lead = 1): AimPoint {
    const speed = PhysicsConstants.getProjectileSpeed(weaponId)
    if (weaponId === WeaponId.GRENADE) return aimAt(target.x, target.y + 16, true)
    if (!speed)
        return aimAt(target.x + target.vx * 0.5 * lead, target.y - (target.crouch ? -6 : 4), false)

    let x = target.x
    let y = target.y
    for (let i = 0; i < 3; i++) {
        const t = hypot(x - origin.x, y - origin.y) / speed
        x = target.x + target.vx * t * lead
        y = target.grounded ? target.y : target.y + (target.vy * t + 0.028 * t * t) * lead
    }
    const splash = PhysicsConstants.getSplashRadius(weaponId)
    if (splash > 0 && target.grounded) y += 18
    return aimAt(x, y, false)
}

export function grenadePitch(origin: Point, facingLeft: boolean, target: Sighting) {
    let best: number | null = null
    let bestMiss = GRENADE_MAX_MISS
    for (const pitch of GRENADE_PITCHES) {
        const angle = facingLeft ? Math.PI - pitch : pitch
        const miss = simulateGrenadeMiss(origin, angle, target)
        if (miss < bestMiss) {
            bestMiss = miss
            best = pitch
        }
    }
    return best
}

export function lineClear(from: Point, lift: number, to: Point, slack: number) {
    const { x } = from
    const y = from.y + lift
    const dx = to.x - x
    const dy = to.y - y
    const dist = hypot(dx, dy)
    if (dist < 1) return true
    return Physics.wallDistance(x, y, Math.atan2(dy, dx), dist) >= dist - slack
}

export function shotWindow(
    player: Player,
    weaponId: number,
    angle: number,
    pitchError: number,
    distance: number,
    aim: AimPoint,
    looseness = 1,
) {
    if (!hasAmmo(player, weaponId)) return false
    const profile = WEAPON_PROFILE[weaponId]
    if (distance > profile.far) return false
    const splash = PhysicsConstants.getSplashRadius(weaponId)
    const tolerance =
        (HIT_HALF + splash * 0.5 + (weaponId === WeaponId.SHOTGUN ? 18 : 0)) * looseness
    if (Math.abs(Math.sin(pitchError)) * distance > tolerance) return false
    if (splash > 0 && !aim.lob) {
        const origin = Physics.fireOrigin(player, weaponId)
        const trace = Physics.rayTrace(origin.x, origin.y, angle, distance)
        if (trace.hitWall && trace.distance < SELF_SPLASH_SAFE) return false
        if (trace.hitWall && hypot(trace.x - aim.x, trace.y - aim.y) > splash) return false
    }
    return true
}

export function predictProjectile(projectile: Projectile, ticks: number, out: Float32Array) {
    const kind = PROJECTILE_KIND_OF[weaponOfType(projectile.type)] ?? 0
    return Physics.forecast(kind, projectile, ticks, out)
}

function aimAt(x: number, y: number, lob: boolean) {
    aimed.x = x
    aimed.y = y
    aimed.lob = lob
    return aimed
}

function weaponOfType(type: ProjectileKind) {
    if (type === 'grenade') return WeaponId.GRENADE
    if (type === 'plasma') return WeaponId.PLASMA
    if (type === 'bfg') return WeaponId.BFG
    return WeaponId.ROCKET
}

function simulateGrenadeMiss(origin: Point, angle: number, target: Sighting) {
    const speed = PhysicsConstants.getProjectileSpeed(WeaponId.GRENADE)
    flight.x = origin.x
    flight.y = origin.y
    let vx = Math.cos(angle) * speed
    let vy = Math.sin(angle) * speed - PhysicsConstants.GRENADE_LOFT
    let best = Infinity
    for (let t = 1; t <= GRENADE_MAX_TICKS; t++) {
        vy = Math.min(
            vy + PhysicsConstants.GRENADE_GRAVITY,
            PhysicsConstants.GRENADE_MAX_FALL_SPEED,
        )
        vx *= 0.997
        ahead.x = flight.x + vx
        ahead.y = flight.y + vy
        if (!lineClear(flight, 0, ahead, 0)) return best + 40
        flight.x = ahead.x
        flight.y = ahead.y
        const miss = hypot(ahead.x - (target.x + target.vx * t), ahead.y - target.y)
        if (miss < best) best = miss
        if (ahead.y > target.y + 60) break
    }
    return best
}
