export type WasmModule = typeof import('@game/game-wasm')

let wasmModule: WasmModule | null = null
let wasmModulePromise: Promise<WasmModule> | null = null

export async function initWasm(): Promise<WasmModule> {
    if (wasmModule) return wasmModule

    if (!wasmModulePromise) {
        wasmModulePromise = import('@game/game-wasm')
            .then(async (module) => {
                await module.default()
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
