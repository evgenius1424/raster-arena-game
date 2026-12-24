import type { HostCommand, HostReply } from './hostWorker'

const FRAME_HEADER_LEN = 9

export interface HostRecipe {
    mode: string
    timeLimitS: number
    fragLimit: number
}

export interface HostSimOptions {
    mapName: string
    recipe?: HostRecipe
    roomId: string
    maxPlayers?: number
    onSend(peer: number, bytes: Uint8Array<ArrayBuffer>, reliable: boolean): void
}

export interface HostFrame {
    reliable: boolean
    peer: number
    bytes: Uint8Array<ArrayBuffer>
}

export async function startHostSim({
    mapName,
    recipe,
    roomId,
    maxPlayers = 8,
    onSend,
}: HostSimOptions) {
    const mapText = await loadMapText(mapName)
    const worker = new Worker(new URL('./hostWorker.ts', import.meta.url), { type: 'module' })
    const post = (command: HostCommand, transfer: Transferable[] = []) =>
        worker.postMessage(command, transfer)
    let tick = 0

    const ready = new Promise<number>((resolve, reject) => {
        worker.onerror = (event) => reject(new Error(event.message || 'host worker failed'))
        worker.onmessage = (event: MessageEvent<HostReply>) => {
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

    post({ type: 'init', mapText, mapName, recipe, roomId, maxPlayers })
    const tickMillis = await ready

    return {
        tickMillis,
        get tick() {
            return tick
        },
        connect: (peer: number) => post({ type: 'connect', peer }),
        receive: (peer: number, bytes: Uint8Array<ArrayBuffer>) => {
            const copy = bytes.slice().buffer
            post({ type: 'receive', peer, bytes: copy }, [copy])
        },
        disconnect: (peer: number) => post({ type: 'disconnect', peer }),
        stop: () => {
            post({ type: 'stop' })
            worker.terminate()
        },
    }
}

export function parseFrames(buffer: ArrayBuffer) {
    const view = new DataView(buffer)
    const frames: HostFrame[] = []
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

async function loadMapText(mapName: string) {
    const response = await fetch(`/maps/${mapName}.txt`)
    if (!response.ok) throw new Error(`map ${mapName} not found`)
    return response.text()
}
