import type { SoundId, ThemePack } from '../themes/types'
import { BUSES, SOUND_META, type Bus } from './catalog'
import { harmonySeconds, mixScore, pitchScore, transposition } from './harmony'
import { impulseResponse } from './reverb'
import { CENTRED, PathField, place, type Placement, type Point, type SoundGrid } from './spatial'
import { SAMPLE_RATE, biquadStatic, renderPreset } from './synth'

export interface PlayOptions {
    at?: Point | (() => Point | null)
    centred?: boolean
    owner?: number | string
    rate?: number
    gain?: number
    delay?: number
}

interface EngineOptions {
    flat?: boolean
}

export type Engine = ReturnType<typeof createEngine>

const MAX_VOICES = 32
const MAX_LOOPS = 16
const DEFAULT_LIMIT = 6
const DEFAULT_VARY = 0.03
const DEDUPE_SECONDS = 0.04
const INAUDIBLE = 0.004
const FAR_FROM = 14
const SMOOTH = 0.03
const STEAL_FADE = 0.02
const LOOP_FADE_IN = 0.05
const LOOP_FADE_OUT = 0.12
const DUCK_HOLD = 0.3
const PRERENDER_DELAY_MS = 700
const RECORDINGS_URL = '/sounds/'
const FAR_CUTOFF = 1500
const OPEN_CUTOFF = 22000
const FAR_BOOST = 1.15

interface Live {
    id: SoundId
    source: AudioBufferSourceNode
    gain: GainNode
    filter: BiquadFilterNode
    panner: StereoPannerNode
    send: GainNode
    level: number
    score: number
    protect: boolean
    started: number
    follow: (() => Point | null) | null
    centred: boolean
    scored: boolean
    ended: boolean
}

export function createEngine(initialTheme: ThemePack, options: EngineOptions = {}) {
    let theme = initialTheme
    const state = {
        ctx: null as AudioContext | null,
        master: null as GainNode | null,
        masterFilter: null as BiquadFilterNode | null,
        buses: new Map<Bus, GainNode>(),
        reverb: null as ConvolverNode | null,
        wet: null as GainNode | null,
        listener: { x: 0, y: 0 } as Point,
        grid: null as SoundGrid | null,
        field: null as PathField | null,
        samples: new Map<string, Float32Array>(),
        buffers: new Map<string, AudioBuffer>(),
        recordings: new Map<string, Float32Array>(),
        voices: [] as Live[],
        loops: new Map<string, Live & { touched: boolean }>(),
        rounds: new Map<SoundId, number>(),
        recent: new Map<string, number>(),
        volume: 0.7,
    }

    return {
        unlock,
        setTheme,
        get context() {
            return state.ctx
        },
        get running() {
            return state.ctx?.state === 'running'
        },
        setVolume,
        setListener,
        setGrid,
        play,
        loop,
        sweep,
        stopLoop,
        stopAll,
        update,
        duck,
        samples: samplesFor,
        placementOf,
        prerender,
        voiceCount: () => state.voices.length + state.loops.size,
    }

    function unlock() {
        preferPlayback()
        if (!state.ctx) build()
        const ctx = state.ctx!
        if (ctx.state !== 'running') void ctx.resume()
        primeOutput(ctx)
    }

    function followVisibility() {
        if (document.hidden) {
            stopAll()
            void state.ctx?.suspend()
            return
        }
        // The first frame back replays every queued online event, so sound waits until it is done.
        requestAnimationFrame(() => {
            if (!document.hidden) void state.ctx?.resume()
        })
    }

    function build() {
        const Context =
            window.AudioContext ??
            (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext!
        const ctx = new Context({ latencyHint: 'interactive' })
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -10
        limiter.knee.value = 8
        limiter.ratio.value = 12
        limiter.attack.value = 0.002
        limiter.release.value = 0.15
        const masterFilter = ctx.createBiquadFilter()
        masterFilter.type = 'lowpass'
        masterFilter.frequency.value = OPEN_CUTOFF
        const master = ctx.createGain()
        master.gain.value = state.volume
        master.connect(masterFilter).connect(limiter).connect(ctx.destination)
        for (const [bus, level] of Object.entries(BUSES) as [Bus, number][]) {
            const g = ctx.createGain()
            g.gain.value = level
            g.connect(master)
            state.buses.set(bus, g)
        }
        const reverb = ctx.createConvolver()
        reverb.normalize = false
        const wet = ctx.createGain()
        reverb.connect(wet).connect(master)
        state.ctx = ctx
        state.master = master
        state.masterFilter = masterFilter
        state.reverb = reverb
        state.wet = wet
        document.addEventListener('visibilitychange', followVisibility)
        tuneRoom()
        loadRecordings()
    }

    function setTheme(next: ThemePack) {
        if (next === theme) return
        theme = next
        stopAll()
        state.samples.clear()
        state.buffers.clear()
        window.setTimeout(prerender, PRERENDER_DELAY_MS)
        if (!state.ctx) return
        tuneRoom()
        loadRecordings()
    }

    function tuneRoom() {
        const { ctx, reverb, wet } = state
        if (!ctx || !reverb || !wet) return
        const ir = impulseResponse(theme.room, ctx.sampleRate)
        const buffer = ctx.createBuffer(2, ir[0]!.length, ctx.sampleRate)
        ir.forEach((ch, i) => buffer.copyToChannel(ch as Float32Array<ArrayBuffer>, i))
        reverb.buffer = buffer
        wet.gain.value = options.flat ? 0 : theme.room.level
    }

    function loadRecordings() {
        const paths = new Set(Object.values(theme.sound).flatMap((p) => p.samples ?? []))
        for (const notes of Object.values(theme.harmony?.instruments ?? {}))
            for (const [, path] of notes) paths.add(path)
        if (!paths.size) return
        if (typeof OfflineAudioContext === 'undefined') return
        const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE)
        for (const path of paths) {
            if (state.recordings.has(path)) continue
            fetch(`${RECORDINGS_URL}${path}`)
                .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
                .then((bytes) => decoder.decodeAudioData(bytes))
                .then((decoded) => state.recordings.set(path, toMono(decoded)))
                .catch(() => {})
        }
    }

    function setVolume(value: number) {
        state.volume = value
        if (state.master)
            state.master.gain.setTargetAtTime(value, state.master.context.currentTime, 0.008)
    }

    function setListener(point: Point) {
        state.listener = { x: point.x, y: point.y }
        state.field?.update(state.listener)
    }

    function setGrid(grid: SoundGrid | null) {
        state.grid = grid
        state.field = grid ? new PathField(grid) : null
        state.field?.update(state.listener)
    }

    function play(id: SoundId, opts: PlayOptions = {}) {
        const { ctx } = state
        if (!ctx || ctx.state !== 'running') return null
        const meta = SOUND_META[id]
        const now = ctx.currentTime
        const centred = opts.centred || meta.centred || !opts.at
        const at = centred ? null : resolve(opts.at)
        const origin =
            opts.owner ?? (at ? `cell:${Math.floor(at.x / 32)},${Math.floor(at.y / 32)}` : 'local')
        const dedupeKey = `${id}:${origin}`
        if (now - (state.recent.get(dedupeKey) ?? -1) < DEDUPE_SECONDS) return null
        const placement = centred ? CENTRED : placementOf(at, meta.reach)
        if (!placement) return null
        const level = opts.gain ?? 1
        const score = placement.gain * level * meta.priority
        if (placement.gain * level < INAUDIBLE) return null
        if (!makeRoom(id, score, meta.protect ?? false)) return null
        if (state.recent.size >= 128) {
            for (const [key, time] of state.recent)
                if (now - time >= DEDUPE_SECONDS) state.recent.delete(key)
        }
        state.recent.set(dedupeKey, now)

        const far = !!meta.far && placement.distance > FAR_FROM
        const round = nextRound(id)
        const starts = now + (opts.delay ?? 0)
        const scored = scoredBuffer(id, starts, round, far, opts.rate)
        const buffer = scored ?? bufferFor(id, round % Math.max(1, meta.variants), far)
        const rate = scored ? 1 : pitchedRate(id, starts, opts.rate)
        const live = voice(id, buffer, placement, level, rate, false)
        live.score = score
        live.protect = meta.protect ?? false
        live.centred = centred
        live.follow = typeof opts.at === 'function' ? opts.at : at ? constant(at) : null
        state.voices.push(live)
        live.source.onended = () => release(live)
        live.source.start(starts)
        if (meta.duck) duck(meta.duck * placement.gain)
        return live
    }

    function loop(key: string, id: SoundId, opts: PlayOptions = {}) {
        const { ctx } = state
        if (!ctx || ctx.state !== 'running') return
        const existing = state.loops.get(key)
        const scored = existing?.scored ? null : scoredBuffer(id, 0, 0, false)
        if (existing && scored) stopLoop(key)
        else if (existing) {
            existing.touched = true
            if (opts.at)
                existing.follow = typeof opts.at === 'function' ? opts.at : constant(opts.at)
            if (opts.gain !== undefined) existing.level = opts.gain
            return
        }

        const meta = SOUND_META[id]
        const centred = opts.centred || meta.centred || !opts.at
        const placement = centred ? CENTRED : placementOf(resolve(opts.at), meta.reach)
        if (!placement || placement.gain * (opts.gain ?? 1) < INAUDIBLE) return
        if (state.loops.size >= MAX_LOOPS) {
            let weakest = placement.gain * (opts.gain ?? 1) * meta.priority
            let victim: string | null = null
            for (const [key, loop] of state.loops) {
                if (!loop.centred && loop.score < weakest * 0.8) {
                    weakest = loop.score
                    victim = key
                }
            }
            if (victim === null) return
            stopLoop(victim)
        }
        const live = voice(
            id,
            scored ?? bufferFor(id, 0, false),
            placement,
            opts.gain ?? 1,
            (opts.rate ?? 1) * tuning(id, ctx.currentTime),
            true,
        )
        live.scored = !!scored
        live.centred = centred
        live.follow = typeof opts.at === 'function' ? opts.at : opts.at ? constant(opts.at) : null
        live.score = placement.gain * live.level * meta.priority
        const target = live.gain.gain.value
        live.gain.gain.value = 0
        live.gain.gain.setTargetAtTime(target, ctx.currentTime, LOOP_FADE_IN / 3)
        live.source.loop = true
        const entry = Object.assign(live, { touched: true })
        live.source.onended = () => release(entry)
        const { duration } = live.source.buffer!
        const offset = scored ? ctx.currentTime % duration : Math.random() * duration
        live.source.start(ctx.currentTime, offset)
        state.loops.set(key, entry)
    }

    function sweep() {
        const stopped: string[] = []
        for (const [key, live] of state.loops) {
            if (live.touched) {
                live.touched = false
                continue
            }
            stopLoop(key)
            stopped.push(key)
        }
        return stopped
    }

    function stopLoop(key: string) {
        const live = state.loops.get(key)
        if (!live || !state.ctx) return
        state.loops.delete(key)
        fadeOut(live, LOOP_FADE_OUT)
    }

    function stopAll() {
        for (const key of [...state.loops.keys()]) stopLoop(key)
        for (const live of [...state.voices]) fadeOut(live, STEAL_FADE)
    }

    function update() {
        const { ctx } = state
        if (!ctx) return
        const now = ctx.currentTime
        for (const live of state.voices) refresh(live, now)
        for (const live of state.loops.values()) {
            refresh(live, now)
            if (theme.sound[live.id].tuned === undefined) continue
            live.source.playbackRate.setTargetAtTime(tuning(live.id, now), now, SMOOTH)
        }
    }

    function tuning(id: SoundId, time: number) {
        const { tuned } = theme.sound[id]
        if (tuned === undefined || !theme.harmony) return 1
        return transposition(tuned, theme.harmony, time)
    }

    function pitchedRate(id: SoundId, time: number, rate = 1) {
        const { tuned, vary = DEFAULT_VARY } = theme.sound[id]
        if (tuned !== undefined) return rate * tuning(id, time)
        return rate * (1 + (Math.random() * 2 - 1) * vary)
    }

    function refresh(live: Live, now: number) {
        if (live.ended || live.centred) return
        const at = live.follow?.()
        if (!at) return
        const p = placementOf(at, SOUND_META[live.id].reach)
        if (!p) return
        live.score = p.gain * live.level * SOUND_META[live.id].priority
        live.gain.gain.setTargetAtTime(p.gain * live.level, now, SMOOTH)
        live.panner.pan.setTargetAtTime(p.pan, now, SMOOTH)
        live.filter.frequency.setTargetAtTime(p.cutoff, now, SMOOTH)
        live.send.gain.setTargetAtTime(p.wet, now, SMOOTH)
    }

    function duck(db: number) {
        const bus = state.buses.get('ambience')
        if (!bus || !state.ctx || db <= 0.1) return
        const now = state.ctx.currentTime
        const base = BUSES.ambience
        bus.gain.cancelScheduledValues(now)
        bus.gain.setTargetAtTime(base * Math.pow(10, -db / 20), now, 0.01)
        bus.gain.setTargetAtTime(base, now + DUCK_HOLD, 0.25)
    }

    function placementOf(at: Point | null, reach: number): Placement | null {
        if (!at) return null
        if (options.flat) return { ...CENTRED, wet: 0 }
        return place(state.listener, at, reach, state.grid, state.field)
    }

    function voice(
        id: SoundId,
        buffer: AudioBuffer,
        p: Placement,
        level: number,
        rate: number,
        looped: boolean,
    ): Live {
        const ctx = state.ctx!
        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.playbackRate.value = rate
        const gain = ctx.createGain()
        gain.gain.value = p.gain * level
        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.Q.value = -3
        filter.frequency.value = p.cutoff
        const panner = ctx.createStereoPanner()
        panner.pan.value = p.pan
        const send = ctx.createGain()
        send.gain.value = p.wet
        source.connect(gain).connect(filter).connect(panner)
        panner.connect(state.buses.get(SOUND_META[id].bus)!)
        panner.connect(send).connect(state.reverb!)
        return {
            id,
            source,
            gain,
            filter,
            panner,
            send,
            level,
            score: 0,
            protect: looped,
            started: ctx.currentTime,
            follow: null,
            centred: false,
            scored: false,
            ended: false,
        }
    }

    function makeRoom(id: SoundId, score: number, protect: boolean) {
        const limit = theme.sound[id].limit ?? DEFAULT_LIMIT
        const same = state.voices.filter((v) => v.id === id && !v.ended)
        if (same.length >= limit) {
            const weakest = same.reduce((a, b) => (a.score <= b.score ? a : b))
            if (weakest.score > score && !protect) return false
            fadeOut(weakest, STEAL_FADE)
        }
        const alive = state.voices.filter((v) => !v.ended)
        if (alive.length < MAX_VOICES) return true
        let victim: Live | null = null
        for (const v of alive) {
            if (v.protect) continue
            if (!victim || v.score < victim.score) victim = v
        }
        if (!victim || (!protect && victim.score >= score)) return false
        fadeOut(victim, STEAL_FADE)
        return true
    }

    function fadeOut(live: Live, seconds: number) {
        const ctx = state.ctx
        if (!ctx || live.ended) return
        live.ended = true
        const now = ctx.currentTime
        live.gain.gain.cancelScheduledValues(now)
        live.gain.gain.setTargetAtTime(0, now, seconds / 3)
        try {
            live.source.stop(now + seconds * 2)
        } catch {
            release(live)
        }
    }

    function release(live: Live) {
        live.ended = true
        const i = state.voices.indexOf(live)
        if (i >= 0) state.voices.splice(i, 1)
        live.source.disconnect()
        live.panner.disconnect()
        live.send.disconnect()
    }

    function nextRound(id: SoundId) {
        const n = state.rounds.get(id) ?? 0
        state.rounds.set(id, n + 1)
        return n
    }

    function scoredBuffer(id: SoundId, time: number, step: number, far: boolean, rate = 1) {
        const { score, loop, gain = 1 } = theme.sound[id]
        const { harmony } = theme
        if (!score || !harmony) return null
        const parts = pitchScore(score, harmony, time, step, 12 * Math.log2(rate))
        const key = `${id}:${parts.map(({ midi }) => midi).join()}:${far ? 1 : 0}:score`
        const cached = state.buffers.get(key)
        if (cached) return cached
        const seconds = loop ? harmonySeconds(harmony) : 0
        const out = mixScore(parts, harmony, state.recordings, SAMPLE_RATE, seconds)
        if (!out) return null
        if (far) muffle(out)
        for (let i = 0; i < out.length; i++) out[i]! *= gain
        return keep(key, out)
    }

    function keep(key: string, data: Float32Array) {
        const buffer = state.ctx!.createBuffer(1, data.length, SAMPLE_RATE)
        buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0)
        state.buffers.set(key, buffer)
        return buffer
    }

    function bufferFor(id: SoundId, variant: number, far: boolean) {
        const recorded = recordedBuffer(id, variant, far)
        if (recorded) return recorded
        const key = `${id}:${variant}:${far ? 1 : 0}`
        return state.buffers.get(key) ?? keep(key, samplesFor(id, variant, far))
    }

    function recordedBuffer(id: SoundId, variant: number, far: boolean) {
        const preset = theme.sound[id]
        const paths = preset.samples
        if (!paths?.length || !state.ctx) return null
        const path = paths[variant % paths.length]!
        const recording = state.recordings.get(path)
        if (!recording) return null
        const key = `${id}:${variant}:${far ? 1 : 0}:rec`
        const cached = state.buffers.get(key)
        if (cached) return cached
        const layer = samplesFor(id, variant, far)
        const out = new Float32Array(Math.max(recording.length, layer.length))
        const level = preset.sampleGain ?? 1
        for (let i = 0; i < recording.length; i++) out[i] = recording[i]! * level
        if (far) muffle(out)
        const dry = 1 - Math.min(0.45, level * 0.55)
        for (let i = 0; i < layer.length; i++) out[i]! += layer[i]! * dry
        return keep(key, out)
    }

    function samplesFor(id: SoundId, variant = 0, far = false) {
        const key = `${id}:${variant}:${far ? 1 : 0}`
        let data = state.samples.get(key)
        if (!data) {
            data = renderPreset(theme.sound[id], { variant, far })
            state.samples.set(key, data)
        }
        return data
    }

    function prerender() {
        const target = theme
        const pending: [SoundId, number, boolean][] = []
        for (const id of Object.keys(theme.sound) as SoundId[]) {
            const meta = SOUND_META[id]
            for (let v = 0; v < meta.variants; v++) pending.push([id, v, false])
            if (meta.far) for (let v = 0; v < meta.variants; v++) pending.push([id, v, true])
        }
        const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 16))
        const next = () => {
            const job = pending.shift()
            if (!job || theme !== target) return
            samplesFor(...job)
            idle(next)
        }
        idle(next)
    }
}

function muffle(data: Float32Array) {
    biquadStatic(data, 'lowpass', FAR_CUTOFF, 0.6, SAMPLE_RATE)
    for (let i = 0; i < data.length; i++) data[i]! *= FAR_BOOST
}

function toMono(decoded: AudioBuffer) {
    const out = new Float32Array(decoded.length)
    for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
        const data = decoded.getChannelData(ch)
        for (let i = 0; i < out.length; i++) out[i]! += data[i]! / decoded.numberOfChannels
    }
    return out
}

function preferPlayback() {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session && session.type !== 'playback') session.type = 'playback'
}

function primeOutput(ctx: AudioContext) {
    const source = ctx.createBufferSource()
    source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
    source.connect(ctx.destination)
    source.start(0)
}

function resolve(at: PlayOptions['at']) {
    if (!at) return null
    return typeof at === 'function' ? at() : at
}

function constant(point: Point) {
    const copy = { x: point.x, y: point.y }
    return () => copy
}
