import { inputTicks, type QueuedInput } from './tickStream'
import { Player } from '../game/player'
import {
    decodeServerMessage,
    encodeHello,
    encodeInput,
    encodeJoinRoom,
    encodePing,
    type InputMessage,
    type PlayerInfo,
    type PlayerSnapshot,
    type ServerMessage,
    type ServerMessageOf,
    type Snapshot,
} from './protocol'
import { Playback } from './playback'
import {
    applyMovementState,
    applyPlayerState,
    captureAim,
    captureMovementState,
} from './playerState'
import { initWasm } from '../wasm/client'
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

const DEFAULT_MAP = 'crucible'
const MSG_JOIN_REJECTED = 0x87
const MSG_MATCH = 0x8a
const DEFAULT_SERVER_TICK_MILLIS = 20
const PING_INTERVAL_MS = 1000
const PENDING_INPUT_MAX = 240
const TELEPORT_THRESHOLD_UNITS = 40
const AUTO_OUTFIT: Outfit = { look: null, color: null }
const textDecoder = new TextDecoder()

export type Predictor = (player: Player, input: InputMessage) => void

export interface NetworkHandlers {
    onOpen?(): void
    onClose?(): void
    onJoinRejected?(reason: string): void
    onMatch?(json: string): void
    onRoomState?(room: ServerMessageOf<'room_state'>): void
    onPlayerLeft?(playerId: number): void
    onSnapshot?(snapshot: Snapshot): void
}

export interface ConnectOptions {
    username: string
    url?: string
    outfit?: Outfit
    roomId?: string
    map?: string
    signaling?: Signaling | null
    link?: Link | null
}

export class NetworkClient {
    playback = new Playback()
    username = ''
    playerId!: number | null
    private peerConnection: RTCPeerConnection | null = null
    private controlDataChannel: Channel | null = null
    private gameDataChannel: Channel | null = null
    private handlers: NetworkHandlers = {}
    private localPlayer: Player | null = null
    private predictor: Predictor | null = null
    private outfit = AUTO_OUTFIT
    private serverTickMillis = DEFAULT_SERVER_TICK_MILLIS
    private connected!: boolean
    private inputSeq!: number
    private lastAckedInputSeq!: number
    private pendingInputs!: QueuedInput[]
    private pendingSnapshots!: Snapshot[]
    private lastPingSentAt!: number
    private lastReconciledServerTick!: number
    private lastCorrectionErrorUnits!: number
    private lastCorrectionBlend!: number
    private remotePlayers!: Map<number, Player>
    private _remotePlayerCache!: Player[]
    private _remotePlayersDirty!: boolean

    constructor() {
        this.resetConnectionState()
    }

    setHandlers(handlers: NetworkHandlers) {
        this.handlers = handlers
    }

    setLocalPlayer(player: Player) {
        this.localPlayer = player
    }

    setPredictor(predictor: Predictor) {
        this.predictor = predictor
    }

    isActive() {
        return this.connected
    }

    setServerTickRateHz(tickRateHz: number) {
        const hz = Number(tickRateHz)
        if (!Number.isFinite(hz) || hz <= 0) return
        this.serverTickMillis = 1000 / hz
    }

    getRemotePlayers() {
        if (this._remotePlayersDirty) {
            this._remotePlayerCache = [...this.remotePlayers.values()]
            this._remotePlayersDirty = false
        }
        return this._remotePlayerCache
    }

    getNetStats() {
        return {
            ...this.playback.stats(),
            correctionErrorUnits: this.lastCorrectionErrorUnits,
            correctionBlend: this.lastCorrectionBlend,
            inputSendHz: 1000 / this.serverTickMillis,
            unackedInputs: this.unackedInputs(),
            pendingInputCount: this.pendingInputs.length,
        }
    }

    connect({
        url = getServerUrl(),
        username,
        outfit = AUTO_OUTFIT,
        roomId,
        map = DEFAULT_MAP,
        signaling = null,
        link = null,
    }: ConnectOptions): Promise<void> {
        if (this.connected) return Promise.resolve()
        if (!username) return Promise.reject(new Error('Username required'))
        this.username = username
        this.outfit = outfit

        return initWasm().then(async () => {
            this.resetConnectionState()
            if (link) {
                this.bindChannels(link.control, link.game)
                this.finishOpen(roomId, map)
                return
            }
            try {
                await this.connectWebRtc({ url, roomId, map, signaling })
            } catch (err) {
                this.handleTransportClosed()
                throw err
            }
        })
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

    sendInput(input: InputMessage, ticks: number) {
        if (!this.connected || this.gameDataChannel?.readyState !== 'open' || !ticks) return false
        const batch = inputTicks(this.inputSeq, input, ticks)
        const previous = this.pendingInputs.at(-1)
        if (previous) this.sendGame(encodeInput(previous.seq, previous.input))
        for (const entry of batch) {
            this.inputSeq = entry.seq
            this.pendingInputs.push(entry)
            this.sendGame(encodeInput(entry.seq, entry.input))
        }
        if (this.pendingInputs.length > PENDING_INPUT_MAX) {
            this.pendingInputs.splice(0, this.pendingInputs.length - PENDING_INPUT_MAX)
        }
        return true
    }

    sendMatchCommand(payload: Uint8Array<ArrayBuffer>) {
        if (this.controlDataChannel?.readyState === 'open') this.sendControl(payload)
        else this.sendGame(payload)
    }

    sendControl(payload: Uint8Array<ArrayBuffer>) {
        if (!this.controlDataChannel || this.controlDataChannel.readyState !== 'open') return
        this.controlDataChannel.send(payload)
    }

    sendGame(payload: Uint8Array<ArrayBuffer>) {
        if (!this.gameDataChannel || this.gameDataChannel.readyState !== 'open') return
        this.gameDataChannel.send(payload)
    }

    async connectWebRtc({
        url,
        roomId,
        map,
        signaling,
    }: {
        url: string
        roomId?: string
        map: string
        signaling: Signaling | null
    }) {
        if (typeof RTCPeerConnection === 'undefined') {
            throw new Error('WebRTC not supported by this browser')
        }

        const exchange = signaling
            ? (sdp: string) => signaling.exchange(sdp)
            : (sdp: string) => exchangeWithServer(url, sdp)

        const pc = new RTCPeerConnection(await loadRtcConfig())
        this.peerConnection = pc
        pc.addEventListener('connectionstatechange', () => {
            if (pc !== this.peerConnection) return
            if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
                this.handleTransportClosed()
            }
        })

        const control = this.peerConnection.createDataChannel('control')
        const game = this.peerConnection.createDataChannel('game', {
            ordered: false,
            maxRetransmits: 0,
        })
        control.binaryType = 'arraybuffer'
        game.binaryType = 'arraybuffer'
        this.bindChannels(control, game)

        const channelsOpenPromise = Promise.all([
            waitForDataChannelOpen(control),
            waitForDataChannelOpen(game),
        ])
        channelsOpenPromise.catch(() => {})

        const offer = await this.peerConnection.createOffer()
        await this.peerConnection.setLocalDescription(offer)
        await waitForIceGatheringComplete(this.peerConnection)

        const answerSdp = await exchange(
            this.peerConnection.localDescription?.sdp ?? offer.sdp ?? '',
        )
        await this.peerConnection.setRemoteDescription({ type: 'answer', sdp: answerSdp })

        await channelsOpenPromise
        this.finishOpen(roomId, map)
    }

    bindChannels(control: Channel, game: Channel) {
        this.controlDataChannel = control
        this.gameDataChannel = game

        const onChannelMessage = (event: MessageEvent) => {
            const data =
                event.data instanceof ArrayBuffer ? event.data : new Uint8Array(event.data).buffer
            const kind = new Uint8Array(data)[0]
            if (kind === MSG_JOIN_REJECTED) {
                this.handlers.onJoinRejected?.(decodeReason(data))
                this.handleTransportClosed()
                return
            }
            if (kind === MSG_MATCH) {
                this.handlers.onMatch?.(textDecoder.decode(new Uint8Array(data, 1)))
                return
            }
            const msg = decodeServerMessage(data)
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
        this.lastPingSentAt = -Infinity
        this.lastAckedInputSeq = 0
        this.sendHello()
        this.sendControl(encodeJoinRoom(roomId ?? '', map))
        this.handlers.onOpen?.()
    }

    resetConnectionState() {
        this.connected = false
        this.playerId = null
        this.inputSeq = 0
        this.lastAckedInputSeq = 0
        this.pendingInputs = []
        this.pendingSnapshots = []
        this.lastPingSentAt = -Infinity
        this.lastReconciledServerTick = -1
        this.lastCorrectionErrorUnits = 0
        this.lastCorrectionBlend = 1
        this.remotePlayers = new Map()
        this._remotePlayerCache = []
        this._remotePlayersDirty = true
        this.playback.reset()
    }

    handleTransportClosed() {
        const wasConnected = this.connected
        if (this.controlDataChannel) {
            try {
                this.controlDataChannel.close()
            } catch {}
            this.controlDataChannel = null
        }
        if (this.gameDataChannel) {
            try {
                this.gameDataChannel.close()
            } catch {}
            this.gameDataChannel = null
        }
        if (this.peerConnection) {
            try {
                this.peerConnection.close()
            } catch {}
            this.peerConnection = null
        }
        this.resetConnectionState()
        if (wasConnected) {
            this.handlers.onClose?.()
        }
    }

    handleMessage(msg: ServerMessage) {
        switch (msg.type) {
            case 'welcome':
                this.playerId = msg.player_id
                if (this.localPlayer) {
                    this.localPlayer.id = msg.player_id
                }
                break
            case 'room_state':
                this.setServerTickRateHz(msg.tick_rate)
                this.hydrateRoom(msg)
                this.handlers.onRoomState?.(msg)
                break
            case 'player_joined':
                if (msg.player.id !== this.playerId) {
                    this.upsertRemotePlayer(msg.player)
                }
                break
            case 'player_left':
                this.removeRemotePlayer(msg.player_id)
                this.handlers.onPlayerLeft?.(msg.player_id)
                break
            case 'snapshot':
                this.pendingSnapshots.push(msg)
                break
            case 'pong':
                this.playback.handlePong(msg)
                break
            default:
                break
        }
    }

    hydrateRoom(roomState: ServerMessageOf<'room_state'>) {
        for (const player of roomState.players) {
            if (player.id === this.playerId) {
                if (this.localPlayer && player.state) {
                    applyPlayerState(this.localPlayer, player.state, false)
                    this.localPlayer.prevX = this.localPlayer.x
                    this.localPlayer.prevY = this.localPlayer.y
                }
                continue
            }
            this.upsertRemotePlayer(player)
        }
    }

    flushSnapshots() {
        if (!this.pendingSnapshots.length) return
        // The game channel is unordered, and a newer snapshot makes the client skip older ones.
        this.pendingSnapshots.sort((a, b) => a.tick - b.tick)
        for (const snapshot of this.pendingSnapshots) {
            this.applySnapshot(snapshot)
            this.handlers.onSnapshot?.(snapshot)
        }
        this.pendingSnapshots.length = 0
    }

    upsertRemotePlayer(playerInfo: PlayerInfo) {
        if (!playerInfo.id) return
        if (playerInfo.id === this.playerId) return
        const known = this.remotePlayers.get(playerInfo.id)
        if (known) {
            if (playerInfo.state) {
                applyPlayerState(known, playerInfo.state, true)
            }
            return
        }

        const player = new Player()
        player.id = playerInfo.id
        this.remotePlayers.set(playerInfo.id, player)
        this._remotePlayersDirty = true
        if (playerInfo.state) {
            applyPlayerState(player, playerInfo.state, true)
        }
    }

    removeRemotePlayer(playerId: number) {
        if (this.remotePlayers.delete(playerId)) {
            this._remotePlayersDirty = true
        }
    }

    applySnapshot(snapshot: Snapshot) {
        this.playback.insert(snapshot, this.serverTickMillis)

        const present = new Set(snapshot.players.map((state) => state.id))
        for (const id of [...this.remotePlayers.keys()]) {
            if (!present.has(id)) this.removeRemotePlayer(id)
        }
        for (const state of snapshot.players) {
            if (state.id === this.playerId && this.localPlayer) {
                this.reconcileLocal(state, snapshot.tick)
            } else {
                let player = this.remotePlayers.get(state.id)
                if (!player) {
                    player = new Player()
                    player.id = state.id
                    this.remotePlayers.set(state.id, player)
                    this._remotePlayersDirty = true
                    applyPlayerState(player, state, true)
                }
            }
        }
    }

    reconcileLocal(serverState: PlayerSnapshot, serverTick: number) {
        if (serverTick <= this.lastReconciledServerTick) {
            return
        }
        this.lastReconciledServerTick = serverTick
        const lastSeq = serverState.last_input_seq
        if (lastSeq > this.lastAckedInputSeq) {
            this.lastAckedInputSeq = lastSeq
            this.inputSeq = Math.max(this.inputSeq, lastSeq)
        }

        if (!this.localPlayer) return
        const predictedBefore = captureMovementState(this.localPlayer)
        const savedPrevX = this.localPlayer.prevX
        const savedPrevY = this.localPlayer.prevY
        const aim = captureAim(this.localPlayer)
        applyPlayerState(this.localPlayer, serverState, false)

        if (this.pendingInputs.length) {
            this.pendingInputs = this.pendingInputs.filter((entry) => entry.seq > lastSeq)
        }

        if (!this.predictor) return
        for (const entry of this.pendingInputs) {
            this.predictor(this.localPlayer, entry.input)
        }
        Object.assign(this.localPlayer, aim)

        const correctedAfter = captureMovementState(this.localPlayer)
        const correctionError = Math.hypot(
            correctedAfter.x - predictedBefore.x,
            correctedAfter.y - predictedBefore.y,
        )
        this.lastCorrectionErrorUnits = correctionError
        this.lastCorrectionBlend = 0

        if (correctionError <= this.playback.tuning.reconcileDeadzoneUnits) {
            applyMovementState(this.localPlayer, predictedBefore)
        } else if (correctionError >= TELEPORT_THRESHOLD_UNITS) {
            this.localPlayer.visualCorrectionX = 0
            this.localPlayer.visualCorrectionY = 0
            this.lastCorrectionBlend = 1
            this.localPlayer.prevX = this.localPlayer.x
            this.localPlayer.prevY = this.localPlayer.y
            return
        } else {
            this.localPlayer.visualCorrectionX += predictedBefore.x - correctedAfter.x
            this.localPlayer.visualCorrectionY += predictedBefore.y - correctedAfter.y
            this.lastCorrectionBlend = correctionError / TELEPORT_THRESHOLD_UNITS
        }

        this.localPlayer.prevX = savedPrevX
        this.localPlayer.prevY = savedPrevY
    }

    updateInterpolation(now = performance.now()) {
        this.maybeSendPing(now)
        this.playback.tune(now, {
            unackedInputs: this.unackedInputs(),
            correctionErrorUnits: this.lastCorrectionErrorUnits,
        })
        this.playback.apply(now, this.remotePlayers, this.serverTickMillis)
    }

    unackedInputs() {
        return Math.max(0, this.inputSeq - this.lastAckedInputSeq)
    }

    maybeSendPing(now: number) {
        if (!this.connected) return
        if (now - this.lastPingSentAt < PING_INTERVAL_MS) return
        this.lastPingSentAt = now
        this.sendGame(encodePing(Math.floor(now)))
    }
}

function decodeReason(buffer: ArrayBuffer) {
    const bytes = new Uint8Array(buffer)
    return textDecoder.decode(bytes.subarray(2, 2 + bytes[1]))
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
