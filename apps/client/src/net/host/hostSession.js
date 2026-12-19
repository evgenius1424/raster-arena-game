import { loadIceServers, loadRtcConfig, waitForIceGatheringComplete } from '../rtc'
import { startHostSim } from './hostSim'

const HOST_PEER = 1
const PEER_TIMEOUT_MS = 5000

export async function startHostSession({
    mapName,
    recipe,
    roomId,
    signaling,
    maxPlayers = 8,
    onPeersChange = () => {},
}) {
    void loadIceServers()
    const peers = new Map()
    let nextPeer = HOST_PEER + 1

    const sim = await startHostSim({
        mapName,
        recipe,
        roomId,
        maxPlayers,
        onSend: (peer, bytes, reliable) => {
            const entry = peers.get(peer)
            const channel = reliable ? entry?.control : entry?.game
            if (channel?.readyState === 'open') channel.send(bytes.slice())
        },
    })

    const localLink = createLoopbackLink((bytes) => sim.receive(HOST_PEER, bytes))
    peers.set(HOST_PEER, localLink.hostSide)
    sim.connect(HOST_PEER)

    const dropPeer = (peer) => {
        const entry = peers.get(peer)
        if (!entry) return
        peers.delete(peer)
        sim.disconnect(peer)
        entry.pc?.close()
        onPeersChange()
    }

    const watchdog = setInterval(() => {
        const now = performance.now()
        for (const [peer, entry] of peers) {
            if (entry.pc && now - entry.lastSeen > PEER_TIMEOUT_MS) dropPeer(peer)
        }
    }, 1000)

    signaling.serve(async (offerSdp) => {
        const peer = nextPeer++
        const pc = new RTCPeerConnection(await loadRtcConfig())
        const entry = { pc, control: null, game: null, lastSeen: performance.now() }

        pc.addEventListener('connectionstatechange', () => {
            if (pc.connectionState === 'failed' || pc.connectionState === 'closed') dropPeer(peer)
        })
        pc.addEventListener('datachannel', ({ channel }) => {
            if (channel.label !== 'control' && channel.label !== 'game') return
            channel.binaryType = 'arraybuffer'
            entry[channel.label] = channel
            channel.addEventListener('message', (event) => {
                entry.lastSeen = performance.now()
                sim.receive(peer, new Uint8Array(event.data))
            })
            channel.addEventListener('close', () => dropPeer(peer))
            if (channel.label !== 'control') return
            const onOpen = () => {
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
    })

    return {
        localLink,
        addLocalPeer() {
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
        get tick() {
            return sim.tick
        },
        stop() {
            clearInterval(watchdog)
            for (const peer of [...peers.keys()]) dropPeer(peer)
            signaling.close()
            sim.stop()
        },
    }
}

function createLoopbackLink(sendToHost) {
    const control = new LoopbackChannel(sendToHost)
    const game = new LoopbackChannel(sendToHost)
    return {
        control,
        game,
        hostSide: {
            control: { readyState: 'open', send: (bytes) => control.deliver(bytes) },
            game: { readyState: 'open', send: (bytes) => game.deliver(bytes) },
        },
    }
}

class LoopbackChannel extends EventTarget {
    constructor(sendToHost) {
        super()
        this.readyState = 'open'
        this.sendToHost = sendToHost
        this.queue = []
        this.listening = false
    }

    send(bytes) {
        if (this.readyState === 'open') this.sendToHost(new Uint8Array(bytes))
    }

    close() {
        if (this.readyState === 'closed') return
        this.readyState = 'closed'
        queueMicrotask(() => this.dispatchEvent(new Event('close')))
    }

    deliver(bytes) {
        if (!this.listening) {
            this.queue.push(bytes)
            return
        }
        this.dispatchEvent(new MessageEvent('message', { data: bytes.buffer }))
    }

    addEventListener(type, listener, options) {
        super.addEventListener(type, listener, options)
        if (type !== 'message' || this.listening) return
        this.listening = true
        const queued = this.queue.splice(0)
        queueMicrotask(() => queued.forEach((bytes) => this.deliver(bytes)))
    }
}
