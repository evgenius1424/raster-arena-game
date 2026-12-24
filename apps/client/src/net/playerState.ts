import type { Player } from '../game/player'
import type { PlayerSnapshot } from './protocol'

const TELEPORT_DISTANCE = 120

export type MovementState = ReturnType<typeof captureMovementState>

export function applyPlayerState(player: Player, state: PlayerSnapshot, isRemote: boolean) {
    player.prevX = player.x
    player.prevY = player.y
    player.x = state.x ?? player.x
    player.y = state.y ?? player.y
    player.velocityX = state.vx ?? player.velocityX
    player.velocityY = state.vy ?? player.velocityY
    player.aimAngle = state.aim_angle ?? player.aimAngle
    if (isRemote) {
        player.prevAimAngle = player.aimAngle
    }
    player.facingLeft = state.facing_left ?? player.facingLeft
    player.crouch = state.crouch ?? player.crouch
    player.keyLeft = state.key_left ?? player.keyLeft
    player.keyRight = state.key_right ?? player.keyRight
    player.keyUp = state.key_up ?? player.keyUp
    player.keyDown = state.key_down ?? player.keyDown
    player.dead = state.dead ?? player.dead
    player.health = state.health ?? player.health
    player.armor = state.armor ?? player.armor
    player.currentWeapon = state.current_weapon ?? player.currentWeapon
    player.fireCooldown = state.fire_cooldown ?? player.fireCooldown
    if (Array.isArray(state.weapons)) {
        player.weapons = state.weapons
    }
    if (Array.isArray(state.ammo)) {
        player.ammo = state.ammo
    }
}

export function applyInterpolatedState(
    player: Player,
    a: PlayerSnapshot,
    b: PlayerSnapshot,
    t: number,
) {
    player.prevX = player.x
    player.prevY = player.y
    player.prevAimAngle = player.aimAngle

    const teleported = Math.hypot(b.x - a.x, b.y - a.y) > TELEPORT_DISTANCE
    player.x = teleported ? b.x : lerp(a.x, b.x, t)
    player.y = teleported ? b.y : lerp(a.y, b.y, t)
    if (teleported) {
        player.prevX = player.x
        player.prevY = player.y
    }
    player.velocityX = lerp(a.vx ?? player.velocityX, b.vx ?? player.velocityX, t)
    player.velocityY = lerp(a.vy ?? player.velocityY, b.vy ?? player.velocityY, t)
    const turned = a.facing_left !== b.facing_left
    player.aimAngle = lerpAngle(a.aim_angle ?? 0, b.aim_angle ?? 0, turned ? 1 : t)
    faceRemote(player, b.facing_left)
    player.crouch = b.crouch ?? player.crouch
    player.dead = b.dead ?? player.dead
    player.health = b.health ?? player.health
    player.armor = b.armor ?? player.armor
    player.currentWeapon = b.current_weapon ?? player.currentWeapon
    if (Array.isArray(b.weapons)) player.weapons = b.weapons
    if (Array.isArray(b.ammo)) player.ammo = b.ammo
}

export function applyExtrapolatedState(
    player: Player,
    state: PlayerSnapshot,
    extrapolationMs: number,
    serverTickMillis: number,
) {
    const dt = extrapolationMs / serverTickMillis
    player.prevX = player.x
    player.prevY = player.y
    player.prevAimAngle = player.aimAngle
    player.x = state.x + (state.vx ?? 0) * dt
    player.y = state.y + (state.vy ?? 0) * dt
    player.velocityX = state.vx ?? player.velocityX
    player.velocityY = state.vy ?? player.velocityY
    if (Number.isFinite(state.aim_angle)) {
        player.aimAngle = state.aim_angle
    }
    faceRemote(player, state.facing_left)
    player.crouch = state.crouch ?? player.crouch
    player.dead = state.dead ?? player.dead
    player.health = state.health ?? player.health
    player.armor = state.armor ?? player.armor
    player.currentWeapon = state.current_weapon ?? player.currentWeapon
    if (Array.isArray(state.weapons)) player.weapons = state.weapons
    if (Array.isArray(state.ammo)) player.ammo = state.ammo
}

export function captureAim(player: Player) {
    return {
        aimAngle: player.aimAngle,
        prevAimAngle: player.prevAimAngle,
        facingLeft: player.facingLeft,
    }
}

export function captureMovementState(player: Player) {
    return {
        x: player.x,
        y: player.y,
        prevX: player.prevX,
        prevY: player.prevY,
        velocityX: player.velocityX,
        velocityY: player.velocityY,
    }
}

export function applyMovementState(player: Player, movementState: MovementState) {
    player.x = movementState.x
    player.y = movementState.y
    player.prevX = movementState.prevX
    player.prevY = movementState.prevY
    player.velocityX = movementState.velocityX
    player.velocityY = movementState.velocityY
}

function faceRemote(player: Player, left: boolean) {
    if (typeof left !== 'boolean' || player.facingLeft === left) return
    player.facingLeft = left
    player.prevAimAngle = player.aimAngle
}

function lerp(a: number, b: number, t: number) {
    return a + (b - a) * t
}

function lerpAngle(a: number, b: number, t: number) {
    let diff = b - a
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    return a + diff * t
}
