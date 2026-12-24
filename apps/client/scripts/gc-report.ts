import { writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { build, preview } from 'vite'

const { values: options } = parseArgs({
    options: {
        query: { type: 'string', default: 'bots=7&mode=ffa&level=nightmare' },
        seconds: { type: 'string', default: '30' },
        warmup: { type: 'string', default: '12' },
        top: { type: 'string', default: '40' },
        profile: { type: 'string' },
        dist: { type: 'string' },
        port: { type: 'string', default: '4190' },
        idle: { type: 'boolean', default: false },
    },
})

const SAMPLE_BYTES = 2048
const KEYS = ['KeyD', 'KeyW', 'KeyA', 'ArrowUp', 'KeyD', 'ArrowDown', 'KeyA']

interface ProfileNode {
    id: number
    callFrame: { functionName: string; url: string; lineNumber: number }
    selfSize: number
    children: ProfileNode[]
}

interface TraceEvent {
    name: string
    cat: string
    dur?: number
    ts: number
    tid: number
    pid: number
    args?: { usedHeapSizeBefore?: number; usedHeapSizeAfter?: number; type?: string }
}

const { chromium } = createRequire(import.meta.url)('playwright')
const outDir = options.dist ?? resolve('node_modules/.gc-dist')
if (!options.dist)
    await build({ logLevel: 'warn', build: { outDir, emptyOutDir: true, minify: false } })
const server = await preview({
    logLevel: 'warn',
    build: { outDir },
    preview: { port: Number(options.port) },
})
const base = server.resolvedUrls!.local[0]
const browser = await chromium.launch({
    args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--enable-precise-memory-info',
        '--autoplay-policy=no-user-gesture-required',
    ],
})
const [sampled, traced] = await Promise.all([sampleAllocations(), traceCollections()])
console.log(options.query)
printCollections(traced)
printAllocations(sampled)
await browser.close()
await server.close()
process.exit(0)

async function openMatch() {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.on('pageerror', (error: Error) => console.error('page error', error.message))
    await page.addInitScript(skipDrawing)
    await page.goto(`${base}?${options.query}`)
    await page.waitForSelector('#loader', { state: 'detached' })
    await page.waitForTimeout(500)
    if (!options.idle) {
        await page.keyboard.press('Enter')
        void playAlong(page)
    }
    await page.waitForTimeout(Number(options.warmup) * 1000)
    return page
}

async function sampleAllocations() {
    const page = await openMatch()
    const devtools = await page.context().newCDPSession(page)
    const start = await countFrames(page)
    await devtools.send('HeapProfiler.startSampling', {
        samplingInterval: SAMPLE_BYTES,
        includeObjectsCollectedByMajorGC: true,
        includeObjectsCollectedByMinorGC: true,
    })
    await page.waitForTimeout(Number(options.seconds) * 1000)
    const { profile } = await devtools.send('HeapProfiler.stopSampling')
    if (options.profile) await writeFile(options.profile, JSON.stringify(profile))
    return { head: profile.head as ProfileNode, frames: (await countFrames(page)) - start }
}

async function traceCollections() {
    const page = await openMatch()
    const start = await countFrames(page)
    const events: TraceEvent[] = []
    const devtools = await browser.newBrowserCDPSession()
    devtools.on('Tracing.dataCollected', ({ value }: { value: TraceEvent[] }) =>
        events.push(...value),
    )
    await page.evaluate(() => (window.__intervals = []))
    await devtools.send('Tracing.start', {
        transferMode: 'ReportEvents',
        traceConfig: {
            includedCategories: ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc'],
        },
    })
    await page.waitForTimeout(Number(options.seconds) * 1000)
    const frames = (await countFrames(page)) - start
    const work: number[] = await page.evaluate(() => window.__intervals)
    const done = new Promise((resolve) => devtools.once('Tracing.tracingComplete', resolve))
    await devtools.send('Tracing.end')
    await done
    const marker = await page.evaluate(() => performance.memory!.usedJSHeapSize)
    return { events, frames, work, heap: marker }
}

function printCollections({
    events,
    frames,
    work,
    heap,
}: Awaited<ReturnType<typeof traceCollections>>) {
    const pids = new Map<number, TraceEvent[]>()
    for (const e of events) {
        if (e.name !== 'MinorGC' && e.name !== 'MajorGC') continue
        const key = e.pid * 1e6 + e.tid
        pids.set(key, [...(pids.get(key) ?? []), e])
    }
    for (const list of pids.values()) {
        list.sort((a, b) => a.ts - b.ts)
        let allocated = 0
        for (let i = 1; i < list.length; i++)
            allocated += Math.max(
                0,
                (list[i].args?.usedHeapSizeBefore ?? 0) -
                    (list[i - 1].args?.usedHeapSizeAfter ?? 0),
            )
        const span = (list.at(-1)!.ts - list[0].ts) / 1e6
        for (const kind of ['MinorGC', 'MajorGC']) {
            const durations = list
                .filter((e) => e.name === kind)
                .map((e) => (e.dur ?? 0) / 1000)
                .sort((a, b) => a - b)
            if (!durations.length) continue
            const total = durations.reduce((a, b) => a + b, 0)
            console.log(
                `thread ${list[0].pid}/${list[0].tid} ${kind}: ${durations.length} times, total ${total.toFixed(1)} ms, median ${durations[durations.length >> 1].toFixed(2)}, worst ${durations.at(-1)!.toFixed(2)} ms`,
            )
        }
        if (span > 0)
            console.log(
                `  allocates ${(allocated / 1024 / span).toFixed(0)} KB/s over ${span.toFixed(0)} s`,
            )
    }
    work.sort((a, b) => a - b)
    const at = (q: number) => work[Math.floor((work.length - 1) * q)]?.toFixed(2)
    console.log(
        `${frames} frames, script ms p50 ${at(0.5)} p99 ${at(0.99)} p99.9 ${at(0.999)} max ${at(1)}, heap ${(heap / 2 ** 20).toFixed(1)} MB`,
    )
}

function printAllocations({ head, frames }: Awaited<ReturnType<typeof sampleAllocations>>) {
    const self = new Map<string, number>()
    const owners = new Map<string, number>()
    let total = 0
    const visit = (node: ProfileNode, owner: string) => {
        const { functionName, url, lineNumber } = node.callFrame
        const file =
            url
                .split('/')
                .pop()
                ?.replace(/-.*\.js/, '') ?? ''
        const name = `${functionName || '(anonymous)'} ${file}:${lineNumber + 1}`
        const nextOwner = file && file !== 'pixi' ? name : owner
        total += node.selfSize
        add(self, name, node.selfSize)
        add(owners, nextOwner, node.selfSize)
        for (const child of node.children) visit(child, nextOwner)
    }
    visit(head, '(browser)')
    console.log(`allocated ${(total / frames).toFixed(0)} bytes per frame over ${frames} frames`)
    printRows('by our function, with the Pixi and built-in calls it makes', owners, frames)
    printRows('by function', self, frames)
}

function printRows(title: string, sizes: Map<string, number>, frames: number) {
    console.log(title)
    const rows = [...sizes].sort((a, b) => b[1] - a[1]).slice(0, Number(options.top))
    for (const [name, bytes] of rows)
        console.log(`${(bytes / frames).toFixed(0).padStart(8)} B  ${name}`)
}

function add(sizes: Map<string, number>, name: string, bytes: number) {
    sizes.set(name, (sizes.get(name) ?? 0) + bytes)
}

function countFrames(page: { evaluate<T>(fn: () => T): Promise<T> }) {
    return page.evaluate(() => window.__frames)
}

async function playAlong(page: {
    keyboard: { down(key: string): Promise<void>; up(key: string): Promise<void> }
    waitForTimeout(ms: number): Promise<void>
}) {
    try {
        await page.keyboard.down('Space')
        for (let i = 0; ; i++) {
            const key = KEYS[i % KEYS.length]
            await page.keyboard.down(key)
            await page.waitForTimeout(450)
            await page.keyboard.up(key)
        }
    } catch {}
}

function skipDrawing() {
    const gl = WebGL2RenderingContext.prototype
    for (const name of [
        'drawElements',
        'drawArrays',
        'drawElementsInstanced',
        'drawArraysInstanced',
    ])
        (gl as unknown as Record<string, () => void>)[name] = () => {}
    window.__frames = 0
    window.__intervals = []
    let lastFrame = 0
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) =>
        raf((ts) => {
            const from = performance.now()
            fn(ts)
            const took = performance.now() - from
            const fresh = ts !== lastFrame
            lastFrame = ts
            if (fresh) window.__frames++
            if (fresh) window.__intervals.push(took)
            else window.__intervals[window.__intervals.length - 1] += took
        })
}

declare global {
    interface Window {
        __frames: number
        __intervals: number[]
    }
}
