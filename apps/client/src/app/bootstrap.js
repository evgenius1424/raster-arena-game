import { initWasm } from '../wasm/client'

await initWasm()
if (new URLSearchParams(location.search).has('bench')) await import('../bench/main')
else await import('./main')
