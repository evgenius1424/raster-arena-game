import { getWasmModuleSync } from '../wasm/client'
import { KeyBit } from './keyBits'
import type { Player } from './player'

export type InputFrame = ReturnType<typeof createInputFrame>

type Steering = Pick<InputFrame, 'left' | 'right'> &
    Partial<Pick<InputFrame, 'lookLeft' | 'lookRight'>>

export { KeyBit }

export function createInputFrame() {
    const frame = {
        up: false,
        down: false,
        left: false,
        right: false,
        lookLeft: false,
        lookRight: false,
        pitchDelta: 0.5,
        fire: false,
        weaponSwitch: -1,
        weaponScroll: 0,
        aimAngle: 0.5,
        facingLeft: false,
    }
    frame.pitchDelta = 0
    frame.aimAngle = 0
    return frame
}

export function clearInputFrame(frame: InputFrame) {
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

// Convert device intent without writing the authoritative player mirror.
export function prepareMovementInput(player: Player, frame: InputFrame) {
    frame.facingLeft = nextFacing(player, frame)
    frame.aimAngle = getWasmModuleSync().steer_aim(
        player.aimAngle,
        player.facingLeft,
        frame.facingLeft,
        frame.pitchDelta,
    )
}

export function nextFacing(player: Player, { left, right, lookLeft, lookRight }: Steering) {
    const wanted = !!lookLeft === !!lookRight ? player.facingLeft : !!lookLeft
    return getWasmModuleSync().resolve_facing(
        left,
        right,
        wanted,
        player.keyLeft !== player.keyRight,
        player.facingLeft,
        player.velocityX,
    )
}

export function aimPitch(player: Player) {
    return getWasmModuleSync().aim_pitch(player.aimAngle, player.facingLeft)
}

export function frameKeyMask(frame: InputFrame) {
    return (
        (frame.up ? KeyBit.UP : 0) |
        (frame.down ? KeyBit.DOWN : 0) |
        (frame.left ? KeyBit.LEFT : 0) |
        (frame.right ? KeyBit.RIGHT : 0)
    )
}
