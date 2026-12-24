const EXCHANGE_TIMEOUT_MS = 15000
const REPEAT_OFFER_MS = 1000

export type SignalMessage =
    | { type: 'offer' | 'answer'; id: string; sdp: string }
    | { type: 'hosting' | 'moved' }

export interface SignalTransport {
    post(message: SignalMessage): void
    listen(listener: (message: SignalMessage) => void): void
    close(): void
}

export type Signaling = ReturnType<typeof createSignaling>

type ServeHandler = (offerSdp: string) => Promise<string | undefined>

interface Exchange {
    repeat(): void
    finish(sdp: string): void
    fail(error: Error): void
}

export class RoomMovedError extends Error {
    constructor() {
        super('The match moved to the server.')
    }
}

export function createLocalSignaling(roomCode: string) {
    const channel = new BroadcastChannel(`raster-arena:${roomCode}`)
    return createSignaling({
        post: (msg) => channel.postMessage(msg),
        listen: (handler) => channel.addEventListener('message', (event) => handler(event.data)),
        close: () => channel.close(),
    })
}

export function createSignaling(transport: SignalTransport, { repeatMs = REPEAT_OFFER_MS } = {}) {
    const exchanges = new Map<string, Exchange>()
    const answers = new Map<string, Promise<string | undefined>>()
    let serveHandler: ServeHandler | null = null
    let onMoved: (() => void) | null = null
    let moved = false

    transport.listen((msg) => {
        switch (msg?.type) {
            case 'offer':
                if (moved) transport.post({ type: 'moved' })
                else if (serveHandler) void answer(msg.id, msg.sdp, serveHandler)
                break
            case 'answer':
                exchanges.get(msg.id)?.finish(msg.sdp)
                break
            case 'hosting':
                if (moved) transport.post({ type: 'moved' })
                else for (const exchange of exchanges.values()) exchange.repeat()
                break
            case 'moved':
                for (const exchange of exchanges.values()) exchange.fail(new RoomMovedError())
                if (serveHandler) onMoved?.()
                break
        }
    })

    return {
        exchange(offerSdp: string, timeoutMs = EXCHANGE_TIMEOUT_MS): Promise<string> {
            const id = crypto.randomUUID()
            let timeout: ReturnType<typeof setTimeout>
            let repeating: ReturnType<typeof setInterval>
            const repeat = () => transport.post({ type: 'offer', id, sdp: offerSdp })
            return new Promise<string>((finish, fail) => {
                exchanges.set(id, { repeat, finish, fail })
                timeout = setTimeout(
                    () => fail(new Error('No host answered. Check the room link.')),
                    timeoutMs,
                )
                repeating = setInterval(repeat, repeatMs)
                repeat()
            }).finally(() => {
                clearTimeout(timeout)
                clearInterval(repeating)
                exchanges.delete(id)
            })
        },
        serve(handler: ServeHandler, movedAway: () => void = () => {}) {
            serveHandler = handler
            onMoved = movedAway
            transport.post({ type: 'hosting' })
        },
        stopServing() {
            serveHandler = null
        },
        announceMove() {
            serveHandler = null
            moved = true
            transport.post({ type: 'moved' })
        },
        close() {
            for (const exchange of exchanges.values()) exchange.fail(new Error('Left the match'))
            serveHandler = null
            transport.close()
        },
    }

    async function answer(id: string, offerSdp: string, serve: ServeHandler) {
        const known = answers.get(id)
        if (!known) answers.set(id, serve(offerSdp))
        const sdp = await answers.get(id)!.catch(() => undefined)
        if (!sdp) answers.delete(id)
        else if (serveHandler === serve) transport.post({ type: 'answer', id, sdp })
    }
}
