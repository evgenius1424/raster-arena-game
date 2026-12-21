/* tslint:disable */
/* eslint-disable */

export class WasmHost {
    free(): void;
    [Symbol.dispose](): void;
    connect(peer: number): void;
    disconnect(peer: number): void;
    drain(): Uint8Array;
    constructor(map_text: string, map_name: string, room_id: string, max_players: number);
    player_count(): number;
    receive(peer: number, bytes: Uint8Array, now_ms: number): void;
    set_recipe(mode: string, time_limit_s: number, frag_limit: number): void;
    step(now_ms: number): void;
    tick(): number;
}

export function host_tick_millis(): number;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_wasmhost_free: (a: number, b: number) => void;
    readonly host_tick_millis: () => number;
    readonly wasmhost_connect: (a: number, b: number) => void;
    readonly wasmhost_disconnect: (a: number, b: number) => void;
    readonly wasmhost_drain: (a: number) => [number, number];
    readonly wasmhost_new: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly wasmhost_player_count: (a: number) => number;
    readonly wasmhost_receive: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly wasmhost_set_recipe: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly wasmhost_step: (a: number, b: number) => void;
    readonly wasmhost_tick: (a: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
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
