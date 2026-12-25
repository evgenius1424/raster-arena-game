import { siteOrigin } from '../../core/site'
import type { Transport } from '../transport'
import { createLocalSignaling, type Signaling } from './signaling'

const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
const CODE_LENGTH = 6

export interface RoomParams {
    role: 'host' | 'guest' | 'member'
    via: Transport
    code: string
    mapName: string
    mode: string
    timeLimitS: number
    fragLimit: number
}

export function readRoomParams(search = location.search): RoomParams | null {
    const params = new URLSearchParams(search)
    const hostCode = params.get('host')
    const code = hostCode || params.get('join')
    if (!code) return null
    const via = hostCode ? 'p2p' : params.get('via') === 'server' ? 'server' : 'p2p'
    return {
        role: hostCode ? 'host' : via === 'server' ? 'member' : 'guest',
        via,
        code,
        mapName: params.get('mapfile') ?? 'crucible',
        mode: onlineMode(params.get('mode')),
        timeLimitS: Math.max(0, Math.floor(Number(params.get('time')) || 0)),
        fragLimit: Math.max(0, Math.floor(Number(params.get('frags')) || 0)),
    }
}

export function newRoomCode() {
    const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))
    return [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

export function inviteLink(code: string, via: Transport = 'p2p', origin = siteOrigin()) {
    return via === 'server' ? `${origin}/?join=${code}&via=server` : `${origin}/?join=${code}`
}

export function hasOnlineSignaling() {
    return !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
}

export async function openSignaling(code: string): Promise<Signaling> {
    if (!hasOnlineSignaling()) return createLocalSignaling(code)
    const { createSupabaseSignaling } = await import('./supabaseSignaling')
    return createSupabaseSignaling(code, {
        url: import.meta.env.VITE_SUPABASE_URL,
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    })
}

function onlineMode(mode: string | null) {
    return !mode || mode === 'practice' ? 'ffa' : mode
}
