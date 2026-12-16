import { readFileSync } from 'node:fs'
import { initSync } from '../../../../packages/game-wasm/pkg/wasm.js'

export * from '../../../../packages/game-wasm/pkg/wasm.js'

export default async function init() {
    const url = new URL('../../../../packages/game-wasm/pkg/wasm_bg.wasm', import.meta.url)
    initSync({ module: readFileSync(url) })
}
