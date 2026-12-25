import { getServerUrl } from './serverUrl'
import { localStore } from '../core/storage'
import { initWasm } from '../wasm/client'
import { protocolVersion } from './protocol'

export const SERVER_MAX_PING_MS = 150
export const TRANSPORTS = ['auto', 'server', 'p2p'] as const

export type TransportPreference = (typeof TRANSPORTS)[number]
export type Transport = Exclude<TransportPreference, 'auto'>

export interface Probe {
    reachable: boolean
    pingMs: number | null
    players: number
    maxPlayers: number
}

type Health = Partial<Pick<Probe, 'players' | 'maxPlayers'> & { protocol: number }>

const PROBE_TIMEOUT_MS = 1500
const PROBE_SAMPLES = 3
const PREF_KEY = 'ra-transport'

let cachedProbe: Promise<Probe> | null = null
let settledProbe: Probe | null = null

export function chooseTransport(
    probe: Pick<Probe, 'reachable' | 'pingMs'> | null,
    preference: TransportPreference = 'auto',
): Transport {
    const serverUsable = !!probe?.reachable
    if (preference === 'p2p') return 'p2p'
    if (preference === 'server') return serverUsable ? 'server' : 'p2p'
    return serverUsable && probe.pingMs! <= SERVER_MAX_PING_MS ? 'server' : 'p2p'
}

export function probeServer({ force = false, baseUrl = getServerUrl() } = {}) {
    if (!cachedProbe || force) cachedProbe = runProbe(baseUrl)
    return cachedProbe
}

export function lastProbe() {
    return settledProbe
}

export function transportPreference() {
    const saved = localStore.getItem(PREF_KEY)
    return TRANSPORTS.find((transport) => transport === saved) ?? 'auto'
}

export function saveTransportPreference(value: TransportPreference) {
    localStore.setItem(PREF_KEY, value)
}

async function runProbe(baseUrl: string) {
    const samples: number[] = []
    let health: Health | null = null
    for (let i = 0; i < PROBE_SAMPLES; i++) {
        const started = performance.now()
        const body = await fetchHealth(baseUrl)
        if (!body) break
        health = body
        samples.push(performance.now() - started)
    }
    const result: Probe =
        health && (await speaksOurProtocol(health))
            ? {
                  reachable: true,
                  pingMs: Math.round(Math.min(...samples)),
                  players: health.players ?? 0,
                  maxPlayers: health.maxPlayers ?? 8,
              }
            : { reachable: false, pingMs: null, players: 0, maxPlayers: 0 }
    settledProbe = result
    return result
}

async function speaksOurProtocol({ protocol }: Health) {
    if (protocol === undefined) return true
    await initWasm()
    return protocol === protocolVersion()
}

async function fetchHealth(baseUrl: string): Promise<Health | null> {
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
