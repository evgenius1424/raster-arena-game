import { getBackendHttpBaseUrl } from './wsEndpoint'

export const SERVER_MAX_PING_MS = 150
export const TRANSPORTS = ['auto', 'server', 'p2p']

const PROBE_TIMEOUT_MS = 1500
const PROBE_SAMPLES = 3
const PREF_KEY = 'ra-transport'

let cachedProbe = null
let settledProbe = null

export function chooseTransport(probe, preference = 'auto') {
    const serverUsable = !!probe?.reachable && !!probe.open
    if (preference === 'p2p') return 'p2p'
    if (preference === 'server') return serverUsable ? 'server' : 'p2p'
    return serverUsable && probe.pingMs <= SERVER_MAX_PING_MS ? 'server' : 'p2p'
}

export function probeServer({ force = false, baseUrl = getBackendHttpBaseUrl() } = {}) {
    if (!cachedProbe || force) cachedProbe = runProbe(baseUrl)
    return cachedProbe
}

export function lastProbe() {
    return settledProbe
}

export function transportPreference() {
    const saved = localStorage.getItem(PREF_KEY)
    return TRANSPORTS.includes(saved) ? saved : 'auto'
}

export function saveTransportPreference(value) {
    if (TRANSPORTS.includes(value)) localStorage.setItem(PREF_KEY, value)
}

async function runProbe(baseUrl) {
    const samples = []
    let health = null
    for (let i = 0; i < PROBE_SAMPLES; i++) {
        const started = performance.now()
        const body = await fetchHealth(baseUrl)
        if (!body) break
        health = body
        samples.push(performance.now() - started)
    }
    const result = health
        ? {
              reachable: true,
              open: health.open !== false,
              pingMs: Math.round(Math.min(...samples)),
              players: health.players ?? 0,
              maxPlayers: health.maxPlayers ?? 8,
          }
        : { reachable: false, open: false, pingMs: null, players: 0, maxPlayers: 0 }
    settledProbe = result
    return result
}

async function fetchHealth(baseUrl) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS)
    try {
        const res = await fetch(`${baseUrl}/health`, {
            signal: controller.signal,
            cache: 'no-store',
        })
        if (!res.ok) return null
        return await res.json()
    } catch {
        return null
    } finally {
        clearTimeout(timer)
    }
}
