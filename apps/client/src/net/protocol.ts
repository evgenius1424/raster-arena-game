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
    | { type: 'room_state'; map: string; tick_rate: number; map_hash: number }
    | { type: 'join_rejected'; reason: string }
    | { type: 'pong'; client_time_ms: number }

export type ServerMessageOf<T extends ServerMessage['type']> = Extract<ServerMessage, { type: T }>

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

export function isSimMessage(bytes: Uint8Array) {
    return getWasmModuleSync().wasm_is_sim_message(bytes[0] ?? 0)
}

export function decodeServerMessage(bytes: Uint8Array): ServerMessage | null {
    return getWasmModuleSync().wasm_decode_server_message(bytes)
}

export function encodeReady(ready: boolean) {
    return getWasmModuleSync().wasm_encode_ready(ready) as EncodedMessage
}

export function encodeRecipe(mode: string, timeLimitS: number, fragLimit: number) {
    return getWasmModuleSync().wasm_encode_recipe(mode, timeLimitS, fragLimit) as EncodedMessage
}
