import { refresh } from './store'
import { drawLookThumb, drawMapThumb, drawThemeThumb } from './thumbArt'

type Job = { kind: keyof typeof PAINTERS; args: string[] }
type Request = { key: string; thumb: Job }

export const BLANK_THUMB =
    'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

const PAINTERS = { look: drawLookThumb, map: drawMapThumb, theme: drawThemeThumb } as const
const cache = new Map<string, string>()
// The browser drops a decoded picture that nothing holds, and the row would flash when it opens.
const decoded: HTMLImageElement[] = []
const waiting: Request[] = []
let running: string | null = null
let worker: Worker | null = null
let broken = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined'

export function canPaintAhead() {
    return !broken
}

export function mapThumb(mapId: string, themeId: string) {
    return painted({ kind: 'map', args: [mapId, themeId] })
}

export function themeThumb(themeId: string) {
    return painted({ kind: 'theme', args: [themeId] })
}

export function lookThumb(look: number, skin: string, themeId: string) {
    return painted({ kind: 'look', args: [String(look), skin, themeId] })
}

function painted(job: Job) {
    const key = [job.kind, ...job.args].join(':')
    if (broken) return cached(key, () => paint(job))
    const hit = cache.get(key)
    if (hit) return hit
    if (key !== running) {
        const at = waiting.findIndex((request) => request.key === key)
        if (at >= 0) waiting.splice(at, 1)
        waiting.push({ key, thumb: job })
        if (!running) paintNext()
    }
    return BLANK_THUMB
}

// The latest request first: it is the one on screen.
function paintNext() {
    const next = waiting.pop()
    running = next?.key ?? null
    if (!next) return
    worker ??= startWorker()
    worker.postMessage(next)
}

function paint({ kind, args }: Job) {
    return (PAINTERS[kind] as (...args: string[]) => HTMLCanvasElement)(...args)
}

function startWorker() {
    const started = new Worker(new URL('../../render/bakeWorker.ts', import.meta.url), {
        type: 'module',
    })
    started.onmessage = async ({ data: { key, blob, error } }) => {
        if (error) return paintHere()
        paintNext()
        const image = new Image()
        image.src = URL.createObjectURL(blob)
        await image.decode().catch(() => {})
        decoded.push(image)
        cache.set(key, image.src)
        refresh()
    }
    started.onerror = paintHere
    return started
}

function paintHere() {
    broken = true
    worker?.terminate()
    waiting.length = 0
    refresh()
}

function cached(key: string, draw: () => HTMLCanvasElement) {
    const hit = cache.get(key)
    if (hit) return hit
    const url = draw().toDataURL('image/webp', 0.9)
    cache.set(key, url)
    return url
}
