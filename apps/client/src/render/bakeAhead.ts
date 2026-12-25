import type { MapArt } from '../themes/bake'

export interface BakeJob {
    themeId: string
    text: string
    tileW: number
    tileH: number
    seed: number
    density: number
    layered: boolean
}

interface PendingBake {
    key: string
    job: BakeJob
    promise: Promise<void>
    resolve(): void
    dropped?: boolean
}

const finished = new Map<string, MapArt>()
let worker: Worker | null = null
let running: PendingBake | null = null
let waiting: PendingBake | null = null
let broken = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined'

// Resolves when the art is ready, or when the caller should bake it on this thread.
export function bakeAhead(job: BakeJob): Promise<void> {
    const key = keyOf(job)
    if (broken || finished.has(key)) return Promise.resolve()
    if (running?.key === key) {
        running.dropped = false
        return running.promise
    }
    if (waiting?.key === key) return waiting.promise
    const next = { key, job } as PendingBake
    next.promise = new Promise((resolve) => (next.resolve = resolve))
    waiting?.resolve()
    waiting = next
    if (!running) startNext()
    return next.promise
}

// Frees every result that is not in the list, now or when the worker delivers it.
export function keepBakes(jobs: BakeJob[]) {
    const wanted = new Set(jobs.map(keyOf))
    for (const [key, art] of finished) {
        if (wanted.has(key)) continue
        finished.delete(key)
        releaseArt(art)
    }
    if (running) running.dropped = !wanted.has(running.key)
}

export function isBaking() {
    return running !== null
}

export function takeBake(job: BakeJob) {
    const key = keyOf(job)
    const art = finished.get(key)
    finished.delete(key)
    return art
}

// Art that leaves the screen waits here, so that going back needs no new bake.
export function returnBake(job: BakeJob, art: MapArt) {
    const key = keyOf(job)
    releaseArt(finished.get(key))
    finished.set(key, art)
}

export function releaseArt(value: unknown) {
    if (!value || typeof value !== 'object') return
    if (typeof ImageBitmap !== 'undefined' && value instanceof ImageBitmap) value.close()
    else if (Array.isArray(value)) value.forEach(releaseArt)
    else if (Object.getPrototypeOf(value) === Object.prototype)
        Object.values(value).forEach(releaseArt)
}

function startNext() {
    running = waiting
    waiting = null
    if (!running) return
    worker ??= startWorker()
    worker.postMessage(running.job)
}

function startWorker() {
    const started = new Worker(new URL('./bakeWorker.ts', import.meta.url), { type: 'module' })
    started.onmessage = ({ data }) => {
        if (data.error !== undefined) return giveUp(data.error)
        if (!running) return
        if (running.dropped) releaseArt(data.art)
        else finished.set(running.key, data.art)
        running.resolve()
        startNext()
    }
    started.onerror = (event) => giveUp(event.message)
    return started
}

function giveUp(reason: string) {
    console.warn(`[map] baking on the main thread: ${reason}`)
    broken = true
    worker?.terminate()
    running?.resolve()
    waiting?.resolve()
    running = waiting = null
}

function keyOf({ themeId, text, seed, density, layered }: BakeJob) {
    return `${themeId}:${seed}:${density}:${layered}:${text}`
}
