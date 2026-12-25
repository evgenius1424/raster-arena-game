type KeyboardLock = { lock(keys?: string[]): Promise<void>; unlock(): void }
type Desktop = { isFullscreen(): boolean; toggleFullscreen(): void }

declare global {
    interface Window {
        desktop?: Desktop
    }
}

export const FULLSCREEN_KEY = 'KeyF'

export function isFullscreen() {
    return window.desktop?.isFullscreen() ?? !!document.fullscreenElement
}

export async function toggleFullscreen() {
    if (window.desktop) return window.desktop.toggleFullscreen()
    if (isFullscreen()) {
        keyboard()?.unlock()
        await document.exitFullscreen().catch(() => {})
        return
    }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
    await keyboard()
        ?.lock(['Escape'])
        .catch(() => {})
}

export function watchFullscreen(onChange: () => void) {
    window.addEventListener('desktopfullscreen', onChange)
    document.addEventListener('fullscreenchange', () => {
        if (!isFullscreen()) keyboard()?.unlock()
        onChange()
    })
}

function keyboard() {
    return (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard ?? null
}
