import { hashString } from '../core/random'
import { Bot } from '../bot/bot'
import { BotManager } from '../bot/manager'
import { getNavGraph, preloadNavGraph } from '../bot/nav/graph'
import { Map } from '../game/map'
import { Match } from '../game/match'
import { Physics } from '../game/physics'
import { Player } from '../game/player'
import { Projectiles } from '../game/projectiles'
import { createSim } from '../game/sim'
import { createSimEvents } from '../app/simEvents'
import { Render, frameTimings } from '../render'
import { renderer, stage, theme } from '../render/app'
import { createMapGrid } from '../render/map'
import { listThemes } from '../themes'
import { getView } from '../render/camera'
import { setClock } from '../render/clock'
import { fxStats, initFxTextures, particleCount } from '../render/fx'
import { quality } from '../render/quality'
import { seedVisualRandom } from '../render/random'
import { SCENARIOS, type BenchScene, type Scenario } from './scenarios'
import {
    countVisible,
    createGlProbe,
    describeGpu,
    heapBytes,
    settledHeap,
    type GlProbe,
} from './probe'
import { countOver, round, summarize } from './stats'
import type { Remote } from '../render/sprites'

const FRAME_MS = 1000 / 60
const WARMUP_FRAMES = 60
const FRAME_SLACK_MS = 2
const PHASES = ['players', 'effects', 'camera', 'hud', 'draw', 'gpuWait'] as const

type Phase = (typeof PHASES)[number]
type FailedBench = { scenario: string; error: string }
type Bakes = Awaited<ReturnType<typeof measureBakes>>

export type BenchResult = Awaited<ReturnType<typeof measure>> & { bakes?: Bakes; error?: undefined }

interface PlayControls {
    speed: number
    paused: boolean
    steps: number
    skip(frames: number): Promise<void>
}

declare global {
    interface Window {
        __bench?: PlayControls
        __benchResult?: BenchResult | FailedBench
    }
}

const params = new URLSearchParams(location.search)
const scenarioId = params.get('bench') ?? ''
const seedText = params.get('seed') ?? '1'
const view = params.get('view') === '1'
const frameLimit = Number(params.get('frames')) || 0
const sampleCount = Number(params.get('samples')) || 0

let time = 1000
setClock(() => time)

if (Object.hasOwn(SCENARIOS, scenarioId)) {
    try {
        await start(SCENARIOS[scenarioId])
    } catch (error) {
        finish({
            scenario: scenarioId,
            error: error instanceof Error ? (error.stack ?? String(error)) : String(error),
        })
    }
} else {
    const known = Object.keys(SCENARIOS).join(', ')
    finish({ scenario: scenarioId, error: `Unknown scenario. Use one of: ${known}` })
}

async function start(scenario: Scenario) {
    const probe = createGlProbe(renderer.gl)
    const ctx = await createScene(scenario)
    if (view) {
        Render.setHudVisible(params.get('hud') !== '0')
        return play(ctx, scenario)
    }

    for (let i = 0; i < WARMUP_FRAMES; i++) {
        await nextFrame()
        step(ctx)
        probe.waitForGpu()
    }
    const result: BenchResult = await measure(ctx, scenario, probe)
    if (scenarioId === 'churn') result.bakes = await measureBakes()
    finish(result)
}

async function createScene(scenario: Scenario) {
    const seed = hashString(seedText)
    seedVisualRandom(seed ^ 0x5f3759df)
    initFxTextures()
    await Map.loadFromQuery()
    await preloadNavGraph(params.get('mapfile') ?? 'crucible')
    await document.fonts?.ready
    Physics.setMap(Map.getText())
    const sim = createSim({ seed })
    Match.init(sim, params.get('mode') ?? 'practice')
    sim.takeReset()

    const ctx: BenchScene = {
        seed,
        sim,
        scenario,
        memo: {},
        players: [] as Player[],
        remotes: [] as Remote[],
        autopilot: null as Bot | null,
        mapStartedAt: 0,
        mapReadyMs: [],
        heapMarks: {},
        loadMap: (name) => loadMap(ctx, name),
        markHeap: async (name) => (ctx.heapMarks[name] = await settledHeap()),
    } as Partial<BenchScene> as BenchScene
    if (scenario.bots) addBots(ctx, scenario.bots)
    else addActors(ctx, scenario.actors ?? 0)
    Match.dress(ctx.players)
    ctx.events = createSimEvents({
        getPlayers: () => ctx.players,
        localPlayer: ctx.players[0],
        onDamage: (victim, attacker) => BotManager.notifyDamage(victim, attacker),
    })
    Render.initSprites(ctx.players[0])
    renderMap(ctx)
    return ctx
}

function addActors(ctx: BenchScene, count: number) {
    for (let i = 0; i < count; i++) {
        const player = new Player()
        Match.register(player, { name: `P${i + 1}`, local: i === 0 })
        ctx.players.push(player)
    }
    ctx.remotes = ctx.players.slice(1).map((player) => ({ player }))
    spreadOut(ctx)
}

function addBots(ctx: BenchScene, count: number) {
    const local = new Player()
    ctx.autopilot = new Bot({ level: 'veteran', player: local, seed: ctx.seed })
    Match.register(local, { name: 'P1', local: true })
    BotManager.init(local)
    for (let i = 1; i < count; i++) BotManager.spawnBot({ level: 'veteran', seed: ctx.seed + i })
    ctx.players = BotManager.getAllPlayers()
    ctx.remotes = BotManager.getBots()
}

function spreadOut({ sim, players }: BenchScene) {
    const nodes = getNavGraph().nodes.filter((node) => !node.crouch)
    players.forEach((player, i) => {
        const node = nodes[Math.floor(((i + 0.5) / players.length) * nodes.length)]
        sim.place(player, node.x, node.y)
    })
}

async function loadMap(ctx: BenchScene, name: string) {
    await Map.loadFromName(name)
    await preloadNavGraph(name)
    Physics.setMap(Map.getText())
    Projectiles.clear()
    renderMap(ctx)
    ctx.sim.loadMap()
    ctx.sim.takeReset()
    spreadOut(ctx)
}

function renderMap(ctx: BenchScene) {
    ctx.mapStartedAt = performance.now()
    Render.renderMap()
}

function step(ctx: BenchScene) {
    time += FRAME_MS
    for (const p of ctx.players) p.prevAimAngle = p.aimAngle
    if (ctx.scenario.pose) ctx.scenario.pose(ctx, (ctx.memo.frame = (ctx.memo.frame ?? -1) + 1))
    else {
        const ticks = Physics.consumeTicks(time)
        for (let i = 0; i < ticks; i++) tick(ctx)
    }
    Render.renderGame(ctx.players[0], ctx.remotes)
}

function tick(ctx: BenchScene) {
    if (ctx.autopilot) {
        BotManager.update()
        ctx.autopilot.update(ctx.players)
    }
    ctx.scenario.tick?.(ctx)
    ctx.sim.step()
    ctx.events.read(ctx.sim.rows)
    Projectiles.stepLocal()
    Match.advance(Physics.getTickMs())
}

async function measure(ctx: BenchScene, scenario: Scenario, probe: GlProbe) {
    const frames = frameLimit || scenario.frames
    const stride = sampleEvery(scenario, frames)
    const measured = Math.ceil(frames / stride)
    const samples = {
        frame: [] as number[],
        interval: [] as number[],
        ...(Object.fromEntries(PHASES.map((phase) => [phase, []])) as unknown as Record<
            Phase,
            number[]
        >),
    }
    const totals = { particles: 0, drawCalls: 0, sprites: 0, textureBinds: 0, textureUploads: 0 }
    const peaks = { particles: 0, drawCalls: 0, sprites: 0 }
    const heapBefore = await settledHeap()
    const texturesBefore = managedTextures()
    const emittedBefore = fxStats.emitted
    const droppedBefore = fxStats.dropped
    let last = 0
    let allocated = 0
    let mapDrawn: boolean | undefined = false
    let mapStartedAt = ctx.mapStartedAt

    for (let frame = 0; frame < frames; frame++) {
        if (frame % stride) {
            await withoutDrawing(async () => step(ctx))
            last = 0
            continue
        }
        const paused = await scenario.beforeFrame?.(ctx, frame)
        if (paused) last = 0
        const at = await nextFrame()
        if (mapDrawn) ctx.mapReadyMs.push(round(performance.now() - ctx.mapStartedAt, 1))
        mapDrawn = paused && ctx.mapStartedAt !== mapStartedAt
        mapStartedAt = ctx.mapStartedAt
        if (last) samples.interval.push(at - last)
        last = at

        probe.reset()
        const heapStart = heapBytes()
        step(ctx)
        const drawn = performance.now()
        probe.waitForGpu()
        const wait = performance.now() - drawn
        allocated += Math.max(0, heapBytes() - heapStart)

        let total = wait
        for (const phase of PHASES) {
            const ms = phase === 'gpuWait' ? wait : frameTimings[phase]
            samples[phase].push(ms)
            if (phase !== 'gpuWait') total += ms
        }
        samples.frame.push(total)

        const particles = particleCount()
        const sprites = countVisible(stage)
        totals.particles += particles
        totals.drawCalls += probe.counts.draws
        totals.sprites += sprites
        totals.textureBinds += probe.counts.binds
        totals.textureUploads += probe.counts.uploads
        peaks.particles = Math.max(peaks.particles, particles)
        peaks.drawCalls = Math.max(peaks.drawCalls, probe.counts.draws)
        peaks.sprites = Math.max(peaks.sprites, sprites)
    }

    const heapAfter = await settledHeap()
    return {
        scenario: scenarioId,
        seed: seedText,
        environment: environment(),
        frames,
        measuredFrames: measured,
        simulatedSeconds: round((frames * FRAME_MS) / 1000, 1),
        counters: {
            particlePeak: peaks.particles,
            particleTotal: totals.particles,
            particlesEmitted: fxStats.emitted - emittedBefore,
            particlesDropped: fxStats.dropped - droppedBefore,
            drawCallPeak: peaks.drawCalls,
            drawCallTotal: totals.drawCalls,
            spritePeak: peaks.sprites,
            spriteTotal: totals.sprites,
        },
        perFrame: {
            drawCalls: round(totals.drawCalls / measured, 1),
            textureBinds: round(totals.textureBinds / measured, 1),
            textureUploads: round(totals.textureUploads / measured, 2),
            allocatedKB: round(allocated / 1024 / measured, 1),
        },
        frameMs: summarize(samples.frame),
        phaseMs: Object.fromEntries(PHASES.map((phase) => [phase, summarize(samples[phase])])),
        intervalMs: summarize(samples.interval),
        longFrames: {
            over16_7: countOver(samples.frame, 16.7),
            over8_3: countOver(samples.frame, 8.3),
        },
        mapReadyMs: ctx.mapReadyMs.length ? summarize(ctx.mapReadyMs) : null,
        heap: {
            before: heapBefore,
            after: heapAfter,
            ...ctx.heapMarks,
        },
        gpuTextures: { before: texturesBefore, after: managedTextures() },
    }
}

// Scenarios that change maps on set frames need every frame.
function sampleEvery(scenario: Scenario, frames: number) {
    if (!sampleCount || scenario.beforeFrame) return 1
    return Math.max(1, Math.floor(frames / sampleCount))
}

function environment() {
    return {
        ...describeGpu(renderer.gl),
        userAgent: navigator.userAgent,
        build: import.meta.env.DEV ? 'development' : 'production',
        viewport: `${innerWidth}x${innerHeight}`,
        devicePixelRatio,
        resolution: renderer.resolution,
        density: getView().density,
        theme: theme.id,
        map: params.get('mapfile') ?? 'crucible',
        quality: quality.profile,
        fx: { ...quality.fx },
        fineTimer: crossOriginIsolated,
    }
}

function managedTextures() {
    // Pixi keeps a null slot for every texture it has freed.
    return renderer.texture.managedTextures.filter(Boolean).length
}

function play(ctx: BenchScene, scenario: Scenario) {
    let last = performance.now()
    let owed = 0
    let frame = 0
    const next = async () => {
        await scenario.beforeFrame?.(ctx, frame++)
        step(ctx)
    }
    const controls: PlayControls = {
        speed: 1,
        paused: params.get('paused') === '1',
        steps: 0,
        async skip(frames) {
            await withoutDrawing(async () => {
                for (let i = 1; i < frames; i++) await next()
            })
            await next()
        },
    }
    window.__bench = controls
    const loop = async (at: number) => {
        owed = controls.paused ? 0 : Math.min(FRAME_MS, owed + (at - last) * controls.speed)
        last = at
        if (controls.steps > 0 || owed >= FRAME_MS - FRAME_SLACK_MS) {
            if (controls.steps > 0) controls.steps--
            else owed = 0
            await next()
        }
        requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
}

async function withoutDrawing(work: () => Promise<void>) {
    const { render } = renderer
    renderer.render = () => {}
    try {
        await work()
    } finally {
        renderer.render = render
    }
}

function finish(result: BenchResult | FailedBench) {
    window.__benchResult = result
    document.body.dataset.bench = result.error ? 'error' : 'done'
    const text = JSON.stringify(result, null, 4)
    console.info(text)
    const out = document.createElement('pre')
    out.textContent = text
    out.style.cssText =
        'position:fixed;inset:0;margin:0;padding:16px;overflow:auto;z-index:50;cursor:auto;user-select:text;background:#0b0d14e6;color:#e6ecf7;font:12px/1.4 monospace'
    document.body.append(out)
}

function nextFrame() {
    return new Promise<number>((resolve) => requestAnimationFrame(resolve))
}

async function measureBakes() {
    const density = getView().density
    const seed = hashString(seedText)
    const bakes = []
    for (const map of ['crucible', 'spire']) {
        if (!(await Map.loadFromName(map))) throw new Error('Missing map ' + map)
        for (const pack of listThemes()) {
            const samples: number[] = []
            let textureBytes = 0
            for (let i = 0; i < 21; i++) {
                const grid = createMapGrid()
                const start = performance.now()
                const canvas = pack.bakeMap(grid, seed, density)
                const elapsed = performance.now() - start
                if (i) samples.push(elapsed)
                textureBytes = canvas.width * canvas.height * 4
                canvas.width = 0
            }
            bakes.push({
                map,
                theme: pack.id,
                density,
                textureBytes,
                samples: samples.length,
                bakeMs: summarize(samples),
            })
        }
    }
    return bakes
}
