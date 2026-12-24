import { getWasmModuleSync } from '../wasm/client'

const MSG_MATCH_CMD = 0x05
const CMD_READY = 0x01
const CMD_RECIPE = 0x02

export function encodeHello(username, { look, color }) {
    return getWasmModuleSync().wasm_encode_hello(username ?? '', look, color)
}

export function encodeJoinRoom(roomId, map) {
    return getWasmModuleSync().wasm_encode_join_room(roomId ?? '', map ?? '')
}

export function encodeInput(seq, input) {
    return getWasmModuleSync().wasm_encode_input(
        BigInt(seq),
        input.aim_angle ?? 0,
        input.key_up ?? false,
        input.key_down ?? false,
        input.key_left ?? false,
        input.key_right ?? false,
        input.mouse_down ?? false,
        input.facing_left ?? false,
        input.weapon_switch ?? -1,
        input.weapon_scroll ?? 0,
    )
}

export function encodePing(clientTimeMs) {
    return getWasmModuleSync().wasm_encode_ping(BigInt(clientTimeMs))
}

export function decodeServerMessage(buffer) {
    return getWasmModuleSync().wasm_decode_server_message(new Uint8Array(buffer))
}

export function encodeReady(ready) {
    return new Uint8Array([MSG_MATCH_CMD, CMD_READY, ready ? 1 : 0])
}

export function encodeRecipe(mode, timeLimitS, fragLimit) {
    const name = new TextEncoder().encode(mode)
    const out = new Uint8Array(3 + name.length + 8)
    const view = new DataView(out.buffer)
    out.set([MSG_MATCH_CMD, CMD_RECIPE, name.length])
    out.set(name, 3)
    view.setUint32(3 + name.length, timeLimitS, true)
    view.setUint32(7 + name.length, fragLimit, true)
    return out
}
