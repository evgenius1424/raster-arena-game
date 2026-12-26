import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import os from 'node:os'
import { dirname, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { build, preview } from 'vite'
import type { BenchResult } from '../src/bench/main'
import type { HeapSize } from '../src/bench/probe'

const SCENARIOS = ['empty', 'moving', 'firing', 'projectiles', 'explosions', 'combat', 'churn']
const QUICK_SAMPLES = '150'
const RUN_TIMEOUT_MS = 600000
const SOFTWARE_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const STEADY_ARGS = [
    '--enable-precise-memory-info',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
]
const ISOLATION_HEADERS = {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
}

const { values: options } = parseArgs({
    options: {
        hardware: { type: 'boolean', default: false },
        channel: { type: 'string' },
        scenarios: { type: 'string', default: SCENARIOS.join(',') },
        seed: { type: 'string', default: '1' },
        runs: { type: 'string' },
        quick: { type: 'boolean', default: false },
        query: { type: 'string', default: '' },
        width: { type: 'string' },
        height: { type: 'string' },
        dpr: { type: 'string' },
        out: { type: 'string' },
        compare: { type: 'string' },
        note: { type: 'string', default: '' },
    },
})

interface ScenarioRuns {
    countersMatch: boolean | null
    runs: BenchResult[]
}

interface DevtoolsSession {
    send(method: string): Promise<Record<string, number>>
}

interface Report {
    label: string
    machine: { cpu?: string }
    results: Record<string, ScenarioRuns | undefined>
}

const runsEach = Number(options.runs ?? (options.quick ? 1 : 2))
const { chromium } = loadPlaywright()
const server = process.env.BENCH_URL ? null : await serveBuild()
const base = process.env.BENCH_URL ?? server!.resolvedUrls!.local[0]
const browser = await chromium.launch({
    channel: options.channel,
    headless: !options.hardware,
    args: [...STEADY_ARGS, ...(options.hardware ? [] : SOFTWARE_ARGS)],
})
const results: Record<string, ScenarioRuns> = {}
let failed = false

try {
    for (const scenario of options.scenarios.split(',')) {
        const runs: BenchResult[] = []
        for (let i = 0; i < runsEach; i++) runs.push(await runScenario(scenario))
        const expected = JSON.stringify(runs[0].counters)
        const matches = runs.every((run) => JSON.stringify(run.counters) === expected)
        if (!matches) {
            failed = true
            for (const run of runs) console.error(scenario, 'counters', run.counters)
        }
        results[scenario] = { countersMatch: runs.length > 1 ? matches : null, runs }
        report(scenario, runs, matches)
    }
} finally {
    await browser.close()
    await server?.close()
}

if (options.out) await save(options.out)
if (options.compare) await compare(options.compare)
process.exit(failed ? 1 : 0)

async function serveBuild() {
    const outDir = resolve('node_modules/.bench-dist')
    await build({ logLevel: 'warn', build: { outDir, emptyOutDir: true } })
    return preview({
        logLevel: 'warn',
        build: { outDir },
        preview: { port: 4180, headers: ISOLATION_HEADERS },
    })
}

async function runScenario(scenario: string): Promise<BenchResult> {
    const page = await browser.newPage({
        viewport: {
            width: Number(options.width ?? (options.hardware ? 1440 : 1280)),
            height: Number(options.height ?? (options.hardware ? 900 : 720)),
        },
        deviceScaleFactor: Number(options.dpr ?? (options.hardware ? 2 : 1)),
    })
    const devtools = await page.context().newCDPSession(page)
    await page.exposeFunction('__settledHeap', () => settledHeap(devtools))
    const errors: string[] = []
    page.on('pageerror', (error: Error) => errors.push(String(error)))
    const query = new URLSearchParams(options.query)
    query.set('bench', scenario)
    query.set('seed', options.seed)
    if (options.quick) query.set('samples', QUICK_SAMPLES)
    await page.goto(`${base}?${query}`)
    await page.waitForSelector('body[data-bench]', { timeout: RUN_TIMEOUT_MS })
    const result = await page.evaluate(() => window.__benchResult)
    await page.close()
    if (result.error || errors.length) throw new Error([result.error, ...errors].join('\n'))
    if (options.hardware && result.environment.rendering !== 'hardware')
        throw new Error(`Expected a GPU, got ${result.environment.renderer}`)
    return result
}

async function settledHeap(devtools: DevtoolsSession): Promise<HeapSize> {
    for (let i = 0; i < 2; i++) {
        await devtools.send('HeapProfiler.collectGarbage')
        await new Promise((done) => setTimeout(done, 300))
    }
    const { usedSize, backingStorageSize = 0 } = await devtools.send('Runtime.getHeapUsage')
    return {
        totalMB: megabytes(usedSize + backingStorageSize),
        objectsMB: megabytes(usedSize),
        buffersMB: megabytes(backingStorageSize),
    }
}

function megabytes(bytes: number) {
    return Math.round((bytes / 2 ** 20) * 100) / 100
}

function report(scenario: string, runs: BenchResult[], matches: boolean | null) {
    for (const run of runs) {
        const { frameMs, longFrames, counters, perFrame, heap } = run
        console.log(
            `${scenario.padEnd(12)} ${run.environment.rendering} · frame ms p50 ${frameMs.p50} p95 ${frameMs.p95} p99 ${frameMs.p99} max ${frameMs.max} · >8.3 ${longFrames.over8_3} >16.7 ${longFrames.over16_7} · draws ${perFrame.drawCalls} · particles ${counters.particlePeak} · heap ${heap.before!.totalMB} → ${heap.after!.totalMB} MB`,
        )
    }
    if (runs.length > 1)
        console.log(`${scenario.padEnd(12)} counters ${matches ? 'match' : 'DIFFER'}`)
    const { afterFirstMapChange, afterBothMaps, after20MoreMapChanges: last } = runs[0].heap
    if (!last) return
    const change = (from?: HeapSize | null) =>
        `${((last.totalMB / from!.totalMB - 1) * 100).toFixed(1)}%`
    console.log(
        `${scenario.padEnd(12)} heap after 20 more map changes ${change(afterFirstMapChange)} vs the first, ${change(afterBothMaps)} vs both maps loaded`,
    )
}

async function save(path: string) {
    const rendering = Object.values(results)[0].runs[0].environment.rendering
    const data = {
        label: rendering === 'software' ? 'software rendering' : 'hardware rendering',
        measuredAt: new Date().toISOString(),
        machine: {
            cpu: os.cpus()[0]?.model,
            memoryGB: Math.round(os.totalmem() / 2 ** 30),
            os: `${os.type()} ${os.release()}`,
            browser: browser.version(),
        },
        note: options.note,
        results,
    }
    await mkdir(dirname(resolve(path)), { recursive: true })
    await writeFile(path, `${JSON.stringify(data, null, 4)}\n`)
    console.log(`wrote ${path}`)
}

async function compare(path: string) {
    const before: Report = JSON.parse(await readFile(path, 'utf8'))
    console.log(`\nagainst ${path} (${before.label}, ${before.machine.cpu})`)
    for (const [scenario, { runs }] of Object.entries(results)) {
        const old = before.results[scenario]?.runs[0]
        if (!old) continue
        const now = runs[0]
        const cells = [
            ['p50', old.frameMs.p50, now.frameMs.p50],
            ['p99', old.frameMs.p99, now.frameMs.p99],
            ['draws', old.perFrame.drawCalls, now.perFrame.drawCalls],
            ['particles', old.counters.particlePeak, now.counters.particlePeak],
            ['sprites', old.counters.spritePeak, now.counters.spritePeak],
        ]
        const text = cells.map(([name, a, b]) => `${name} ${a} → ${b}`).join(' · ')
        console.log(`${scenario.padEnd(12)} ${text}`)
    }
}

function loadPlaywright() {
    try {
        return createRequire(import.meta.url)('playwright')
    } catch {
        console.error(
            'Playwright is missing: npm i -D playwright && npx playwright install chromium',
        )
        process.exit(1)
    }
}
