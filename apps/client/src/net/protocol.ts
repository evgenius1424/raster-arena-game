import { getWasmModuleSync } from '../wasm/client'
import type { ProjectileKind } from '../themes/types'
import type { Outfit } from '../core/playerOutfit'

export type EncodedMessage = Uint8Array<ArrayBuffer>

export type SimEvent =
    | { type: 'weapon_fired'; player_id: number; weapon_id: number }
    | {
          type: 'projectile_spawn'
          id: number
          kind: ProjectileKind
          x: number
          y: number
          velocity_x: number
          velocity_y: number
          owner_id: number
      }
    | {
          type: 'rail' | 'shaft'
          player_id: number
          start_x: number
          start_y: number
          end_x: number
          end_y: number
      }
    | { type: 'bullet_impact'; player_id: number; x: number; y: number; radius: number }
    | { type: 'gauntlet'; player_id: number; x: number; y: number }
    | { type: 'explosion'; id: number; x: number; y: number; kind: ProjectileKind }
    | { type: 'damage'; attacker_id: number; target_id: number; amount: number; killed: boolean }

export type SimEventOf<T extends SimEvent['type']> = Extract<SimEvent, { type: T }>

export type ServerMessage =
    | { type: 'welcome'; player_id: number }
    | { type: 'room_state'; map: string; tick_rate: number }
    | { type: 'join_rejected'; reason: string }
    | { type: 'pong'; client_time_ms: number }

export type ServerMessageOf<T extends ServerMessage['type']> = Extract<ServerMessage, { type: T }>

const MSG_MATCH_CMD = 0x05
const CMD_READY = 0x01
const CMD_RECIPE = 0x02

export function protocolVersion() {
    return getWasmModuleSync().wasm_protocol_version()
}

export function encodeHello(username: string, { look, color }: Outfit) {
    return getWasmModuleSync().wasm_encode_hello(username, look, color) as EncodedMessage
}

export function encodeJoinRoom(roomId: string, map: string) {
    return getWasmModuleSync().wasm_encode_join_room(roomId, map) as EncodedMessage
}

export function encodePing(clientTimeMs: number) {
    return getWasmModuleSync().wasm_encode_ping(BigInt(clientTimeMs)) as EncodedMessage
}

export function decodeServerMessage(bytes: Uint8Array): ServerMessage | null {
    return getWasmModuleSync().wasm_decode_server_message(bytes)
}

export function encodeReady(ready: boolean) {
    return new Uint8Array([MSG_MATCH_CMD, CMD_READY, ready ? 1 : 0])
}

export function encodeRecipe(mode: string, timeLimitS: number, fragLimit: number) {
    const name = new TextEncoder().encode(mode)
    const out = new Uint8Array(3 + name.length + 8)
    const view = new DataView(out.buffer)
    out.set([MSG_MATCH_CMD, CMD_RECIPE, name.length])
    out.set(name, 3)
    view.setUint32(3 + name.length, timeLimitS, true)
    view.setUint32(7 + name.length, fragLimit, true)
    return out
}
