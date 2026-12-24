export type WasmModule = typeof import('@game/game-wasm')

let wasmModule: WasmModule | null = null
let wasmModulePromise: Promise<WasmModule> | null = null
let memory: WebAssembly.Memory
let views = viewsOf(new ArrayBuffer(0))

export async function initWasm(): Promise<WasmModule> {
    if (wasmModule) return wasmModule

    if (!wasmModulePromise) {
        wasmModulePromise = import('@game/game-wasm')
            .then(async (module) => {
                memory = (await module.default()).memory
                wasmModule = module
                return module
            })
            .catch((error) => {
                wasmModulePromise = null
                throw error
            })
    }

    return wasmModulePromise
}

export function getWasmModuleSync() {
    if (!wasmModule) {
        throw new Error('WASM module is not initialized. Call initWasm() first.')
    }
    return wasmModule
}

// Memory that grows leaves its old views empty, so ask for them again after each call into Rust.
export function wasmMemory() {
    if (memory.buffer !== views.u8.buffer) views = viewsOf(memory.buffer)
    return views
}

function viewsOf(buffer: ArrayBuffer) {
    return {
        u8: new Uint8Array(buffer),
        u32: new Uint32Array(buffer),
        f32: new Float32Array(buffer),
        f64: new Float64Array(buffer),
    }
}
