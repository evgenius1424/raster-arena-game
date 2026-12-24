import initWasm, { WasmHost, get_tick_millis } from '@game/game-wasm'
import type { HostRecipe } from './hostSim'

const MAX_CATCH_UP_TICKS = 5

interface HostInit {
    type: 'init'
    mapText: string
    mapName: string
    recipe?: HostRecipe
    roomId: string
    maxPlayers: number
}

export type HostCommand =
    | HostInit
    | { type: 'connect' | 'disconnect'; peer: number }
    | { type: 'receive'; peer: number; bytes: ArrayBuffer }
    | { type: 'stop' }

export type HostReply =
    | { type: 'ready'; tickMillis: number }
    | { type: 'frames'; frames: ArrayBuffer; tick: number }

let host: WasmHost | null = null
let tickMillis = 20
let startedAt = 0
let ticksDone = 0
let timer: ReturnType<typeof setInterval> | undefined

self.onmessage = async (event: MessageEvent<HostCommand>) => {
    const msg = event.data
    switch (msg.type) {
        case 'init':
            await start(msg)
            break
        case 'connect':
            host?.connect(msg.peer)
            flush()
            break
        case 'receive':
            host?.receive(msg.peer, new Uint8Array(msg.bytes), now())
            flush()
            break
        case 'disconnect':
            host?.disconnect(msg.peer)
            flush()
            break
        case 'stop':
            stop()
            break
    }
}

async function start({ mapText, mapName, recipe, roomId, maxPlayers }: HostInit) {
    await initWasm()
    tickMillis = get_tick_millis()
    host = new WasmHost(mapText, mapName, roomId, maxPlayers)
    host.set_recipe(recipe?.mode ?? 'ffa', recipe?.timeLimitS ?? 0, recipe?.fragLimit ?? 0)
    startedAt = performance.now()
    ticksDone = 0
    timer = setInterval(loop, tickMillis / 2)
    reply({ type: 'ready', tickMillis })
}

function stop() {
    clearInterval(timer)
    timer = undefined
    host?.free()
    host = null
}

function loop() {
    if (!host) return
    const due = Math.floor(now() / tickMillis)
    if (due - ticksDone > MAX_CATCH_UP_TICKS) ticksDone = due - MAX_CATCH_UP_TICKS
    while (ticksDone < due) {
        ticksDone++
        host.step(ticksDone * tickMillis)
    }
    flush()
}

function now() {
    return performance.now() - startedAt
}

function flush() {
    if (!host) return
    const { buffer } = host.drain() as Uint8Array<ArrayBuffer>
    if (buffer.byteLength === 0) return
    reply({ type: 'frames', frames: buffer, tick: host.tick() }, [buffer])
}

function reply(message: HostReply, transfer: Transferable[] = []) {
    self.postMessage(message, { transfer })
}
