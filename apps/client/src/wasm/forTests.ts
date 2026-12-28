import { readFile } from 'node:fs/promises'
import { mock } from 'node:test'
import { initWasm } from './client'

mock.method(globalThis, 'fetch', async (url: URL) => {
    return new Response(await readFile(url), { headers: { 'Content-Type': 'application/wasm' } })
})
await initWasm()
