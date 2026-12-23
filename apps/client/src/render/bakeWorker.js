import { getTheme } from '../themes'
import { bakeMapArt, createGrid } from '../themes/bake'
import { drawMapThumb, drawThemeThumb } from '../ui/menu/thumbArt'

self.onmessage = async ({ data }) => {
    try {
        if (data.thumb) await sendThumb(data)
        else sendArena(data)
    } catch (error) {
        self.postMessage({ error: String(error) })
    }
}

function sendArena({ themeId, text, tileW, tileH, seed, density, layered }) {
    const grid = createGrid(text, tileW, tileH)
    const bitmaps = new Map()
    const art = toBitmaps(bakeMapArt(getTheme(themeId), grid, seed, density, layered), bitmaps)
    self.postMessage({ art }, [...bitmaps.values()])
}

async function sendThumb({ key, thumb: { kind, args } }) {
    const canvas = kind === 'map' ? drawMapThumb(...args) : drawThemeThumb(...args)
    const blob = await canvas.convertToBlob({ type: 'image/webp', quality: 0.9 })
    self.postMessage({ key, blob })
}

function toBitmaps(value, bitmaps) {
    if (value instanceof OffscreenCanvas) {
        if (!bitmaps.has(value)) bitmaps.set(value, value.transferToImageBitmap())
        return bitmaps.get(value)
    }
    if (Array.isArray(value)) return value.map((item) => toBitmaps(item, bitmaps))
    if (value === null || typeof value !== 'object') return value
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, toBitmaps(item, bitmaps)]),
    )
}
