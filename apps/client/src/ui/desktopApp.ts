import { isTouch } from './device'

const DOWNLOAD =
    'https://github.com/evgenius1424/raster-arena-game/releases/latest/download/Raster-Arena.dmg'

export const canDownloadApp =
    !window.desktop && !isTouch && navigator.userAgent.includes('Macintosh')

export function downloadApp() {
    location.href = DOWNLOAD
}
