import initHostWasm, { WasmHost, host_tick_millis } from '@game/host-wasm'

const MAX_CATCH_UP_TICKS = 5

let host = null
let tickMillis = 20
let startedAt = 0
let ticksDone = 0
let timer = null

self.onmessage = async (event) => {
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
        case 'recipe':
            host?.set_recipe(msg.mode, msg.timeLimitS ?? 0, msg.fragLimit ?? 0)
            flush()
            break
        case 'stop':
            stop()
            break
    }
}

async function start({ mapText, mapName, recipe, roomId, maxPlayers }) {
    await initHostWasm()
    tickMillis = host_tick_millis()
    host = new WasmHost(mapText, mapName, roomId, maxPlayers)
    host.set_recipe(recipe?.mode ?? 'ffa', recipe?.timeLimitS ?? 0, recipe?.fragLimit ?? 0)
    startedAt = performance.now()
    ticksDone = 0
    timer = setInterval(loop, tickMillis / 2)
    self.postMessage({ type: 'ready', tickMillis })
}

function stop() {
    clearInterval(timer)
    timer = null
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
    const frames = host.drain()
    if (frames.length === 0) return
    self.postMessage({ type: 'frames', frames: frames.buffer, tick: host.tick() }, [frames.buffer])
}
