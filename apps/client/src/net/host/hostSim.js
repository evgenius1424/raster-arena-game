const FRAME_HEADER_LEN = 9

export async function startHostSim({ mapName, recipe, roomId, maxPlayers = 8, onSend }) {
    const mapText = await loadMapText(mapName)
    const worker = new Worker(new URL('./hostWorker.js', import.meta.url), { type: 'module' })
    let tick = 0

    const ready = new Promise((resolve, reject) => {
        worker.onerror = (event) => reject(new Error(event.message || 'host worker failed'))
        worker.onmessage = (event) => {
            const msg = event.data
            if (msg.type === 'ready') {
                resolve(msg.tickMillis)
                return
            }
            if (msg.type === 'frames') {
                tick = msg.tick
                for (const frame of parseFrames(msg.frames))
                    onSend(frame.peer, frame.bytes, frame.reliable)
            }
        }
    })

    worker.postMessage({ type: 'init', mapText, mapName, recipe, roomId, maxPlayers })
    const tickMillis = await ready

    return {
        tickMillis,
        get tick() {
            return tick
        },
        connect: (peer) => worker.postMessage({ type: 'connect', peer }),
        setRecipe: (recipe) => worker.postMessage({ type: 'recipe', ...recipe }),
        receive: (peer, bytes) => {
            const copy = bytes.slice().buffer
            worker.postMessage({ type: 'receive', peer, bytes: copy }, [copy])
        },
        disconnect: (peer) => worker.postMessage({ type: 'disconnect', peer }),
        stop: () => {
            worker.postMessage({ type: 'stop' })
            worker.terminate()
        },
    }
}

export function parseFrames(buffer) {
    const view = new DataView(buffer)
    const frames = []
    let offset = 0
    while (offset + FRAME_HEADER_LEN <= buffer.byteLength) {
        const reliable = view.getUint8(offset) === 1
        const peer = view.getUint32(offset + 1, true)
        const length = view.getUint32(offset + 5, true)
        const start = offset + FRAME_HEADER_LEN
        frames.push({ reliable, peer, bytes: new Uint8Array(buffer, start, length) })
        offset = start + length
    }
    return frames
}

async function loadMapText(mapName) {
    const response = await fetch(`/maps/${mapName}.txt`)
    if (!response.ok) throw new Error(`map ${mapName} not found`)
    return response.text()
}
