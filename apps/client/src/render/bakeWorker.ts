import { initWasm } from '../wasm/client'
import { getTheme } from '../themes'
import { bakeMapArt, createGrid } from '../themes/bake'
import { drawLookThumb, drawMapThumb, drawThemeThumb } from '../ui/menu/thumbArt'
import type { BakeJob } from './bakeAhead'

interface ThumbJob {
    key: string
    thumb: ThumbRequest
}

type ThumbRequest =
    | { kind: 'look'; args: Parameters<typeof drawLookThumb> }
    | { kind: 'map'; args: Parameters<typeof drawMapThumb> }
    | { kind: 'theme'; args: Parameters<typeof drawThemeThumb> }

type BakeRequest = ThumbJob | BakeJob

self.onmessage = async ({ data }: MessageEvent<BakeRequest>) => {
    try {
        await initWasm()
        if ('thumb' in data) await sendThumb(data)
        else sendArena(data)
    } catch (error) {
        self.postMessage({ error: String(error) })
    }
}

function sendArena({ themeId, text, tileW, tileH, seed, density, layered }: BakeJob) {
    const grid = createGrid(text, tileW, tileH)
    const bitmaps = new Map<OffscreenCanvas, ImageBitmap>()
    const art = toBitmaps(bakeMapArt(getTheme(themeId), grid, seed, density, layered), bitmaps)
    self.postMessage({ art }, { transfer: [...bitmaps.values()] })
}

async function sendThumb({ key, thumb }: ThumbJob) {
    const canvas = drawThumb(thumb)
    const blob = await (canvas as unknown as OffscreenCanvas).convertToBlob({
        type: 'image/webp',
        quality: 0.9,
    })
    self.postMessage({ key, blob })
}

function drawThumb(thumb: ThumbRequest) {
    if (thumb.kind === 'look') return drawLookThumb(...thumb.args)
    return thumb.kind === 'map' ? drawMapThumb(...thumb.args) : drawThemeThumb(...thumb.args)
}

function toBitmaps(value: unknown, bitmaps: Map<OffscreenCanvas, ImageBitmap>): unknown {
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
