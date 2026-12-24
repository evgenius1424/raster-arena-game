import { RealtimeClient } from '@supabase/realtime-js'

import { createSignaling, type SignalMessage } from './signaling'

const SUBSCRIBE_TIMEOUT_MS = 10000

export async function createSupabaseSignaling(
    roomCode: string,
    { url, anonKey }: { url: string; anonKey: string },
) {
    const client = new RealtimeClient(`${url.replace(/\/$/, '')}/realtime/v1`, {
        params: { apikey: anonKey },
    })
    const channel = client.channel(`raster-arena:${roomCode}`, {
        config: { broadcast: { self: false } },
    })
    const listeners: ((message: SignalMessage) => void)[] = []
    channel.on('broadcast', { event: 'signal' }, ({ payload }: { payload: SignalMessage }) => {
        for (const listener of listeners) listener(payload)
    })

    await new Promise<void>((resolve, reject) => {
        channel.subscribe((status, err) => {
            if (status === 'SUBSCRIBED') resolve()
            else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED')
                reject(err ?? new Error(`Signaling ${status.toLowerCase()}`))
        }, SUBSCRIBE_TIMEOUT_MS)
    })

    return createSignaling({
        post: (msg) => void channel.send({ type: 'broadcast', event: 'signal', payload: msg }),
        listen: (listener) => listeners.push(listener),
        close: () => {
            void client.removeChannel(channel)
            client.disconnect()
        },
    })
}
