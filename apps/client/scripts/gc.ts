import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { parseArgs } from 'node:util'
import { build, preview } from 'vite'
import { chromium, installedBrowser } from './browser'

const SAMPLE_BYTES = 2048
const KEYS = ['KeyD', 'KeyW', 'KeyA', 'ArrowUp', 'KeyD', 'ArrowDown', 'KeyA']
const VIEWPORT = { width: 1280, height: 720 }
const STEADY_ARGS = [
    '--js-flags=--trace-gc-nvp',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
]
const SOFTWARE_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const COLLECTION = /\[(\d+:\w+)\S*\]\s+(\d+) ms: GC: (\{.*\})/
// V8 writes its log in blocks of 4 KB, so these push out the lines of the measured time.
const FLUSHES = 4

const { values: options } = parseArgs({
    allowNegative: true,
    options: {
        hardware: { type: 'boolean', default: process.platform === 'darwin' },
        channel: { type: 'string' },
        query: { type: 'string', default: 'bots=7&mode=ffa&level=nightmare' },
        seconds: { type: 'string', default: '20' },
        warmup: { type: 'string', default: '8' },
        limit: { type: 'string' },
        top: { type: 'string', default: '25' },
        profile: { type: 'string' },
        dist: { type: 'string' },
        port: { type: 'string', default: '4190' },
    },
})

interface Page {
    keyboard: {
        press(key: string): Promise<void>
        down(key: string): Promise<void>
        up(key: string): Promise<void>
    }
    waitForTimeout(ms: number): Promise<void>
    evaluate<T>(fn: () => T): Promise<T>
}

interface ProfileNode {
    callFrame: { functionName: string; url: string; lineNumber: number }
    selfSize: number
    children: ProfileNode[]
}

interface Frames {
    gaps: number[]
    work: number[]
}

interface Collection {
    thread: string
    at: number
    kind: string
    ms: number
}

const outDir = options.dist ?? resolve('node_modules/.gc-dist')
if (!options.dist)
    await build({ logLevel: 'warn', build: { outDir, emptyOutDir: true, minify: false } })
const server = await preview({
    logLevel: 'warn',
    build: { outDir },
    preview: { port: Number(options.port) },
})
const url = `${server.resolvedUrls!.local[0]}?${options.query}`
const seconds = Number(options.seconds)

console.log(options.query)
const [frames, allocations] = options.hardware
    ? [await inMatch(measureFrames), await inMatch(sampleAllocations)]
    : await Promise.all([inMatch(measureFrames), inMatch(sampleAllocations)])
printFrames(frames)
const bytes = printAllocations(allocations)
await server.close()
if (options.limit && bytes > Number(options.limit)) {
    console.error(`more than the limit of ${options.limit} bytes per frame`)
    process.exit(1)
}
process.exit(0)

async function inMatch<T>(measure: (page: any, collections: Collection[]) => Promise<T>) {
    const collections: Collection[] = []
    const host = await chromium.launchServer({
        ...installedBrowser(options.channel),
        headless: !options.hardware,
        args: [...STEADY_ARGS, ...(options.hardware ? [] : SOFTWARE_ARGS)],
    })
    for (const output of [host.process().stdout, host.process().stderr])
        createInterface(output!).on('line', (line) => {
            const [, thread, at, details] = COLLECTION.exec(line) ?? []
            if (!thread) return
            const { gc: kind, pause: ms } = JSON.parse(details)
            collections.push({ thread, at: Number(at), kind, ms })
        })
    const browser = await chromium.connect(host.wsEndpoint())
    const page = await browser.newPage({ viewport: VIEWPORT })
    page.on('pageerror', (error: Error) => console.error('page error', error.message))
    await page.addInitScript(countFrames)
    if (!options.hardware) await page.addInitScript(skipSlowSoftware)
    await page.goto(url)
    await page.waitForSelector('#loader', { state: 'detached' })
    await page.waitForTimeout(500)
    await page.evaluate(() => (window.__frames = { gaps: [], work: [] }))
    await page.keyboard.press('Enter')
    void playAlong(page)
    await page.waitForTimeout(Number(options.warmup) * 1000)
    const result = await measure(page, collections)
    await host.close()
    return result
}

async function measureFrames(page: any, collections: Collection[]) {
    const start: Frames = await page.evaluate(() => window.__frames)
    const from: number = await page.evaluate(() => {
        window.__frames = { gaps: [], work: [] }
        return performance.now()
    })
    await page.waitForTimeout(seconds * 1000)
    const frames: Frames = await page.evaluate(() => window.__frames)
    const devtools = await page.context().newCDPSession(page)
    for (let i = 0; i < FLUSHES; i++) await devtools.send('HeapProfiler.collectGarbage')
    await page.waitForTimeout(500)
    const main = collections[0]?.thread
    const measured = collections.filter(({ at }) => at >= from && at < from + seconds * 1000)
    return { main, collections: measured, start, frames }
}

async function sampleAllocations(page: any) {
    const devtools = await page.context().newCDPSession(page)
    const frames = () => page.evaluate(() => window.__frames.work.length)
    const start = await frames()
    await devtools.send('HeapProfiler.startSampling', {
        samplingInterval: SAMPLE_BYTES,
        includeObjectsCollectedByMajorGC: true,
        includeObjectsCollectedByMinorGC: true,
    })
    await page.waitForTimeout(seconds * 1000)
    const { profile } = await devtools.send('HeapProfiler.stopSampling')
    if (options.profile) await writeFile(options.profile, JSON.stringify(profile))
    return { head: profile.head as ProfileNode, frames: (await frames()) - start }
}

function printFrames({
    main,
    collections,
    start,
    frames,
}: Awaited<ReturnType<typeof measureFrames>>) {
    printTimes(`first ${options.warmup} s`, start)
    printTimes(`next ${options.seconds} s`, frames)
    for (const [kind, name] of [
        ['s', 'minor'],
        ['mc', 'major'],
    ]) {
        const own = collections.filter((c) => c.thread === main && c.kind === kind)
        const others = collections.filter((c) => c.thread !== main && c.kind === kind)
        console.log(
            `${name} collections: ${pauses(own)} on the main thread, ${pauses(others)} in workers`,
        )
    }
}

function printTimes(name: string, { gaps, work }: Frames) {
    const refresh = quantile(gaps, 0.5)
    const late = gaps.filter((gap) => gap > refresh * 1.5).length
    const times = [0.5, 0.99, 0.999, 1].map((at) => quantile(work, at).toFixed(1)).join(' / ')
    console.log(
        `${name}: ${work.length} frames, ${late} late, longest gap ${Math.max(...gaps).toFixed(1)} ms, script p50 / p99 / p99.9 / max ${times} ms`,
    )
}

function pauses(list: Collection[]) {
    if (!list.length) return 'none'
    const total = list.reduce((sum, { ms }) => sum + ms, 0)
    return `${list.length} (${total.toFixed(1)} ms, worst ${Math.max(...list.map(({ ms }) => ms)).toFixed(2)})`
}

function printAllocations({ head, frames }: Awaited<ReturnType<typeof sampleAllocations>>) {
    const owners = new Map<string, number>()
    let total = 0
    const visit = (node: ProfileNode, owner: string) => {
        const { functionName, url, lineNumber } = node.callFrame
        const file = url
            .split('/')
            .pop()!
            .replace(/-.*\.js/, '')
        const next =
            file && file !== 'pixi'
                ? `${functionName || '(anonymous)'} ${file}:${lineNumber + 1}`
                : owner
        total += node.selfSize
        owners.set(next, (owners.get(next) ?? 0) + node.selfSize)
        for (const child of node.children) visit(child, next)
    }
    visit(head, '(browser)')
    console.log(`${(total / frames).toFixed(0)} bytes per frame, by our function:`)
    const rows = [...owners].sort((a, b) => b[1] - a[1]).slice(0, Number(options.top))
    for (const [name, size] of rows)
        console.log(`${(size / frames).toFixed(0).padStart(8)}  ${name}`)
    return total / frames
}

function quantile(values: number[], at: number) {
    return values.toSorted((a, b) => a - b)[Math.floor((values.length - 1) * at)] ?? 0
}

async function playAlong(page: Page) {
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

function countFrames() {
    window.__frames = { gaps: [], work: [] }
    let last = 0
    const request = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (run) =>
        request((time) => {
            const from = performance.now()
            run(time)
            const took = performance.now() - from
            const { gaps, work } = window.__frames
            if (time === last && work.length) {
                work[work.length - 1] += took
                return
            }
            gaps.push(last ? time - last : 0)
            work.push(took)
            last = time
        })
}

// Without a GPU, drawing takes most of a frame, and a captured mouse makes the browser copy the canvas.
function skipSlowSoftware() {
    Element.prototype.requestPointerLock = () => Promise.resolve()
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, () => void>
    for (const name of [
        'drawElements',
        'drawArrays',
        'drawElementsInstanced',
        'drawArraysInstanced',
    ])
        gl[name] = () => {}
}

declare global {
    interface Window {
        __frames: Frames
    }
}
