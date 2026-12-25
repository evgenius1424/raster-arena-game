import { siteOrigin } from '../core/site'
const DEFAULT_ICE_SERVERS: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302'] }]
const ICE_ENDPOINT = '/api/turn'
const ICE_REFRESH_MS = 4 * 60 * 60 * 1000
const ICE_GATHER_TIMEOUT_MS = 3000

let iceServersPromise: Promise<RTCIceServer[]> | null = null
let iceServersFetchedAt = 0

export interface Channel {
    readonly readyState: RTCDataChannelState
    readonly bufferedAmount?: number
    send(bytes: Uint8Array<ArrayBuffer>): void
    close(): void
    addEventListener(type: 'message', listener: (event: MessageEvent) => void): void
    addEventListener(type: 'close', listener: () => void): void
}

export interface Link {
    control: Channel
    game: Channel
}

export function loadIceServers() {
    if (!iceServersPromise || performance.now() - iceServersFetchedAt > ICE_REFRESH_MS) {
        iceServersFetchedAt = performance.now()
        iceServersPromise = fetchIceServers()
    }
    return iceServersPromise
}

export async function loadRtcConfig(): Promise<RTCConfiguration> {
    const iceServers = await loadIceServers()
    const forceRelay = new URLSearchParams(globalThis.location?.search ?? '').get('relay') === '1'
    return forceRelay ? { iceServers, iceTransportPolicy: 'relay' } : { iceServers }
}

export async function connectionRoute(peerConnection: RTCPeerConnection | null) {
    if (!peerConnection) return null
    const stats = await peerConnection.getStats()
    let pair: RTCIceCandidatePairStats | undefined
    stats.forEach((report) => {
        if (report.type === 'transport' && report.selectedCandidatePairId) {
            pair = stats.get(report.selectedCandidatePairId)
        }
    })
    if (!pair) {
        stats.forEach((report) => {
            if (
                report.type === 'candidate-pair' &&
                report.state === 'succeeded' &&
                report.nominated
            )
                pair = report
        })
    }
    if (!pair) return null
    const { localCandidateId, remoteCandidateId } = pair as RTCIceCandidatePairStats
    const local = stats.get(localCandidateId)
    const remote = stats.get(remoteCandidateId)
    if (local?.candidateType === 'relay' || remote?.candidateType === 'relay') return 'relayed'
    return 'direct'
}

async function fetchIceServers(): Promise<RTCIceServer[]> {
    try {
        const response = await fetch(siteOrigin() + ICE_ENDPOINT, { cache: 'no-store' })
        if (!response.ok) return DEFAULT_ICE_SERVERS
        const body = await response.json()
        return Array.isArray(body?.iceServers) && body.iceServers.length > 0
            ? body.iceServers
            : DEFAULT_ICE_SERVERS
    } catch {
        return DEFAULT_ICE_SERVERS
    }
}

export function waitForIceGatheringComplete(
    peerConnection: RTCPeerConnection,
    timeoutMs = ICE_GATHER_TIMEOUT_MS,
): Promise<void> {
    if (peerConnection.iceGatheringState === 'complete') {
        return Promise.resolve()
    }
    return new Promise((resolve) => {
        const done = () => {
            clearTimeout(timeout)
            peerConnection.removeEventListener('icegatheringstatechange', onChange)
            resolve()
        }
        const onChange = () => {
            if (peerConnection.iceGatheringState === 'complete') done()
        }
        const timeout = setTimeout(done, timeoutMs)
        peerConnection.addEventListener('icegatheringstatechange', onChange)
    })
}

export function waitForDataChannelOpen(dataChannel: RTCDataChannel): Promise<void> {
    if (dataChannel.readyState === 'open') {
        return Promise.resolve()
    }
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('RTC datachannel open timeout')), 15000)
        dataChannel.addEventListener(
            'open',
            () => {
                clearTimeout(timeout)
                resolve()
            },
            { once: true },
        )
        dataChannel.addEventListener(
            'close',
            () => {
                clearTimeout(timeout)
                reject(new Error('RTC datachannel closed before open'))
            },
            { once: true },
        )
        dataChannel.addEventListener(
            'error',
            () => {
                clearTimeout(timeout)
                reject(new Error('RTC datachannel error before open'))
            },
            { once: true },
        )
    })
}
