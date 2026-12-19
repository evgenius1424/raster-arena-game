import { createLocalSignaling } from './signaling'

const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
const CODE_LENGTH = 6
const NAME_KEY = 'ra-name'

export function readRoomParams(search = location.search) {
    const params = new URLSearchParams(search)
    const hostCode = params.get('host')
    const joinCode = params.get('join')
    if (!hostCode && !joinCode) return null
    const via = hostCode ? 'p2p' : params.get('via') === 'server' ? 'server' : 'p2p'
    return {
        role: hostCode ? 'host' : via === 'server' ? 'member' : 'guest',
        via,
        code: hostCode || joinCode,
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

export function inviteLink(code, via = 'p2p', origin = location.origin) {
    return via === 'server' ? `${origin}/?join=${code}&via=server` : `${origin}/?join=${code}`
}

export function playerName() {
    const fromUrl = new URLSearchParams(location.search).get('name')
    if (fromUrl) return fromUrl.slice(0, 24)
    const saved = localStorage.getItem(NAME_KEY)
    if (saved) return saved
    const generated = `player-${newRoomCode().slice(0, 4)}`
    localStorage.setItem(NAME_KEY, generated)
    return generated
}

export function savePlayerName(name) {
    const trimmed = name.trim().slice(0, 24)
    if (trimmed) localStorage.setItem(NAME_KEY, trimmed)
}

export function hasOnlineSignaling() {
    return !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
}

export async function openSignaling(code) {
    if (!hasOnlineSignaling()) return createLocalSignaling(code)
    const { createSupabaseSignaling } = await import('./supabaseSignaling')
    return createSupabaseSignaling(code, {
        url: import.meta.env.VITE_SUPABASE_URL,
        anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    })
}

function onlineMode(mode) {
    return !mode || mode === 'practice' ? 'ffa' : mode
}
