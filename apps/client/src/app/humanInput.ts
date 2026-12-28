import { Input } from '../core/input'
import { Settings } from '../core/settings'
import type { Player } from '../game/player'
import { chooseAutoSwitch, createWeaponTracker } from '../game/weaponChoice'

const AIM_INPUT_SCALE = 0.5
const MAX_AIM_DELTA = 12

const weaponTracker = createWeaponTracker()
let lastMouseY = Input.mouseY

export function readHumanInput(player: Player) {
    const input = player.input
    input.up = Input.keyUp
    input.down = Input.keyDown
    input.left = Input.keyLeft
    input.right = Input.keyRight
    input.lookLeft = Input.lookLeft
    input.lookRight = Input.lookRight
    input.fire = Input.isFiring && !player.dead
    input.pitchDelta += readAimDelta()
    if (Input.weaponSwitch >= 0) {
        input.weaponSwitch = Input.weaponSwitch
        Input.weaponSwitch = -1
    }
    if (Input.weaponScroll) {
        input.weaponScroll = Input.weaponScroll < 0 ? -1 : 1
        Input.weaponScroll = 0
    }
}

export function resetHumanInput() {
    weaponTracker.previous = undefined
}

export function prepareHumanTick(player: Player) {
    chooseAutoSwitch(weaponTracker, player, player.input, Settings.pickupSwitch)
}

function readAimDelta() {
    const rawDelta = Input.pointerLocked ? extractPointerLockedDelta() : extractMouseDelta()
    let delta = 0
    if (rawDelta !== 0) {
        delta +=
            clamp(rawDelta, -MAX_AIM_DELTA, MAX_AIM_DELTA) *
            Settings.aimSensitivity *
            AIM_INPUT_SCALE
    }

    return delta + (Input.keyboardAim.read(performance.now()) * Settings.keyboardSensitivity) / 100
}

function extractPointerLockedDelta() {
    const delta = Input.mouseDeltaY
    Input.mouseDeltaY = 0
    return delta
}

function extractMouseDelta() {
    const delta = Input.mouseY - lastMouseY
    lastMouseY = Input.mouseY
    return delta
}

function clamp(val: number, min: number, max: number) {
    return val < min ? min : val > max ? max : val
}
