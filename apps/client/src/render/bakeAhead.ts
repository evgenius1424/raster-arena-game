const finished = new Map()
let worker = null
let running = null
let waiting = null
let broken = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined'

// Resolves when the art is ready, or when the caller should bake it on this thread.
export function bakeAhead(job) {
    const key = keyOf(job)
    if (broken || finished.has(key)) return Promise.resolve()
    if (running?.key === key) {
        running.dropped = false
        return running.promise
    }
    if (waiting?.key === key) return waiting.promise
    const next = { key, job }
    next.promise = new Promise((resolve) => (next.resolve = resolve))
    waiting?.resolve()
    waiting = next
    if (!running) startNext()
    return next.promise
}

// Frees every result that is not in the list, now or when the worker delivers it.
export function keepBakes(jobs) {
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

export function takeBake(job) {
    const key = keyOf(job)
    const art = finished.get(key)
    finished.delete(key)
    return art
}

export function releaseArt(value) {
    if (value === null || typeof value !== 'object') return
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
    const started = new Worker(new URL('./bakeWorker.js', import.meta.url), { type: 'module' })
    started.onmessage = ({ data }) => {
        if (data.error) return giveUp(data.error)
        if (running.dropped) releaseArt(data.art)
        else finished.set(running.key, data.art)
        running.resolve()
        startNext()
    }
    started.onerror = (event) => giveUp(event.message)
    return started
}

function giveUp(reason) {
    console.warn(`[map] baking on the main thread: ${reason}`)
    broken = true
    worker.terminate()
    running?.resolve()
    waiting?.resolve()
    running = waiting = null
}

function keyOf({ themeId, text, seed, density, layered }) {
    return `${themeId}:${seed}:${density}:${layered}:${text}`
}
