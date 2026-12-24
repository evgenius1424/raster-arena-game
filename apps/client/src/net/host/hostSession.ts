import { loadIceServers, loadRtcConfig, waitForIceGatheringComplete } from '../rtc'
import { MAX_UNSENT_BYTES } from '../client'
import { startHostSim, type HostRecipe } from './hostSim'
import type { Channel, Link } from '../rtc'
import type { Signaling } from '../p2p/signaling'

const HOST_PEER = 1
const PEER_TIMEOUT_MS = 15000
const MAX_CONNECTIONS = 16

interface HostSessionOptions {
    mapName: string
    recipe?: HostRecipe
    roomId: string
    signaling: Signaling
    maxPlayers?: number
    onPeersChange?(): void
    onMoved?(): void
}

type HostChannel = Pick<Channel, 'readyState' | 'bufferedAmount' | 'send'>

interface HostPeer {
    pc?: RTCPeerConnection
    control: HostChannel | null
    game: HostChannel | null
    lastSeen: number
}

type SendToHost = (bytes: Uint8Array<ArrayBuffer>) => void

export type HostSession = Awaited<ReturnType<typeof startHostSession>>

export async function startHostSession({
    mapName,
    recipe,
    roomId,
    signaling,
    maxPlayers = 8,
    onPeersChange = () => {},
    onMoved,
}: HostSessionOptions) {
    void loadIceServers()
    const peers = new Map<number, HostPeer>()
    const connections = new Map<number, HostPeer>()
    let nextPeer = HOST_PEER + 1

    const sim = await startHostSim({
        mapName,
        recipe,
        roomId,
        maxPlayers,
        onSend: (peer, bytes, reliable) => {
            const entry = peers.get(peer)
            const channel = reliable ? entry?.control : entry?.game
            if (channel?.readyState !== 'open') return
            if (reliable || (channel.bufferedAmount ?? 0) <= MAX_UNSENT_BYTES) {
                channel.send(bytes.slice())
            }
        },
    })

    const localLink = createLoopbackLink((bytes) => sim.receive(HOST_PEER, bytes))
    peers.set(HOST_PEER, localLink.hostSide)
    sim.connect(HOST_PEER)

    const dropPeer = (peer: number) => {
        connections.get(peer)?.pc?.close()
        connections.delete(peer)
        if (!peers.delete(peer)) return
        sim.disconnect(peer)
        onPeersChange()
    }

    const watchdog = setInterval(() => {
        const now = performance.now()
        for (const [peer, { lastSeen }] of connections) {
            if (now - lastSeen > PEER_TIMEOUT_MS) dropPeer(peer)
        }
    }, 1000)

    signaling.serve(async (offerSdp) => {
        const config = await loadRtcConfig()
        if (connections.size >= MAX_CONNECTIONS) return
        const peer = nextPeer++
        const pc = new RTCPeerConnection(config)
        const entry: HostPeer = { pc, control: null, game: null, lastSeen: performance.now() }
        connections.set(peer, entry)

        pc.addEventListener('connectionstatechange', () => {
            if (pc.connectionState === 'failed') dropPeer(peer)
        })
        pc.addEventListener('datachannel', ({ channel }) => {
            if (channel.label !== 'control' && channel.label !== 'game') return
            channel.binaryType = 'arraybuffer'
            entry[channel.label] = channel
            channel.addEventListener('message', (event) => {
                if (!(event.data instanceof ArrayBuffer)) return
                entry.lastSeen = performance.now()
                sim.receive(peer, new Uint8Array(event.data))
            })
            channel.addEventListener('close', () => dropPeer(peer))
            if (channel.label !== 'control') return
            const onOpen = () => {
                if (!connections.has(peer)) return
                peers.set(peer, entry)
                sim.connect(peer)
                onPeersChange()
            }
            if (channel.readyState === 'open') onOpen()
            else channel.addEventListener('open', onOpen, { once: true })
        })

        await pc.setRemoteDescription({ type: 'offer', sdp: offerSdp })
        await pc.setLocalDescription(await pc.createAnswer())
        await waitForIceGatheringComplete(pc)
        return pc.localDescription?.sdp
    }, onMoved)

    return {
        localLink,
        addLocalPeer(): Link {
            const peer = nextPeer++
            const link = createLoopbackLink((bytes) => sim.receive(peer, bytes))
            const close = link.control.close.bind(link.control)
            link.control.close = () => {
                close()
                dropPeer(peer)
            }
            peers.set(peer, link.hostSide)
            sim.connect(peer)
            onPeersChange()
            return link
        },
        get peerCount() {
            return peers.size
        },
        stop() {
            clearInterval(watchdog)
            for (const peer of [...peers.keys()]) dropPeer(peer)
            for (const peer of [...connections.keys()]) dropPeer(peer)
            signaling.stopServing()
            sim.stop()
        },
    }
}

function createLoopbackLink(sendToHost: SendToHost) {
    const control = new LoopbackChannel(sendToHost)
    const game = new LoopbackChannel(sendToHost)
    return {
        control,
        game,
        hostSide: { control: hostChannel(control), game: hostChannel(game), lastSeen: 0 },
    }
}

function hostChannel(channel: LoopbackChannel): HostChannel {
    return { readyState: 'open', send: (bytes) => channel.deliver(bytes) }
}

class LoopbackChannel extends EventTarget {
    readyState: 'open' | 'closed' = 'open'
    private queue: Uint8Array<ArrayBuffer>[] = []
    private listening = false

    constructor(private sendToHost: SendToHost) {
        super()
    }

    send(bytes: Uint8Array<ArrayBuffer>) {
        if (this.readyState === 'open') this.sendToHost(new Uint8Array(bytes))
    }

    close() {
        if (this.readyState === 'closed') return
        this.readyState = 'closed'
        queueMicrotask(() => this.dispatchEvent(new Event('close')))
    }

    deliver(bytes: Uint8Array<ArrayBuffer>) {
        if (!this.listening) {
            this.queue.push(bytes)
            return
        }
        this.dispatchEvent(new MessageEvent('message', { data: bytes.buffer }))
    }

    addEventListener(
        type: string,
        listener: (event: any) => void,
        options?: AddEventListenerOptions,
    ) {
        super.addEventListener(type, listener, options)
        if (type !== 'message' || this.listening) return
        this.listening = true
        const queued = this.queue.splice(0)
        queueMicrotask(() => queued.forEach((bytes) => this.deliver(bytes)))
    }
}
