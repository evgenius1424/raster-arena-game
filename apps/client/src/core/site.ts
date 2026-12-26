export const SITE = 'https://raster-arena.vercel.app'

export function siteOrigin() {
    return location.protocol.startsWith('http') ? location.origin : SITE
}
