/* tslint:disable */
/* eslint-disable */

export class WasmForecast {
    free(): void;
    [Symbol.dispose](): void;
    constructor(max_ticks: number);
    ptr(): number;
    run(kind: number, x: number, y: number, velocity_x: number, velocity_y: number, age: number, ticks: number, map: WasmMap): number;
}

export class WasmHost {
    free(): void;
    [Symbol.dispose](): void;
    connect(peer: number): void;
    disconnect(peer: number): void;
    drain(): Uint8Array;
    constructor(map_text: string, map_name: string, room_id: string, max_players: number);
    receive(peer: number, bytes: Uint8Array | number[]): void;
    set_recipe(mode: string, time_limit_s: number, frag_limit: number): void;
    step(): void;
}

export class WasmMap {
    free(): void;
    [Symbol.dispose](): void;
    constructor(text: string);
}

export class WasmPlayerState {
    free(): void;
    [Symbol.dispose](): void;
    import_host_state(x: number, y: number, prev_x: number, prev_y: number, velocity_x: number, velocity_y: number, crouch: boolean, doublejump_countdown: number, speed_jump: number, dead: boolean, map: WasmMap): void;
    constructor(id: number);
    write_row(): number;
}

export class WasmRayTracer {
    free(): void;
    [Symbol.dispose](): void;
    distance(): number;
    hit_wall(): boolean;
    constructor();
    trace(map: WasmMap, start_x: number, start_y: number, angle: number, max_distance: number): void;
    x(): number;
    y(): number;
}

export class WasmReplay {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    attacker(): number;
    code(max_bytes: number): Uint8Array | undefined;
    events_ptr(): number;
    feat(): number;
    items_ptr(): number;
    kill_tick(): number;
    match_json(): string;
    static open(map_text: string, code: Uint8Array | number[]): WasmReplay | undefined;
    player_ids(): Uint32Array;
    projectiles_ptr(): number;
    read_player(id: number, out: WasmPlayerState): boolean;
    rewind(): void;
    step(): boolean;
    tick(): number;
    ticks(): number;
    victim(): number;
    weapon(): number;
    write_events(): number;
    write_items(): number;
    write_projectiles(): number;
}

export class WasmReplica {
    free(): void;
    [Symbol.dispose](): void;
    corrections_ptr(): number;
    events_ptr(): number;
    highlight(index: number): WasmReplay | undefined;
    highlight_count(): number;
    items_ptr(): number;
    match_json(): string;
    match_version(): number;
    constructor(map_text: string, map_name: string, tick_rate: number, player_id: number);
    packet_ptr(): number;
    player_ids_ptr(): number;
    prepare(): boolean;
    projectiles_ptr(): number;
    read_player(id: number, out: WasmPlayerState): boolean;
    receive(bytes: Uint8Array | number[]): void;
    recoveries(): number;
    resets(): number;
    step(keys: number, fire: boolean, aim_angle: number, facing_left: boolean, weapon_switch: number, weapon_scroll: number): boolean;
    tick(): number;
    ticks_ahead(): number;
    write_corrections(): number;
    write_events(): number;
    write_items(): number;
    write_packet(): number;
    write_player_ids(): number;
    write_projectiles(): number;
}

export class WasmRollout {
    free(): void;
    [Symbol.dispose](): void;
    keys_ptr(): number;
    constructor(max_ticks: number);
    out_ptr(): number;
    run(start: WasmPlayerState, ticks: number, map: WasmMap): void;
}

export class WasmSim {
    free(): void;
    [Symbol.dispose](): void;
    checksum(): number;
    drive(id: number, keys: number, fire: boolean, aim_angle: number, facing_left: boolean, weapon_switch: number, weapon_scroll: number): void;
    equip(id: number, weapon: number): void;
    events_ptr(): number;
    favour(id: number): void;
    highlight(index: number): WasmReplay | undefined;
    highlight_count(): number;
    items_ptr(): number;
    join(id: number, name: string): boolean;
    leave(id: number): void;
    load_map(map_text: string, map_name: string): void;
    match_json(): string;
    match_version(): number;
    constructor(map_text: string, map_name: string, seed: string, tick_rate: number);
    place(id: number, x: number, y: number): void;
    projectiles_ptr(): number;
    read_player(id: number, out: WasmPlayerState): boolean;
    rename(id: number, name: string): void;
    request_recipe(id: number, mode: string, time_limit_s: number, frag_limit: number): void;
    resets(): number;
    restart(): void;
    set_outfit(id: number, look?: number | null, color?: number | null): void;
    set_ready(id: number, ready: boolean): void;
    set_recipe(mode: string, time_limit_s: number, frag_limit: number): void;
    step(): void;
    write_events(): number;
    write_items(): number;
    write_projectiles(): number;
}

export class WasmWeaponKernel {
    free(): void;
    [Symbol.dispose](): void;
    fire_origin(map: WasmMap, x: number, y: number, crouch: boolean, aim_angle: number, weapon_id: number): void;
    constructor();
    origin_x(): number;
    origin_y(): number;
}

export function aim_pitch(angle: number, facing_left: boolean): number;

export function auto_switch(previous: number | null | undefined, usable: number, current: number, fire: boolean, mode: string): number;

export function get_barrel_length(weapon_id: number): number;

export function get_boost_duration(): number;

export function get_damage(weapon_id: number): number;

export function get_default_ammo(weapon_id: number): number;

export function get_fire_rate(weapon_id: number): number;

export function get_gauntlet_range(): number;

export function get_grenade_gravity(): number;

export function get_grenade_loft(): number;

export function get_grenade_max_fall_speed(): number;

export function get_max_armor(): number;

export function get_max_health(): number;

export function get_mega_health(): number;

export function get_pickup_radius(): number;

export function get_plasma_splash_radius(): number;

export function get_player_half_h(): number;

export function get_projectile_speed(weapon_id: number): number;

export function get_shaft_range(): number;

export function get_splash_radius(weapon_id: number): number;

export function get_tick_millis(): number;

export function get_tile_h(): number;

export function get_tile_w(): number;

export function get_weapon_count(): number;

export function get_weapon_pivot_x(crouch: boolean): number;

export function get_weapon_pivot_y(crouch: boolean): number;

export function hitscan_reach(start_x: number, start_y: number, end_x: number, end_y: number, player_x: number, player_y: number, crouch: boolean): number;

export function map_fingerprint(text: string): number;

export function map_view(text: string): string;

export function resolve_facing(left: boolean, right: boolean, wanted_left: boolean, was_running: boolean, facing_left: boolean, velocity_x: number): boolean;

export function steer_aim(angle: number, facing_left: boolean, next_left: boolean, delta: number): number;

export function wall_distance(map: WasmMap, x: number, y: number, angle: number, max_distance: number): number;

export function wasm_decode_server_message(bytes: Uint8Array | number[]): any;

export function wasm_encode_hello(username: string, look?: number | null, color?: number | null): Uint8Array;

export function wasm_encode_join_room(room_id: string, map: string): Uint8Array;

export function wasm_encode_ping(client_time_ms: bigint): Uint8Array;

export function wasm_encode_ready(ready: boolean): Uint8Array;

export function wasm_encode_recipe(mode: string, time_limit_s: number, frag_limit: number): Uint8Array;

export function wasm_is_sim_message(kind: number): boolean;

export function wasm_protocol_version(): number;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_wasmforecast_free: (a: number, b: number) => void;
    readonly __wbg_wasmhost_free: (a: number, b: number) => void;
    readonly __wbg_wasmmap_free: (a: number, b: number) => void;
    readonly __wbg_wasmplayerstate_free: (a: number, b: number) => void;
    readonly __wbg_wasmraytracer_free: (a: number, b: number) => void;
    readonly __wbg_wasmreplay_free: (a: number, b: number) => void;
    readonly __wbg_wasmreplica_free: (a: number, b: number) => void;
    readonly __wbg_wasmrollout_free: (a: number, b: number) => void;
    readonly __wbg_wasmsim_free: (a: number, b: number) => void;
    readonly __wbg_wasmweaponkernel_free: (a: number, b: number) => void;
    readonly aim_pitch: (a: number, b: number) => number;
    readonly auto_switch: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
    readonly get_barrel_length: (a: number) => number;
    readonly get_boost_duration: () => number;
    readonly get_damage: (a: number) => number;
    readonly get_default_ammo: (a: number) => number;
    readonly get_fire_rate: (a: number) => number;
    readonly get_gauntlet_range: () => number;
    readonly get_grenade_gravity: () => number;
    readonly get_grenade_loft: () => number;
    readonly get_grenade_max_fall_speed: () => number;
    readonly get_max_armor: () => number;
    readonly get_max_health: () => number;
    readonly get_mega_health: () => number;
    readonly get_pickup_radius: () => number;
    readonly get_plasma_splash_radius: () => number;
    readonly get_player_half_h: () => number;
    readonly get_projectile_speed: (a: number) => number;
    readonly get_shaft_range: () => number;
    readonly get_splash_radius: (a: number) => number;
    readonly get_tick_millis: () => number;
    readonly get_tile_h: () => number;
    readonly get_tile_w: () => number;
    readonly get_weapon_count: () => number;
    readonly get_weapon_pivot_x: (a: number) => number;
    readonly get_weapon_pivot_y: (a: number) => number;
    readonly hitscan_reach: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly map_fingerprint: (a: number, b: number) => number;
    readonly map_view: (a: number, b: number) => [number, number];
    readonly resolve_facing: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
    readonly steer_aim: (a: number, b: number, c: number, d: number) => number;
    readonly wall_distance: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly wasm_decode_server_message: (a: number, b: number) => any;
    readonly wasm_encode_hello: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasm_encode_join_room: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasm_encode_ping: (a: bigint) => [number, number];
    readonly wasm_encode_ready: (a: number) => [number, number];
    readonly wasm_encode_recipe: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasm_is_sim_message: (a: number) => number;
    readonly wasm_protocol_version: () => number;
    readonly wasmforecast_new: (a: number) => number;
    readonly wasmforecast_ptr: (a: number) => number;
    readonly wasmforecast_run: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => number;
    readonly wasmhost_connect: (a: number, b: number) => void;
    readonly wasmhost_disconnect: (a: number, b: number) => void;
    readonly wasmhost_drain: (a: number) => [number, number];
    readonly wasmhost_new: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly wasmhost_receive: (a: number, b: number, c: number, d: number) => void;
    readonly wasmhost_set_recipe: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly wasmhost_step: (a: number) => void;
    readonly wasmmap_new: (a: number, b: number) => number;
    readonly wasmplayerstate_import_host_state: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number) => void;
    readonly wasmplayerstate_new: (a: number) => number;
    readonly wasmplayerstate_write_row: (a: number) => number;
    readonly wasmraytracer_distance: (a: number) => number;
    readonly wasmraytracer_hit_wall: (a: number) => number;
    readonly wasmraytracer_new: () => number;
    readonly wasmraytracer_trace: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly wasmraytracer_x: (a: number) => number;
    readonly wasmraytracer_y: (a: number) => number;
    readonly wasmreplay_attacker: (a: number) => number;
    readonly wasmreplay_code: (a: number, b: number) => [number, number];
    readonly wasmreplay_events_ptr: (a: number) => number;
    readonly wasmreplay_feat: (a: number) => number;
    readonly wasmreplay_items_ptr: (a: number) => number;
    readonly wasmreplay_kill_tick: (a: number) => number;
    readonly wasmreplay_match_json: (a: number) => [number, number];
    readonly wasmreplay_open: (a: number, b: number, c: number, d: number) => number;
    readonly wasmreplay_player_ids: (a: number) => [number, number];
    readonly wasmreplay_projectiles_ptr: (a: number) => number;
    readonly wasmreplay_read_player: (a: number, b: number, c: number) => number;
    readonly wasmreplay_rewind: (a: number) => void;
    readonly wasmreplay_step: (a: number) => number;
    readonly wasmreplay_tick: (a: number) => number;
    readonly wasmreplay_ticks: (a: number) => number;
    readonly wasmreplay_victim: (a: number) => number;
    readonly wasmreplay_weapon: (a: number) => number;
    readonly wasmreplay_write_events: (a: number) => number;
    readonly wasmreplay_write_items: (a: number) => number;
    readonly wasmreplay_write_projectiles: (a: number) => number;
    readonly wasmreplica_corrections_ptr: (a: number) => number;
    readonly wasmreplica_events_ptr: (a: number) => number;
    readonly wasmreplica_highlight: (a: number, b: number) => number;
    readonly wasmreplica_highlight_count: (a: number) => number;
    readonly wasmreplica_items_ptr: (a: number) => number;
    readonly wasmreplica_match_json: (a: number) => [number, number];
    readonly wasmreplica_match_version: (a: number) => number;
    readonly wasmreplica_new: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
    readonly wasmreplica_packet_ptr: (a: number) => number;
    readonly wasmreplica_player_ids_ptr: (a: number) => number;
    readonly wasmreplica_prepare: (a: number) => number;
    readonly wasmreplica_projectiles_ptr: (a: number) => number;
    readonly wasmreplica_read_player: (a: number, b: number, c: number) => number;
    readonly wasmreplica_receive: (a: number, b: number, c: number) => void;
    readonly wasmreplica_recoveries: (a: number) => number;
    readonly wasmreplica_resets: (a: number) => number;
    readonly wasmreplica_step: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly wasmreplica_tick: (a: number) => number;
    readonly wasmreplica_ticks_ahead: (a: number) => number;
    readonly wasmreplica_write_corrections: (a: number) => number;
    readonly wasmreplica_write_events: (a: number) => number;
    readonly wasmreplica_write_items: (a: number) => number;
    readonly wasmreplica_write_packet: (a: number) => number;
    readonly wasmreplica_write_player_ids: (a: number) => number;
    readonly wasmreplica_write_projectiles: (a: number) => number;
    readonly wasmrollout_keys_ptr: (a: number) => number;
    readonly wasmrollout_new: (a: number) => number;
    readonly wasmrollout_out_ptr: (a: number) => number;
    readonly wasmrollout_run: (a: number, b: number, c: number, d: number) => void;
    readonly wasmsim_checksum: (a: number) => number;
    readonly wasmsim_drive: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => void;
    readonly wasmsim_equip: (a: number, b: number, c: number) => void;
    readonly wasmsim_events_ptr: (a: number) => number;
    readonly wasmsim_favour: (a: number, b: number) => void;
    readonly wasmsim_highlight: (a: number, b: number) => number;
    readonly wasmsim_highlight_count: (a: number) => number;
    readonly wasmsim_items_ptr: (a: number) => number;
    readonly wasmsim_join: (a: number, b: number, c: number, d: number) => number;
    readonly wasmsim_leave: (a: number, b: number) => void;
    readonly wasmsim_load_map: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly wasmsim_match_json: (a: number) => [number, number];
    readonly wasmsim_match_version: (a: number) => number;
    readonly wasmsim_new: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly wasmsim_place: (a: number, b: number, c: number, d: number) => void;
    readonly wasmsim_projectiles_ptr: (a: number) => number;
    readonly wasmsim_read_player: (a: number, b: number, c: number) => number;
    readonly wasmsim_rename: (a: number, b: number, c: number, d: number) => void;
    readonly wasmsim_request_recipe: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly wasmsim_resets: (a: number) => number;
    readonly wasmsim_restart: (a: number) => void;
    readonly wasmsim_set_outfit: (a: number, b: number, c: number, d: number) => void;
    readonly wasmsim_set_ready: (a: number, b: number, c: number) => void;
    readonly wasmsim_set_recipe: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly wasmsim_step: (a: number) => void;
    readonly wasmsim_write_events: (a: number) => number;
    readonly wasmsim_write_items: (a: number) => number;
    readonly wasmsim_write_projectiles: (a: number) => number;
    readonly wasmweaponkernel_fire_origin: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly wasmweaponkernel_new: () => number;
    readonly wasmweaponkernel_origin_x: (a: number) => number;
    readonly wasmweaponkernel_origin_y: (a: number) => number;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
