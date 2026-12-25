import { siteOrigin } from '../core/site'

const SECURE_URL = 'https://raster-arena.duckdns.org'
const LOCAL_URL = 'http://localhost:3001'

export function getServerUrl() {
    const configured = import.meta.env.VITE_SERVER_URL
    if (configured === '/') return siteOrigin()
    if (configured) return configured.replace(/\/$/, '')
    return siteOrigin().startsWith('https:') ? SECURE_URL : LOCAL_URL
}
