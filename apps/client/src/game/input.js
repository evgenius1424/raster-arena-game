import { cycleWeapon } from './weaponChoice'

const HALF_PI = Math.PI / 2

export const KeyBit = Object.freeze({ UP: 1, DOWN: 2, LEFT: 4, RIGHT: 8 })

export function createInputFrame() {
    return {
        up: false,
        down: false,
        left: false,
        right: false,
        lookLeft: false,
        lookRight: false,
        pitchDelta: 0,
        fire: false,
        weaponSwitch: -1,
        weaponScroll: 0,
    }
}

export function clearInputFrame(frame) {
    frame.up = false
    frame.down = false
    frame.left = false
    frame.right = false
    frame.lookLeft = false
    frame.lookRight = false
    frame.pitchDelta = 0
    frame.fire = false
    frame.weaponSwitch = -1
    frame.weaponScroll = 0
    return frame
}

export function applyMovementInput(player, frame) {
    face(player, nextFacing(player, frame))
    player.keyUp = frame.up
    player.keyDown = frame.down
    player.keyLeft = frame.left
    player.keyRight = frame.right
    if (frame.pitchDelta) setAimPitch(player, aimPitch(player) + frame.pitchDelta)
}

export function applyInput(player) {
    const input = player.input
    applyMovementInput(player, input)
    input.pitchDelta = 0
    applyWeaponInput(player, input.weaponSwitch, input.weaponScroll)
    input.weaponSwitch = -1
    input.weaponScroll = 0
}

export function nextFacing(player, { left, right, lookLeft, lookRight }) {
    if (left !== right) return left
    const wasRunning = player.keyLeft !== player.keyRight
    const wanted = !!lookLeft === !!lookRight ? player.facingLeft : !!lookLeft
    const glides = player.velocityX !== 0
    if (glides && (wasRunning || wanted !== player.facingLeft)) return player.velocityX < 0
    return wanted
}

export function applyWeaponInput(player, weaponSwitch, weaponScroll) {
    if (Number.isInteger(weaponSwitch) && weaponSwitch >= 0) {
        if (player.weapons[weaponSwitch]) player.switchWeapon(weaponSwitch)
        return
    }
    if (!weaponScroll) return
    const next = cycleWeapon(player, weaponScroll < 0 ? -1 : 1)
    if (next >= 0) player.switchWeapon(next)
}

export function aimPitch(player) {
    return player.facingLeft
        ? normalizeAngle(Math.PI - player.aimAngle)
        : normalizeAngle(player.aimAngle)
}

function setAimPitch(player, pitch) {
    const clamped = Math.max(-HALF_PI, Math.min(HALF_PI, pitch))
    player.aimAngle = player.facingLeft ? normalizeAngle(Math.PI - clamped) : clamped
}

export function frameKeyMask(frame) {
    return (
        (frame.up ? KeyBit.UP : 0) |
        (frame.down ? KeyBit.DOWN : 0) |
        (frame.left ? KeyBit.LEFT : 0) |
        (frame.right ? KeyBit.RIGHT : 0)
    )
}

function face(player, left) {
    player.facingLeft = left
    const cos = Math.cos(player.aimAngle)
    if (Math.abs(cos) < 1e-6 || cos < 0 === left) return
    player.aimAngle = normalizeAngle(Math.PI - player.aimAngle)
    player.prevAimAngle = player.aimAngle
}

function normalizeAngle(angle) {
    while (angle > Math.PI) angle -= Math.PI * 2
    while (angle < -Math.PI) angle += Math.PI * 2
    return angle
}
