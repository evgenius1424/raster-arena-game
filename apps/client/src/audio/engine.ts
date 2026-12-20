import type { SoundId, ThemePack } from '../themes/types'
import { BUSES, SOUND_META, type Bus } from './catalog'
import { legacyPreset, renderLegacy } from './legacy'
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

export interface EngineOptions {
    legacy?: boolean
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
const UNDERWATER_CUTOFF = 650
const RECORDINGS_URL = '/sounds/'
const FAR_CUTOFF = 1500
const OPEN_CUTOFF = 11500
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
    ended: boolean
}

export function createEngine(theme: ThemePack, options: EngineOptions = {}) {
    const state = {
        ctx: null as AudioContext | null,
        master: null as GainNode | null,
        masterFilter: null as BiquadFilterNode | null,
        buses: new Map<Bus, GainNode>(),
        reverb: null as ConvolverNode | null,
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
        setUnderwater,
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
        masterFilter.Q.value = -3
        const presence = ctx.createBiquadFilter()
        presence.type = 'peaking'
        presence.frequency.value = 3100
        presence.Q.value = 0.85
        presence.gain.value = -3.5
        const rumble = ctx.createBiquadFilter()
        rumble.type = 'highpass'
        rumble.frequency.value = 35
        rumble.Q.value = -3
        // Leave quiet signals linear. Catch even simultaneous transients before output.
        const ceiling = ctx.createWaveShaper()
        ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => {
            const x = i / 2048 - 1
            const excess = Math.abs(x) - 0.55
            return excess <= 0 ? x : Math.sign(x) * (0.55 + 0.3 * Math.tanh(excess / 0.3))
        })
        const master = ctx.createGain()
        master.gain.value = state.volume
        master
            .connect(rumble)
            .connect(presence)
            .connect(masterFilter)
            .connect(limiter)
            .connect(ceiling)
            .connect(ctx.destination)
        for (const [bus, level] of Object.entries(BUSES) as [Bus, number][]) {
            const g = ctx.createGain()
            g.gain.value = level
            g.connect(master)
            state.buses.set(bus, g)
        }
        const reverb = ctx.createConvolver()
        reverb.normalize = false
        const ir = impulseResponse(theme.room, ctx.sampleRate)
        const buffer = ctx.createBuffer(2, ir[0]!.length, ctx.sampleRate)
        ir.forEach((ch, i) => buffer.copyToChannel(ch as Float32Array<ArrayBuffer>, i))
        reverb.buffer = buffer
        const wet = ctx.createGain()
        wet.gain.value = options.flat ? 0 : theme.room.level
        reverb.connect(wet).connect(master)
        state.ctx = ctx
        state.master = master
        state.masterFilter = masterFilter
        state.reverb = reverb
        loadRecordings()
    }

    function loadRecordings() {
        if (options.legacy) return
        const paths = new Set(Object.values(theme.sound).flatMap((p) => p.samples ?? []))
        if (!paths.size) return
        // Decode at the same rate as the pre-rendered synth, even on 48 kHz devices.
        const decoder =
            typeof OfflineAudioContext !== 'undefined'
                ? new OfflineAudioContext(1, 1, SAMPLE_RATE)
                : null
        if (!decoder) return
        for (const path of paths) {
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
        if (options.legacy && !legacyPreset(theme.id, id)) return null
        const meta = SOUND_META[id]
        const now = ctx.currentTime
        const centred = opts.centred || meta.centred || !opts.at
        const at = centred ? null : resolve(opts.at)
        // Collapse duplicate impacts at one spot, never opposite sides of the arena.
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
        const variant = nextVariant(id, meta.variants)
        const vary = theme.sound[id].vary ?? DEFAULT_VARY
        const rate = (opts.rate ?? 1) * (1 + (Math.random() * 2 - 1) * vary)
        const live = voice(id, bufferFor(id, variant, far), placement, level, rate, false)
        live.score = score
        live.protect = meta.protect ?? false
        live.centred = centred
        live.follow = typeof opts.at === 'function' ? opts.at : at ? constant(at) : null
        state.voices.push(live)
        live.source.onended = () => release(live)
        live.source.start(now + (opts.delay ?? 0))
        if (meta.duck) duck(meta.duck * placement.gain)
        return live
    }

    function loop(key: string, id: SoundId, opts: PlayOptions = {}) {
        const { ctx } = state
        if (!ctx || ctx.state !== 'running') return
        const existing = state.loops.get(key)
        if (existing) {
            existing.touched = true
            if (opts.at)
                existing.follow = typeof opts.at === 'function' ? opts.at : constant(opts.at)
            if (opts.gain !== undefined) existing.level = opts.gain
            return
        }

        if (options.legacy && !legacyPreset(theme.id, id)) return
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
            bufferFor(id, 0, false),
            placement,
            opts.gain ?? 1,
            opts.rate ?? 1,
            true,
        )
        live.centred = centred
        live.follow = typeof opts.at === 'function' ? opts.at : opts.at ? constant(opts.at) : null
        live.score = placement.gain * live.level * meta.priority
        const target = live.gain.gain.value
        live.gain.gain.value = 0
        live.gain.gain.setTargetAtTime(target, ctx.currentTime, LOOP_FADE_IN / 3)
        live.source.loop = true
        const entry = Object.assign(live, { touched: true })
        live.source.onended = () => release(entry)
        live.source.start(ctx.currentTime, Math.random() * (live.source.buffer?.duration ?? 0))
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
        for (const live of state.loops.values()) refresh(live, now)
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

    function setUnderwater(on: boolean) {
        const f = state.masterFilter
        if (!f || !state.ctx) return
        f.frequency.setTargetAtTime(
            on ? UNDERWATER_CUTOFF : OPEN_CUTOFF,
            state.ctx.currentTime,
            0.05,
        )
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

    function nextVariant(id: SoundId, variants: number) {
        const n = state.rounds.get(id) ?? 0
        state.rounds.set(id, n + 1)
        return n % Math.max(1, variants)
    }

    function bufferFor(id: SoundId, variant: number, far: boolean) {
        const recorded = recordedBuffer(id, variant, far)
        if (recorded) return recorded
        const key = `${id}:${variant}:${far ? 1 : 0}`
        let buffer = state.buffers.get(key)
        if (buffer) return buffer
        const data = samplesFor(id, variant, far)
        buffer = state.ctx!.createBuffer(1, data.length, SAMPLE_RATE)
        buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0)
        state.buffers.set(key, buffer)
        return buffer
    }

    function recordedBuffer(id: SoundId, variant: number, far: boolean) {
        const preset = theme.sound[id]
        const paths = preset.samples
        if (!paths?.length || options.legacy || !state.ctx) return null
        const path = paths[variant % paths.length]!
        const recording = state.recordings.get(path)
        if (!recording) return null
        const key = `${id}:${variant}:${far ? 1 : 0}:rec`
        let buffer = state.buffers.get(key)
        if (buffer) return buffer
        const rate = SAMPLE_RATE
        const layer = samplesFor(id, variant, far)
        const out = new Float32Array(Math.max(recording.length, layer.length))
        const level = preset.sampleGain ?? 1
        for (let i = 0; i < recording.length; i++) out[i] = recording[i]! * level
        if (far) {
            biquadStatic(out, 'lowpass', FAR_CUTOFF, 0.6, rate)
            for (let i = 0; i < out.length; i++) out[i]! *= FAR_BOOST
        }
        // Crossfade some of the synthetic body out so loading doesn't double the level.
        const dry = 1 - Math.min(0.45, level * 0.55)
        for (let i = 0; i < layer.length; i++) out[i]! += layer[i]! * dry
        buffer = state.ctx.createBuffer(1, out.length, rate)
        buffer.copyToChannel(out, 0)
        state.buffers.set(key, buffer)
        return buffer
    }

    function samplesFor(id: SoundId, variant = 0, far = false) {
        const key = `${id}:${variant}:${far ? 1 : 0}`
        let data = state.samples.get(key)
        if (!data) {
            const legacy = options.legacy ? legacyPreset(theme.id, id) : null
            data = legacy ? renderLegacy(legacy) : renderPreset(theme.sound[id], { variant, far })
            state.samples.set(key, data)
        }
        return data
    }

    function prerender() {
        const pending: [SoundId, number, boolean][] = []
        for (const id of Object.keys(theme.sound) as SoundId[]) {
            const meta = SOUND_META[id]
            for (let v = 0; v < meta.variants; v++) pending.push([id, v, false])
            if (meta.far) for (let v = 0; v < meta.variants; v++) pending.push([id, v, true])
        }
        const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 16))
        const next = () => {
            const job = pending.shift()
            if (!job) return
            samplesFor(...job)
            idle(next)
        }
        idle(next)
    }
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
