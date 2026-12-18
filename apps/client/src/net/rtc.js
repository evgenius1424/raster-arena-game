const DEFAULT_ICE_SERVERS = [{ urls: ['stun:stun.l.google.com:19302'] }]
const ICE_ENDPOINT = '/api/turn'
const ICE_REFRESH_MS = 4 * 60 * 60 * 1000
const ICE_GATHER_TIMEOUT_MS = 3000

let iceServersPromise = null
let iceServersFetchedAt = 0

export function loadIceServers() {
    const configured = globalThis?.__NFK_ICE_SERVERS__
    if (Array.isArray(configured) && configured.length > 0) return Promise.resolve(configured)
    if (!iceServersPromise || performance.now() - iceServersFetchedAt > ICE_REFRESH_MS) {
        iceServersFetchedAt = performance.now()
        iceServersPromise = fetchIceServers()
    }
    return iceServersPromise
}

export async function loadRtcConfig() {
    const iceServers = await loadIceServers()
    const forceRelay = new URLSearchParams(globalThis.location?.search ?? '').get('relay') === '1'
    return forceRelay ? { iceServers, iceTransportPolicy: 'relay' } : { iceServers }
}

export async function connectionRoute(peerConnection) {
    if (!peerConnection) return null
    const stats = await peerConnection.getStats()
    let pair = null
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
    const local = stats.get(pair.localCandidateId)
    const remote = stats.get(pair.remoteCandidateId)
    if (local?.candidateType === 'relay' || remote?.candidateType === 'relay') return 'relayed'
    return 'direct'
}

async function fetchIceServers() {
    try {
        const response = await fetch(ICE_ENDPOINT, { cache: 'no-store' })
        if (!response.ok) return DEFAULT_ICE_SERVERS
        const body = await response.json()
        return Array.isArray(body?.iceServers) && body.iceServers.length > 0
            ? body.iceServers
            : DEFAULT_ICE_SERVERS
    } catch {
        return DEFAULT_ICE_SERVERS
    }
}

export function waitForIceGatheringComplete(peerConnection, timeoutMs = ICE_GATHER_TIMEOUT_MS) {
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

export function waitForDataChannelOpen(dataChannel) {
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
