import { hypot } from '../core/math'
import { WeaponId } from '../core/weaponId'
import { FORECAST_STRIDE, Physics, PhysicsConstants } from '../game/physics'
import type { Player } from '../game/player'
import type { Point } from '../themes/types'

export interface Throw {
    pitch: number
    facingLeft: boolean
}

const GRENADE_KIND = 1
const MAX_FLIGHT_TICKS = 120
const CONTACT_GRACE_TICKS = 12
const CONTACT_HALF_W = 14
const CONTACT_HALF_H = 20
const BLAST_REACH = 34
const SAFE_DISTANCE = 110
const OWN_PATH_CLEARANCE = 48
const LONG_THROW = 260
const LOWEST_PITCH = 0.6
const PITCHES = 30
const PITCH_STEP = 0.068

const path = new Float32Array(MAX_FLIGHT_TICKS * FORECAST_STRIDE)
const shot = { x: 0.5, y: 0.5, velocityX: 0.5, velocityY: 0.5, age: 0 }

export function planThrow(player: Player, spot: Point): Throw | null {
    let best: Throw | null = null
    let bestScore = 0
    const distance = hypot(spot.x - player.x, spot.y - player.y)
    for (let i = 0; i < PITCHES * 2; i++) {
        const facingLeft = i % 2 === 0
        const pitch = LOWEST_PITCH - Math.floor(i / 2) * PITCH_STEP
        const score = scoreThrow(player, facingLeft ? Math.PI - pitch : pitch, spot, distance)
        if (score <= bestScore) continue
        bestScore = score
        best = { pitch, facingLeft }
    }
    return best
}

function scoreThrow(player: Player, angle: number, spot: Point, distance: number) {
    const speed = PhysicsConstants.getProjectileSpeed(WeaponId.GRENADE)
    const origin = Physics.fireOrigin(player, WeaponId.GRENADE, angle, true)
    shot.x = origin.x
    shot.y = origin.y
    shot.velocityX = Math.cos(angle) * speed
    shot.velocityY = Math.sin(angle) * speed - PhysicsConstants.GRENADE_LOFT
    const ticks = Physics.forecast(GRENADE_KIND, shot, MAX_FLIGHT_TICKS, path)
    let forward = shot.velocityX
    let walls = 0
    for (let t = 0; t < ticks; t++) {
        const base = t * FORECAST_STRIDE
        const x = path[base]
        const y = path[base + 1]
        const velocityX = path[base + 3]
        if (velocityX * forward < 0) {
            walls++
            forward = velocityX
        }
        const fromThrower = hypot(x - player.x, y - player.y)
        if (t > CONTACT_GRACE_TICKS && fromThrower < OWN_PATH_CLEARANCE) return 0
        const touches =
            t > CONTACT_GRACE_TICKS &&
            Math.abs(x - spot.x) < CONTACT_HALF_W &&
            Math.abs(y - spot.y) < CONTACT_HALF_H
        const ended = path[base + 2] === 1
        if (!touches && !ended) continue
        const miss = touches ? 0 : hypot(x - spot.x, y - spot.y)
        if (miss > BLAST_REACH || fromThrower < SAFE_DISTANCE) return 0
        if (!walls && distance < LONG_THROW) return 0
        return 1 + Math.min(walls, 2) + distance / LONG_THROW - miss / BLAST_REACH
    }
    return 0
}
