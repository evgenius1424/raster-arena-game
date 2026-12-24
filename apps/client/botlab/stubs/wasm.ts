import { readFileSync } from 'node:fs'
import { initSync } from '../../../../packages/game-wasm/pkg/game.js'

export * from '../../../../packages/game-wasm/pkg/game.js'

export default async function init() {
    const url = new URL('../../../../packages/game-wasm/pkg/game_bg.wasm', import.meta.url)
    return initSync({ module: readFileSync(url) })
}
