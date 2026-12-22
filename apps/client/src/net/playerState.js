const REMOTE_FACING_CONFIRM_FRAMES = 3

export function applyPlayerState(player, state, isRemote) {
    if (!player || !state) return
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

export function applyInterpolatedState(player, a, b, t) {
    player.prevX = player.x
    player.prevY = player.y
    player.prevAimAngle = player.aimAngle

    player.x = lerp(a.x, b.x, t)
    player.y = lerp(a.y, b.y, t)
    player.velocityX = lerp(a.vx ?? player.velocityX, b.vx ?? player.velocityX, t)
    player.velocityY = lerp(a.vy ?? player.velocityY, b.vy ?? player.velocityY, t)
    player.aimAngle = lerpAngle(a.aim_angle ?? 0, b.aim_angle ?? 0, t)
    applyFacingMicroSmoothing(player, b.facing_left)
    player.crouch = b.crouch ?? player.crouch
    player.dead = b.dead ?? player.dead
    player.health = b.health ?? player.health
    player.armor = b.armor ?? player.armor
    player.currentWeapon = b.current_weapon ?? player.currentWeapon
    if (Array.isArray(b.weapons)) player.weapons = b.weapons
    if (Array.isArray(b.ammo)) player.ammo = b.ammo
}

export function applyExtrapolatedState(player, state, extrapolationMs, serverTickMillis) {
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
    applyFacingMicroSmoothing(player, state.facing_left)
    player.crouch = state.crouch ?? player.crouch
    player.dead = state.dead ?? player.dead
    player.health = state.health ?? player.health
    player.armor = state.armor ?? player.armor
    player.currentWeapon = state.current_weapon ?? player.currentWeapon
    if (Array.isArray(state.weapons)) player.weapons = state.weapons
    if (Array.isArray(state.ammo)) player.ammo = state.ammo
}

export function captureMovementState(player) {
    return {
        x: player.x,
        y: player.y,
        prevX: player.prevX,
        prevY: player.prevY,
        velocityX: player.velocityX,
        velocityY: player.velocityY,
        aimAngle: player.aimAngle,
        prevAimAngle: player.prevAimAngle,
    }
}

export function applyMovementState(player, movementState) {
    player.x = movementState.x
    player.y = movementState.y
    player.prevX = movementState.prevX
    player.prevY = movementState.prevY
    player.velocityX = movementState.velocityX
    player.velocityY = movementState.velocityY
    player.aimAngle = movementState.aimAngle
    player.prevAimAngle = movementState.prevAimAngle
}

function applyFacingMicroSmoothing(player, nextFacing) {
    if (typeof nextFacing !== 'boolean') return
    if (player.facingLeft === nextFacing) {
        player._pendingFacingLeft = nextFacing
        player._pendingFacingFrames = 0
        return
    }
    if (player._pendingFacingLeft !== nextFacing) {
        player._pendingFacingLeft = nextFacing
        player._pendingFacingFrames = 1
        return
    }
    player._pendingFacingFrames = (player._pendingFacingFrames ?? 1) + 1
    if (player._pendingFacingFrames >= REMOTE_FACING_CONFIRM_FRAMES) {
        player.facingLeft = nextFacing
        player._pendingFacingFrames = 0
    }
}

function lerp(a, b, t) {
    return a + (b - a) * t
}

function lerpAngle(a, b, t) {
    let diff = b - a
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    return a + diff * t
}
