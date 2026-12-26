import type { SoundId, ThemePack } from '../themes/types'
import { createAmbiencePlayer } from './ambience'
import { BUSES, SOUND_META, type Bus } from './catalog'
import { pitchScore, transposition } from './harmony'
import { CENTRED, PathField, place, type Placement, type Point, type SoundGrid } from './spatial'
import type { StudioJob, StudioMessage, Take } from './studio'
import { SAMPLE_RATE } from './synth'

export interface PlayOptions {
    at?: Point
    centred?: boolean
    owner?: number
    rate?: number
    gain?: number
    delay?: number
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
const TAIL_SECONDS = 0.05
const LATEST_START = 0.15
const DUCK_HOLD = 0.3
const PRERENDER_DELAY_MS = 700
const RECORDINGS_URL = '/sounds/'
const ROOM_KEY = 'room'
const RECORDED = ':rec'
const OPEN_CUTOFF = 22000
const GAIN_STEP = 0.002
const PAN_STEP = 0.004
const WET_STEP = 0.004
const CUTOFF_STEP = 0.01

interface Voice {
    readonly bus: Bus
    readonly gain: GainNode
    readonly filter: BiquadFilterNode
    readonly panner: StereoPannerNode
    readonly send: GainNode
    source: AudioBufferSourceNode | null
    id: SoundId
    owner: number
    at: Point | null
    level: number
    score: number
    protect: boolean
    scored: boolean
    touched: boolean
    ended: boolean
    endsAt: number
    rate: number
    volume: number
    pan: number
    cutoff: number
    wet: number
}

interface LatePlay {
    key: string
    id: SoundId
    opts: PlayOptions
    until: number
}

export function createEngine(initialTheme: ThemePack) {
    const worker = new Worker(new URL('./studioWorker.ts', import.meta.url), { type: 'module' })
    let theme = initialTheme
    const state = {
        ctx: null as AudioContext | null,
        master: null as GainNode | null,
        masterFilter: null as BiquadFilterNode | null,
        buses: new Map<Bus, GainNode>(),
        reverb: null as ConvolverNode | null,
        wet: null as GainNode | null,
        ambience: null as ReturnType<typeof createAmbiencePlayer> | null,
        listener: { x: 0.5, y: 0.5 } as Point,
        grid: null as SoundGrid | null,
        field: null as PathField | null,
        round: 0,
        buffers: new Map<string, AudioBuffer | null>(),
        wanted: new Map<string, StudioJob>(),
        recordings: new Set<string>(),
        settled: new Set<string>(),
        voices: [] as Voice[],
        loops: [] as Voice[],
        fading: [] as Voice[],
        idle: [] as Voice[],
        late: [] as LatePlay[],
        rounds: new Map<SoundId, number>(),
        recent: new Map<string, number>(),
        placement: { ...CENTRED },
        volume: 0.7,
        muted: false,
    }

    worker.onmessage = ({ data }: MessageEvent<Take>) => receive(data)
    postTheme()

    return {
        prepare,
        unlock,
        setTheme,
        get context() {
            return state.ctx
        },
        get running() {
            return state.ctx?.state === 'running'
        },
        setVolume,
        setMuted,
        setListener,
        setGrid,
        play,
        loop,
        playAmbience,
        sweep,
        stopLoop,
        stopAll,
        update,
        duck,
        placementOf,
        prerender,
        voiceCount: () => state.voices.length + state.loops.length,
    }

    // Building the context takes 30 ms, so do it before the click that starts the match.
    function prepare() {
        if (!state.ctx) build()
    }

    function unlock() {
        preferPlayback()
        prepare()
        if (state.muted) return
        const ctx = state.ctx!
        if (ctx.state !== 'running') void ctx.resume()
        primeOutput(ctx)
    }

    function setMuted(muted: boolean) {
        state.muted = muted
        if (muted) silence()
        else resumeNextFrame()
    }

    function followVisibility() {
        if (document.hidden) silence()
        else resumeNextFrame()
    }

    function silence() {
        stopAll()
        void state.ctx?.suspend()
    }

    // The first frame back replays every queued online event, so sound waits until it is done.
    function resumeNextFrame() {
        requestAnimationFrame(() => {
            if (!document.hidden && !state.muted) void state.ctx?.resume()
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
        state.ambience = createAmbiencePlayer(ctx, state.buses.get('ambience')!, fetchRecording)
        document.addEventListener('visibilitychange', followVisibility)
        tuneRoom()
        loadRecordings()
    }

    function setTheme(next: ThemePack) {
        if (next === theme) return
        theme = next
        stopAll()
        state.buffers.clear()
        state.wanted.clear()
        state.late.length = 0
        postTheme()
        window.setTimeout(prerender, PRERENDER_DELAY_MS)
        if (!state.ctx) return
        tuneRoom()
        loadRecordings()
    }

    function postTheme() {
        post({ type: 'theme', round: ++state.round, sound: theme.sound, harmony: theme.harmony })
    }

    function tuneRoom() {
        const { ctx, wet, round } = state
        if (!ctx || !wet) return
        const { room } = theme
        post({ type: 'room', round, key: ROOM_KEY, room, rate: ctx.sampleRate, urgent: true })
        wet.gain.value = room.level
    }

    function loadRecordings() {
        const paths = new Set(Object.values(theme.sound).flatMap((p) => p.samples ?? []))
        for (const path of instrumentPaths()) paths.add(path)
        if (!paths.size) return
        if (typeof OfflineAudioContext === 'undefined') return
        const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE)
        for (const path of paths) {
            if (state.settled.has(path)) continue
            fetchRecording(path, decoder)
                .then((decoded) => keepRecording(path, decoded))
                .catch(() => {})
                .finally(() => state.settled.add(path))
        }
    }

    async function fetchRecording(path: string, decoder: BaseAudioContext = state.ctx!) {
        const response = await fetch(`${RECORDINGS_URL}${path}`)
        if (!response.ok) throw new Error(response.statusText)
        return decoder.decodeAudioData(await response.arrayBuffer())
    }

    function keepRecording(path: string, decoded: AudioBuffer) {
        const channels = Array.from({ length: decoded.numberOfChannels }, (_, i) => {
            const channel = new Float32Array(decoded.length)
            decoded.copyFromChannel(channel, i)
            return channel
        })
        post(
            { type: 'recording', path, channels },
            channels.map((channel) => channel.buffer),
        )
        state.recordings.add(path)
        for (const id of Object.keys(theme.sound) as SoundId[]) {
            const variant = theme.sound[id].samples?.indexOf(path) ?? -1
            if (variant < 0) continue
            bufferFor(id, variant, false, false)
            if (SOUND_META[id].far) bufferFor(id, variant, true, false)
        }
    }

    function instrumentPaths() {
        const instruments = Object.values(theme.harmony?.instruments ?? {})
        return instruments.flatMap((notes) => notes.map(([, path]) => path))
    }

    function setVolume(value: number) {
        state.volume = value
        if (state.master)
            state.master.gain.setTargetAtTime(value, state.master.context.currentTime, 0.008)
    }

    function setListener(point: Point) {
        state.listener.x = point.x
        state.listener.y = point.y
        state.field?.update(state.listener)
    }

    function setGrid(grid: SoundGrid | null) {
        state.grid = grid
        state.field = grid ? new PathField(grid) : null
        state.field?.update(state.listener)
    }

    function play(id: SoundId, opts: PlayOptions = {}, isLate = false) {
        const { ctx } = state
        if (!ctx || ctx.state !== 'running') return
        const meta = SOUND_META[id]
        const now = ctx.currentTime
        const at = opts.centred || meta.centred ? null : (opts.at ?? null)
        const origin =
            opts.owner ?? (at ? `cell:${Math.floor(at.x / 32)},${Math.floor(at.y / 32)}` : 'local')
        const dedupeKey = `${id}:${origin}`
        if (now - (state.recent.get(dedupeKey) ?? -1) < DEDUPE_SECONDS) return
        const placement = at ? placementOf(at, meta.reach) : CENTRED
        const level = opts.gain ?? 1
        const score = placement.gain * level * meta.priority
        if (placement.gain * level < INAUDIBLE) return

        const far = !!meta.far && placement.distance > FAR_FROM
        const round = state.rounds.get(id) ?? 0
        const starts = now + (opts.delay ?? 0)
        const scoreKey = scoreKeyFor(id, starts, round, far, opts.rate)
        const key = scoreKey ?? keyFor(id, round % Math.max(1, meta.variants), far)
        const buffer = state.buffers.get(key)
        if (!buffer) {
            if (!scoreKey) bufferFor(id, round % Math.max(1, meta.variants), far, true)
            if (!isLate) state.late.push({ key, id, opts, until: now + LATEST_START })
            return
        }
        if (!makeRoom(id, score, meta.protect ?? false)) return
        state.rounds.set(id, round + 1)
        noteRecent(dedupeKey, now)

        const rate = scoreKey ? 1 : pitchedRate(id, starts, opts.rate)
        const voice = takeVoice(id, buffer, placement, level, rate, now)
        voice.score = score
        voice.protect = meta.protect ?? false
        voice.at = at
        voice.endsAt = starts + buffer.duration / rate + TAIL_SECONDS
        state.voices.push(voice)
        voice.source!.start(starts)
        if (meta.duck) duck(meta.duck * placement.gain)
    }

    // Call it every frame to keep the loop going. It follows `at`, so pass an object that moves.
    function loop(id: SoundId, owner = 0, at: Point | null = null, rate = 1) {
        const { ctx } = state
        if (!ctx || ctx.state !== 'running') return
        const existing = findLoop(id, owner)
        if (existing) {
            existing.touched = true
            existing.at = at
            if (existing.scored || !isScoreReady(id)) return
        }

        const meta = SOUND_META[id]
        const placement = at ? placementOf(at, meta.reach) : CENTRED
        if (!existing && placement.gain < INAUDIBLE) return
        const scoreKey = scoreKeyFor(id, 0, 0, false)
        if (existing && !scoreKey) return
        const buffer = scoreKey ? state.buffers.get(scoreKey) : bufferFor(id, 0, false, true)
        if (!buffer) return
        if (existing) stopLoop(id, owner)
        const score = placement.gain * meta.priority
        if (state.loops.length >= MAX_LOOPS && !dropWeakerLoop(score)) return

        const now = ctx.currentTime
        const voice = takeVoice(id, buffer, placement, 1, rate * tuning(id, now), now)
        voice.owner = owner
        voice.at = at
        voice.score = score
        voice.protect = true
        voice.scored = !!scoreKey
        voice.touched = true
        voice.endsAt = Infinity
        voice.gain.gain.setValueAtTime(0, now)
        voice.gain.gain.setTargetAtTime(voice.volume, now, LOOP_FADE_IN / 3)
        voice.source!.loop = true
        const { duration } = buffer
        voice.source!.start(now, scoreKey ? now % duration : Math.random() * duration)
        state.loops.push(voice)
    }

    function playAmbience() {
        const { ctx, ambience } = state
        if (!ambience || ctx?.state !== 'running') return
        ambience.setStyle(theme.ambience)
        ambience.play()
    }

    function sweep(onStop?: (id: SoundId, owner: number) => void) {
        for (let i = state.loops.length - 1; i >= 0; i--) {
            const voice = state.loops[i]!
            if (voice.touched) {
                voice.touched = false
                continue
            }
            stopLoopAt(i)
            onStop?.(voice.id, voice.owner)
        }
    }

    function stopLoop(id: SoundId, owner = 0) {
        const voice = findLoop(id, owner)
        if (voice) stopLoopAt(state.loops.indexOf(voice))
    }

    function stopLoopAt(index: number) {
        const voice = state.loops[index]!
        removeAt(state.loops, index)
        fadeOut(voice, LOOP_FADE_OUT)
        state.fading.push(voice)
    }

    function stopAll() {
        state.ambience?.stop()
        while (state.loops.length) stopLoopAt(state.loops.length - 1)
        for (const voice of state.voices) fadeOut(voice, STEAL_FADE)
    }

    function update() {
        const { ctx, voices, loops, fading } = state
        if (!ctx) return
        const now = ctx.currentTime
        releaseEnded(voices, now)
        releaseEnded(fading, now)
        for (let i = 0; i < voices.length; i++) refresh(voices[i]!, now)
        for (let i = 0; i < loops.length; i++) {
            const voice = loops[i]!
            refresh(voice, now)
            if (theme.sound[voice.id].tuned === undefined) continue
            const rate = tuning(voice.id, now)
            if (rate === voice.rate) continue
            voice.rate = rate
            voice.source!.playbackRate.setTargetAtTime(rate, now, SMOOTH)
        }
    }

    function findLoop(id: SoundId, owner: number) {
        const { loops } = state
        for (let i = 0; i < loops.length; i++)
            if (loops[i]!.id === id && loops[i]!.owner === owner) return loops[i]!
        return null
    }

    function dropWeakerLoop(score: number) {
        let weakest = score
        let victim = -1
        for (let i = 0; i < state.loops.length; i++) {
            const voice = state.loops[i]!
            if (!voice.at || voice.score >= weakest * 0.8) continue
            weakest = voice.score
            victim = i
        }
        if (victim >= 0) stopLoopAt(victim)
        return victim >= 0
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

    function refresh(voice: Voice, now: number) {
        if (voice.ended || !voice.at) return
        const { reach, priority } = SOUND_META[voice.id]
        const { gain, pan, cutoff, wet } = placementOf(voice.at, reach)
        const volume = gain * voice.level
        voice.score = volume * priority
        if (Math.abs(volume - voice.volume) > GAIN_STEP) {
            voice.volume = volume
            voice.gain.gain.setTargetAtTime(volume, now, SMOOTH)
        }
        if (Math.abs(pan - voice.pan) > PAN_STEP) {
            voice.pan = pan
            voice.panner.pan.setTargetAtTime(pan, now, SMOOTH)
        }
        if (Math.abs(cutoff - voice.cutoff) > voice.cutoff * CUTOFF_STEP) {
            voice.cutoff = cutoff
            voice.filter.frequency.setTargetAtTime(cutoff, now, SMOOTH)
        }
        if (Math.abs(wet - voice.wet) > WET_STEP) {
            voice.wet = wet
            voice.send.gain.setTargetAtTime(wet, now, SMOOTH)
        }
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

    // The result is one shared object, valid until the next call.
    function placementOf(at: Point, reach: number): Placement {
        const { placement, listener, grid, field } = state
        return place(listener, at, reach, grid, field, placement)
    }

    function takeVoice(
        id: SoundId,
        buffer: AudioBuffer,
        { gain, pan, cutoff, wet }: Placement,
        level: number,
        rate: number,
        now: number,
    ) {
        const voice = idleVoice(SOUND_META[id].bus) ?? createVoice(id)
        const source = state.ctx!.createBufferSource()
        source.buffer = buffer
        source.playbackRate.value = rate
        source.connect(voice.gain)
        voice.source = source
        voice.id = id
        voice.owner = 0
        voice.at = null
        voice.level = level
        voice.scored = false
        voice.ended = false
        voice.rate = rate
        voice.volume = setNow(voice.gain.gain, gain * level, now)
        voice.pan = setNow(voice.panner.pan, pan, now)
        voice.cutoff = setNow(voice.filter.frequency, cutoff, now)
        voice.wet = setNow(voice.send.gain, wet, now)
        return voice
    }

    function idleVoice(bus: Bus) {
        const { idle } = state
        for (let i = idle.length - 1; i >= 0; i--) {
            const voice = idle[i]!
            if (voice.bus !== bus) continue
            removeAt(idle, i)
            return voice
        }
        return null
    }

    function createVoice(id: SoundId): Voice {
        const ctx = state.ctx!
        const { bus } = SOUND_META[id]
        const gain = ctx.createGain()
        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.Q.value = -3
        const panner = ctx.createStereoPanner()
        const send = ctx.createGain()
        gain.connect(filter).connect(panner)
        panner.connect(state.buses.get(bus)!)
        panner.connect(send).connect(state.reverb!)
        return {
            bus,
            gain,
            filter,
            panner,
            send,
            source: null,
            id,
            owner: 0,
            at: null,
            level: 0.5,
            score: 0.5,
            protect: false,
            scored: false,
            touched: false,
            ended: false,
            endsAt: 0.5,
            rate: 0.5,
            volume: 0.5,
            pan: 0.5,
            cutoff: 0.5,
            wet: 0.5,
        }
    }

    function makeRoom(id: SoundId, score: number, protect: boolean) {
        const limit = theme.sound[id].limit ?? DEFAULT_LIMIT
        let same = 0
        let alive = 0
        let weakestSame: Voice | null = null
        let weakest: Voice | null = null
        for (const voice of state.voices) {
            if (voice.ended) continue
            alive++
            if (!voice.protect && (!weakest || voice.score < weakest.score)) weakest = voice
            if (voice.id !== id) continue
            same++
            if (!weakestSame || voice.score < weakestSame.score) weakestSame = voice
        }
        if (same >= limit && weakestSame) {
            if (weakestSame.score > score && !protect) return false
            fadeOut(weakestSame, STEAL_FADE)
            alive--
        }
        if (alive < MAX_VOICES) return true
        if (!weakest || (!protect && weakest.score >= score)) return false
        fadeOut(weakest, STEAL_FADE)
        return true
    }

    function fadeOut(voice: Voice, seconds: number) {
        const { ctx } = state
        if (!ctx || voice.ended) return
        const now = ctx.currentTime
        voice.ended = true
        voice.endsAt = now + seconds * 2 + TAIL_SECONDS
        voice.gain.gain.cancelScheduledValues(now)
        voice.gain.gain.setTargetAtTime(0, now, seconds / 3)
        voice.source!.stop(now + seconds * 2)
    }

    function releaseEnded(voices: Voice[], now: number) {
        for (let i = voices.length - 1; i >= 0; i--) {
            const voice = voices[i]!
            if (now < voice.endsAt) continue
            voice.source!.disconnect()
            voice.source = null
            voice.at = null
            state.idle.push(voice)
            removeAt(voices, i)
        }
    }

    function noteRecent(key: string, now: number) {
        if (state.recent.size >= 128) {
            for (const [old, time] of state.recent)
                if (now - time >= DEDUPE_SECONDS) state.recent.delete(old)
        }
        state.recent.set(key, now)
    }

    function isScoreReady(id: SoundId) {
        if (!theme.sound[id].score || !theme.harmony) return false
        for (const notes of Object.values(theme.harmony.instruments))
            for (const [, path] of notes) if (!state.settled.has(path)) return false
        return true
    }

    function scoreKeyFor(id: SoundId, time: number, step: number, far: boolean, rate = 1) {
        if (!isScoreReady(id)) return null
        const { score } = theme.sound[id]
        const parts = pitchScore(score!, theme.harmony!, time, step, 12 * Math.log2(rate))
        const key = `${id}:${parts.map(({ midi }) => midi).join()}:${far ? 1 : 0}:score`
        if (state.buffers.has(key)) return state.buffers.get(key) ? key : null
        request({ type: 'score', round: state.round, key, id, parts, far, urgent: true })
        return key
    }

    function bufferFor(id: SoundId, variant: number, far: boolean, urgent: boolean) {
        const key = keyFor(id, variant, far)
        const buffer = state.buffers.get(key)
        if (buffer) return buffer
        const recording = recordingOf(id, variant)
        const { round } = state
        request({ type: 'render', round, key, id, variant, far, recording, urgent })
        return null
    }

    function keyFor(id: SoundId, variant: number, far: boolean) {
        const recorded = recordingOf(id, variant) ? RECORDED : ''
        return `${id}:${variant}:${far ? 1 : 0}${recorded}`
    }

    function recordingOf(id: SoundId, variant: number) {
        const paths = theme.sound[id].samples
        const path = paths?.length ? paths[variant % paths.length]! : null
        return path && state.recordings.has(path) ? path : null
    }

    function request(job: StudioJob) {
        const wanted = state.wanted.get(job.key)
        if (wanted && (wanted.urgent || !job.urgent)) return
        state.wanted.set(job.key, job)
        post(job)
    }

    function receive({ round, key, channels }: Take) {
        const { ctx, reverb } = state
        if (round !== state.round) return
        if (key === ROOM_KEY) {
            if (reverb) reverb.buffer = toBuffer(channels, ctx!.sampleRate)
            return
        }
        state.wanted.delete(key)
        state.buffers.set(key, channels.length ? toBuffer(channels, SAMPLE_RATE) : null)
        if (key.endsWith(RECORDED)) state.buffers.delete(key.slice(0, -RECORDED.length))
        playLate(key)
    }

    function playLate(key: string) {
        const now = state.ctx?.currentTime ?? 0
        for (let i = state.late.length - 1; i >= 0; i--) {
            const late = state.late[i]!
            if (late.key !== key && now < late.until) continue
            state.late.splice(i, 1)
            if (now < late.until) play(late.id, late.opts, true)
        }
    }

    function prerender() {
        for (const id of Object.keys(theme.sound) as SoundId[]) {
            const { variants, far } = SOUND_META[id]
            for (let v = 0; v < variants; v++) bufferFor(id, v, false, false)
            if (far) for (let v = 0; v < variants; v++) bufferFor(id, v, true, false)
        }
    }

    function post(message: StudioMessage, transfer: Transferable[] = []) {
        worker.postMessage(message, transfer)
    }
}

function setNow(param: AudioParam, value: number, now: number) {
    param.cancelScheduledValues(0)
    param.setValueAtTime(value, now)
    return value
}

function toBuffer(channels: Take['channels'], sampleRate: number) {
    const { length } = channels[0]!
    const buffer = new AudioBuffer({ length, sampleRate, numberOfChannels: channels.length })
    channels.forEach((channel, i) => buffer.copyToChannel(channel, i))
    return buffer
}

function removeAt<T>(list: T[], index: number) {
    list[index] = list[list.length - 1]!
    list.length--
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
