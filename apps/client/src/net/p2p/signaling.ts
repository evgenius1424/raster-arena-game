const EXCHANGE_TIMEOUT_MS = 15000

export type SignalMessage = { type: 'offer' | 'answer'; id: string; sdp: string }

export interface SignalTransport {
    post(message: SignalMessage): void
    listen(listener: (message: SignalMessage) => void): void
    close(): void
}

export type Signaling = ReturnType<typeof createSignaling>

type ServeHandler = (offerSdp: string) => Promise<string | undefined>

export function createLocalSignaling(roomCode: string) {
    const channel = new BroadcastChannel(`raster-arena:${roomCode}`)
    return createSignaling({
        post: (msg) => channel.postMessage(msg),
        listen: (handler) => channel.addEventListener('message', (event) => handler(event.data)),
        close: () => channel.close(),
    })
}

export function createSignaling(transport: SignalTransport) {
    const pending = new Map<string, (sdp: string) => void>()
    let serveHandler: ServeHandler | null = null

    transport.listen(async (msg) => {
        if (msg?.type === 'answer') {
            pending.get(msg.id)?.(msg.sdp)
            return
        }
        if (msg?.type === 'offer' && serveHandler) {
            const sdp = await serveHandler(msg.sdp)
            if (sdp) transport.post({ type: 'answer', id: msg.id, sdp })
        }
    })

    return {
        exchange(offerSdp: string): Promise<string> {
            const id = crypto.randomUUID()
            return new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    pending.delete(id)
                    reject(new Error('No host answered. Check the room link.'))
                }, EXCHANGE_TIMEOUT_MS)
                pending.set(id, (sdp) => {
                    clearTimeout(timeout)
                    pending.delete(id)
                    resolve(sdp)
                })
                transport.post({ type: 'offer', id, sdp: offerSdp })
            })
        },
        serve(handler: ServeHandler) {
            serveHandler = handler
        },
        close() {
            pending.clear()
            serveHandler = null
            transport.close()
        },
    }
}
