const SECURE_URL = 'https://raster-arena.duckdns.org'
const LOCAL_URL = 'http://localhost:3001'

export function getServerUrl() {
    const configured = import.meta.env.VITE_SERVER_URL
    if (configured === '/') return window.location.origin
    if (configured) return configured.replace(/\/$/, '')
    return window.location.protocol === 'https:' ? SECURE_URL : LOCAL_URL
}
