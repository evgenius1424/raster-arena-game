import type { Player } from '../game/player'
import { loadMapText } from '../game/map'
import {
    decodeServerMessage,
    isSimMessage,
    encodeHello,
    encodeJoinRoom,
    encodePing,
    type EncodedMessage,
    type ServerMessage,
    type ServerMessageOf,
} from './protocol'
import { createReplica, type Replica } from './replica'
import { getWasmModuleSync, initWasm } from '../wasm/client'
import { getServerUrl } from './serverUrl'
import {
    connectionRoute,
    loadRtcConfig,
    waitForDataChannelOpen,
    waitForIceGatheringComplete,
    type Channel,
    type Link,
} from './rtc'
import type { Outfit } from '../core/playerOutfit'
import type { Signaling } from './p2p/signaling'

export const MAX_UNSENT_BYTES = 4096
const DEFAULT_MAP = 'crucible'
const MAX_EARLY_MESSAGES = 200
const PING_INTERVAL_MS = 1000
const HEARTBEAT_MS = 1000
const PING_BLEND = 0.2
const MATCH_REFRESH_TICKS = 50
const AUTO_OUTFIT: Outfit = { look: null, color: null }
const NO_PLAYERS: Player[] = []
const NO_STATS = { tick: 0, ticksAhead: 0, recoveries: 0, correction: 0 }

export interface NetworkHandlers {
    onOpen?(): void
    onClose?(): void
    onJoinRejected?(reason: string): void
    onMatch?(json: string): void
    onRoomState?(room: ServerMessageOf<'room_state'>): void | Promise<void>
    onPlayerLeft?(playerId: number): void
    onTick?(replica: Replica): void
}

export interface ConnectOptions {
    username: string
    url?: string
    outfit?: Outfit
    roomId?: string
    map?: string
    signaling?: Signaling | null
    answerTimeoutMs?: number
    link?: Link | null
}

export class NetworkClient {
    username = ''
    private peerConnection: RTCPeerConnection | null = null
    private controlDataChannel: Channel | null = null
    private gameDataChannel: Channel | null = null
    private handlers: NetworkHandlers = {}
    private outfit = AUTO_OUTFIT
    private connected = false
    private replica: Replica | null = null
    private early: Uint8Array[] = []
    private rttMs = 0
    private lastPingSentAt = -Infinity
    private lastPacketAt = 0
    private heartbeat: ReturnType<typeof setInterval> | undefined
    private attempt = new AbortController()
    private matchVersion = -1
    private matchReadAt = 0

    private readonly offlineId: number

    constructor(private localPlayer: Player) {
        this.offlineId = localPlayer.id
    }

    setHandlers(handlers: NetworkHandlers) {
        this.handlers = handlers
    }

    isActive() {
        return this.connected
    }

    getRemotePlayers() {
        return this.replica?.remotePlayers() ?? NO_PLAYERS
    }

    getHighlights() {
        return this.replica?.highlights() ?? []
    }

    getNetStats() {
        return { rttMs: this.rttMs, ...(this.replica?.stats() ?? NO_STATS) }
    }

    async connect({
        url = getServerUrl(),
        username,
        outfit = AUTO_OUTFIT,
        roomId,
        map = DEFAULT_MAP,
        signaling = null,
        answerTimeoutMs,
        link = null,
    }: ConnectOptions): Promise<void> {
        if (this.connected) return
        if (!username) throw new Error('Username required')
        this.username = username
        this.outfit = outfit

        this.handleTransportClosed()
        const attempt = (this.attempt = new AbortController())
        try {
            await unlessAborted(initWasm(), attempt.signal)
            if (link) this.bindChannels(link.control, link.game)
            else {
                const exchange = signaling
                    ? (sdp: string) => signaling.exchange(sdp, answerTimeoutMs)
                    : (sdp: string) => exchangeWithServer(url, sdp)
                await this.connectWebRtc(exchange, attempt.signal)
            }
            this.finishOpen(roomId, map)
        } catch (err) {
            link?.control.close()
            if (this.attempt === attempt) this.handleTransportClosed()
            throw err
        }
    }

    disconnect() {
        this.handleTransportClosed()
    }

    rename(username: string) {
        this.username = username
        if (this.connected) this.sendHello()
    }

    setOutfit(outfit: Outfit) {
        this.outfit = outfit
        if (this.connected) this.sendHello()
    }

    sendHello() {
        this.sendControl(encodeHello(this.username, this.outfit))
    }

    getRoute() {
        return connectionRoute(this.peerConnection)
    }

    step(ticks: number, now = performance.now(), beforeTick?: () => void) {
        this.maybeSendPing(now)
        const { replica } = this
        if (!replica || !ticks) return
        for (let i = 0; i < ticks; i++) {
            replica.step(beforeTick)
            this.handlers.onTick?.(replica)
        }
        this.lastPacketAt = now
        this.sendGame(replica.packet())
        this.reportMatch(replica)
    }

    sendMatchCommand(payload: EncodedMessage) {
        this.sendControl(payload)
    }

    sendControl(payload: EncodedMessage) {
        if (this.controlDataChannel?.readyState !== 'open') return
        this.controlDataChannel.send(payload)
    }

    sendGame(payload: EncodedMessage) {
        const channel = this.gameDataChannel
        if (channel?.readyState !== 'open') return
        if ((channel.bufferedAmount ?? 0) <= MAX_UNSENT_BYTES) channel.send(payload)
    }

    async connectWebRtc(exchange: (sdp: string) => Promise<string>, signal: AbortSignal) {
        if (typeof RTCPeerConnection === 'undefined') {
            throw new Error('WebRTC not supported by this browser')
        }

        const pc = new RTCPeerConnection(await unlessAborted(loadRtcConfig(), signal))
        this.peerConnection = pc
        pc.addEventListener('connectionstatechange', () => {
            if (pc !== this.peerConnection) return
            if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
                this.handleTransportClosed()
            }
        })

        const control = pc.createDataChannel('control')
        const game = pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 })
        control.binaryType = 'arraybuffer'
        game.binaryType = 'arraybuffer'
        this.bindChannels(control, game)

        const channelsOpen = Promise.all([
            waitForDataChannelOpen(control),
            waitForDataChannelOpen(game),
        ])
        channelsOpen.catch(() => {})

        const offer = await unlessAborted(pc.createOffer(), signal)
        await unlessAborted(pc.setLocalDescription(offer), signal)
        await unlessAborted(waitForIceGatheringComplete(pc), signal)

        const sdp = await unlessAborted(
            exchange(pc.localDescription?.sdp ?? offer.sdp ?? ''),
            signal,
        )
        await unlessAborted(pc.setRemoteDescription({ type: 'answer', sdp }), signal)
        await unlessAborted(channelsOpen, signal)
    }

    bindChannels(control: Channel, game: Channel) {
        this.controlDataChannel = control
        this.gameDataChannel = game

        const onChannelMessage = (event: MessageEvent) => {
            if (!(event.data instanceof ArrayBuffer)) return
            const bytes = new Uint8Array(event.data)
            if (isSimMessage(bytes)) {
                this.receiveMatch(bytes)
                return
            }
            const msg = decodeServerMessage(bytes)
            if (msg) this.handleMessage(msg)
        }

        for (const channel of [control, game]) {
            channel.addEventListener('message', onChannelMessage)
            channel.addEventListener('close', () => {
                if (channel === this.controlDataChannel || channel === this.gameDataChannel) {
                    this.handleTransportClosed()
                }
            })
        }
    }

    finishOpen(roomId: string | undefined, map: string) {
        this.connected = true
        this.sendHello()
        this.sendControl(encodeJoinRoom(roomId ?? '', map))
        this.heartbeat = setInterval(() => this.keepAlive(), HEARTBEAT_MS)
        this.handlers.onOpen?.()
    }

    resetConnectionState() {
        clearInterval(this.heartbeat)
        this.connected = false
        this.localPlayer.id = this.offlineId
        this.replica?.free()
        this.replica = null
        this.early = []
        this.rttMs = 0
        this.lastPingSentAt = -Infinity
        this.matchVersion = -1
        this.matchReadAt = 0
    }

    handleTransportClosed() {
        const wasConnected = this.connected
        this.attempt.abort()
        const { controlDataChannel, gameDataChannel, peerConnection } = this
        this.controlDataChannel = null
        this.gameDataChannel = null
        this.peerConnection = null
        for (const open of [controlDataChannel, gameDataChannel, peerConnection]) {
            try {
                open?.close()
            } catch {}
        }
        this.resetConnectionState()
        if (wasConnected) {
            this.handlers.onClose?.()
        }
    }

    handleMessage(msg: ServerMessage) {
        switch (msg.type) {
            case 'welcome':
                this.localPlayer.id = msg.player_id
                break
            case 'room_state':
                void this.openReplica(msg)
                break
            case 'join_rejected':
                this.handlers.onJoinRejected?.(msg.reason)
                this.handleTransportClosed()
                break
            case 'pong':
                this.trackPing(performance.now() - msg.client_time_ms)
                break
        }
    }

    receiveMatch(bytes: Uint8Array) {
        if (this.replica) this.replica.receive(bytes)
        else if (this.early.length < MAX_EARLY_MESSAGES) this.early.push(bytes)
    }

    async openReplica(room: ServerMessageOf<'room_state'>) {
        const { map, tick_rate: tickRate, map_hash: mapHash } = room
        const control = this.controlDataChannel
        const mapText = await loadMapText(map).catch(() => null)
        if (this.replica || control !== this.controlDataChannel) return
        if (!mapText || getWasmModuleSync().map_fingerprint(mapText) !== mapHash) {
            this.handlers.onJoinRejected?.(
                mapText
                    ? 'the map differs from the host; reload the page or update the app'
                    : 'the map did not load',
            )
            this.handleTransportClosed()
            return
        }
        try {
            await this.handlers.onRoomState?.(room)
        } catch {
            if (control !== this.controlDataChannel) return
            this.handlers.onJoinRejected?.('the map did not load')
            this.handleTransportClosed()
            return
        }
        if (this.replica || control !== this.controlDataChannel) return
        this.replica = createReplica({
            mapText,
            mapName: map,
            tickRate,
            localPlayer: this.localPlayer,
            onPlayerLeft: (id) => this.handlers.onPlayerLeft?.(id),
        })
        for (const bytes of this.early.splice(0)) this.replica.receive(bytes)
    }

    reportMatch(replica: Replica) {
        const version = replica.matchVersion()
        const tick = replica.tick()
        const unchanged = version === this.matchVersion
        if (!tick || (unchanged && tick - this.matchReadAt < MATCH_REFRESH_TICKS)) return
        this.matchVersion = version
        this.matchReadAt = tick
        this.handlers.onMatch?.(replica.matchJson())
    }

    trackPing(rttMs: number) {
        this.rttMs += (rttMs - this.rttMs) * (this.rttMs ? PING_BLEND : 1)
    }

    keepAlive(now = performance.now()) {
        this.maybeSendPing(now)
        if (this.replica && now - this.lastPacketAt >= HEARTBEAT_MS / 2) {
            this.sendGame(this.replica.packet())
        }
    }

    maybeSendPing(now: number) {
        if (!this.connected || now - this.lastPingSentAt < PING_INTERVAL_MS) return
        this.lastPingSentAt = now
        this.sendGame(encodePing(Math.floor(now)))
    }
}

function unlessAborted<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
    return new Promise((resolve, reject) => {
        const abort = () => reject(new Error('The connection closed'))
        if (signal.aborted) abort()
        signal.addEventListener('abort', abort, { once: true })
        promise.then(resolve, reject)
    })
}

async function exchangeWithServer(serverUrl: string, offerSdp: string): Promise<string> {
    const response = await fetch(`${serverUrl}/rtc`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ type: 'offer', sdp: offerSdp }),
        signal: AbortSignal.timeout(15000),
    })
    const msg = await response.json().catch(() => null)
    if (msg?.type === 'answer' && typeof msg.sdp === 'string') return msg.sdp
    throw new Error(msg?.message ?? `RTC signaling failed with HTTP ${response.status}`)
}
