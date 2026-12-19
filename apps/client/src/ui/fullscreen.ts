type KeyboardLock = { lock(keys?: string[]): Promise<void>; unlock(): void }

export const FULLSCREEN_KEY = 'f'

export function isFullscreen() {
    return !!document.fullscreenElement
}

export async function toggleFullscreen() {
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
    document.addEventListener('fullscreenchange', () => {
        if (!isFullscreen()) keyboard()?.unlock()
        onChange()
    })
}

function keyboard() {
    return (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard ?? null
}
