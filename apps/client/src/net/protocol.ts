import { getWasmModuleSync } from '../wasm/client'
import type { ProjectileKind } from '../themes/types'
import type { Outfit } from '../core/playerOutfit'

export interface InputMessage {
    aim_angle: number
    key_up: boolean
    key_down: boolean
    key_left: boolean
    key_right: boolean
    mouse_down: boolean
    facing_left: boolean
    weapon_switch: number
    weapon_scroll: number
}

export interface PlayerSnapshot {
    id: number
    x: number
    y: number
    vx: number
    vy: number
    aim_angle: number
    facing_left: boolean
    crouch: boolean
    dead: boolean
    health: number
    armor: number
    current_weapon: number
    fire_cooldown: number
    weapons: boolean[]
    ammo: number[]
    last_input_seq: number
    key_left: boolean
    key_right: boolean
    key_up: boolean
    key_down: boolean
}

export interface ItemSnapshot {
    active: boolean
    respawn_timer: number
}

export interface PlayerInfo {
    id: number
    username: string
    state?: PlayerSnapshot
}

export interface Snapshot {
    tick: number
    server_time_ms: number
    players: PlayerSnapshot[]
    items?: ItemSnapshot[]
    events?: SimEvent[]
}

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
    | { type: 'projectile_remove'; id: number; x: number; y: number; kind: ProjectileKind }
    | { type: 'rail' | 'shaft'; start_x: number; start_y: number; end_x: number; end_y: number }
    | { type: 'bullet_impact'; x: number; y: number; radius: number }
    | { type: 'gauntlet'; x: number; y: number }
    | { type: 'explosion'; x: number; y: number; kind: ProjectileKind }
    | { type: 'damage'; attacker_id: number; target_id: number; amount: number; killed: boolean }

export type SimEventOf<T extends SimEvent['type']> = Extract<SimEvent, { type: T }>

export type ServerMessage =
    | { type: 'welcome'; player_id: number }
    | {
          type: 'room_state'
          room_id: string
          map: string
          tick_rate: number
          players: PlayerInfo[]
      }
    | { type: 'player_joined'; player: PlayerInfo }
    | { type: 'player_left'; player_id: number }
    | ({ type: 'snapshot' } & Snapshot)
    | { type: 'pong'; client_time_ms: number; server_time_ms: number }

export type ServerMessageOf<T extends ServerMessage['type']> = Extract<ServerMessage, { type: T }>

const MSG_MATCH_CMD = 0x05
const CMD_READY = 0x01
const CMD_RECIPE = 0x02

export function encodeHello(username: string, { look, color }: Outfit) {
    return getWasmModuleSync().wasm_encode_hello(username, look, color) as EncodedMessage
}

export function encodeJoinRoom(roomId: string, map: string) {
    return getWasmModuleSync().wasm_encode_join_room(roomId, map) as EncodedMessage
}

export function encodeInput(seq: number, input: InputMessage) {
    return getWasmModuleSync().wasm_encode_input(
        BigInt(seq),
        input.aim_angle,
        input.key_up,
        input.key_down,
        input.key_left,
        input.key_right,
        input.mouse_down,
        input.facing_left,
        input.weapon_switch,
        input.weapon_scroll,
    ) as EncodedMessage
}

export function encodePing(clientTimeMs: number) {
    return getWasmModuleSync().wasm_encode_ping(BigInt(clientTimeMs)) as EncodedMessage
}

export function decodeServerMessage(buffer: ArrayBuffer): ServerMessage | null {
    return getWasmModuleSync().wasm_decode_server_message(new Uint8Array(buffer))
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
