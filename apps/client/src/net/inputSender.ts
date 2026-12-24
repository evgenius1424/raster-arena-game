import type { Player } from '../game/player'
import type { NetworkClient } from './client'

export type InputSender = ReturnType<typeof createInputSender>

export function createInputSender(client: NetworkClient, player: Player) {
    let weaponSwitch = -1
    let weaponScroll = 0

    return {
        collect() {
            if (player.input.weaponSwitch >= 0) weaponSwitch = player.input.weaponSwitch
            weaponScroll += player.input.weaponScroll
        },
        send(ticks: number) {
            const input = {
                key_up: player.keyUp,
                key_down: player.keyDown,
                key_left: player.keyLeft,
                key_right: player.keyRight,
                mouse_down: player.input.fire,
                weapon_switch: weaponSwitch,
                weapon_scroll: weaponScroll,
                aim_angle: player.aimAngle,
                facing_left: player.facingLeft,
            }
            if (!client.sendInput(input, ticks)) return
            weaponSwitch = -1
            weaponScroll = 0
        },
    }
}
