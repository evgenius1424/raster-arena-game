/* tslint:disable */
/* eslint-disable */
export const memory: WebAssembly.Memory;
export const __wbg_wasmhost_free: (a: number, b: number) => void;
export const host_tick_millis: () => number;
export const wasmhost_connect: (a: number, b: number) => void;
export const wasmhost_disconnect: (a: number, b: number) => void;
export const wasmhost_drain: (a: number) => [number, number];
export const wasmhost_new: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
export const wasmhost_player_count: (a: number) => number;
export const wasmhost_receive: (a: number, b: number, c: number, d: number, e: number) => void;
export const wasmhost_set_recipe: (a: number, b: number, c: number, d: number, e: number) => void;
export const wasmhost_step: (a: number, b: number) => void;
export const wasmhost_tick: (a: number) => number;
export const wasm_decode_server_message: (a: number, b: number) => any;
export const wasm_encode_hello: (a: number, b: number) => [number, number];
export const wasm_encode_input: (a: bigint, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number];
export const wasm_encode_join_room: (a: number, b: number, c: number, d: number) => [number, number];
export const wasm_encode_ping: (a: bigint) => [number, number];
export const __wbindgen_exn_store: (a: number) => void;
export const __externref_table_alloc: () => number;
export const __wbindgen_externrefs: WebAssembly.Table;
export const __wbindgen_malloc: (a: number, b: number) => number;
export const __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
export const __wbindgen_free: (a: number, b: number, c: number) => void;
export const __wbindgen_start: () => void;
