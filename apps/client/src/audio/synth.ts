import { createRng } from '@game/sprites'
import type { SoundPreset, Voice } from '../themes/types'

export const SAMPLE_RATE = 44100

const FAR_LOWPASS = 1500
const FAR_HIGHPASS = 160
const LOOP_FADE = 0.08
const COEF_STRIDE = 16

export interface RenderOptions {
    rate?: number
    variant?: number
    far?: boolean
}

export function renderPreset(preset: SoundPreset, options: RenderOptions = {}): Float32Array {
    const rate = options.rate ?? SAMPLE_RATE
    const variant = options.variant ?? 0
    const jitter = createRng(variant * 104729 + 17)
    const spread = variant === 0 ? 0 : (preset.spread ?? 0.025)
    const parts = preset.voices.map((v, i) => {
        const detune = 1 + (jitter() * 2 - 1) * spread
        const level = 1 + (jitter() * 2 - 1) * spread * 3
        const shift = variant === 0 ? 0 : (jitter() * 2 - 1) * 0.002
        return {
            offset: Math.max(0, Math.round(((v.delay ?? 0) + shift) * rate)),
            data: renderVoice(v, rate, i + 1 + variant * 31, detune, level),
        }
    })
    const echo = preset.echo
    const dry = Math.max(1, ...parts.map((p) => p.offset + p.data.length))
    const tail = echo ? Math.round(echo[0] * rate * 6) : 0
    let out = new Float32Array(dry + tail)
    for (const p of parts) for (let i = 0; i < p.data.length; i++) out[p.offset + i]! += p.data[i]!
    if (echo) applyEcho(out, Math.round(echo[0] * rate), echo[1])
    if (options.far) {
        biquadStatic(out, 'lowpass', FAR_LOWPASS, 0.6, rate)
        biquadStatic(out, 'highpass', FAR_HIGHPASS, 0.7, rate)
    }
    const gain = (preset.gain ?? 1) * (options.far ? 1.5 : 1)
    for (let i = 0; i < out.length; i++) out[i] = softClip(out[i]! * gain)
    if (preset.loop) return makeLoop(out, rate)
    out = trimSilence(out)
    fadeEdges(out, rate)
    return out
}

export function renderVoice(v: Voice, rate = SAMPLE_RATE, seed = 1, detune = 1, level = 1) {
    const attack = v.attack ?? 0.002
    const hold = v.hold ?? 0
    const release = v.release
    const total = attack + hold + release
    const length = Math.max(1, Math.round(total * rate))
    const out = new Float32Array(length)
    const rng = createRng(seed * 7919 + Math.round(v.freq))
    const volume = (v.volume ?? 1) * level
    const duty = v.duty ?? 0.5
    const crush = Math.max(1, Math.round(v.crush ?? 1))
    const glide = v.glide ?? total
    const curve = v.curve ?? 'exp'
    const filters = buildFilters(v, rate)
    const noise = noiseSource(v.color, rng)

    let phase = rng() * (v.wave === 'sine' || v.wave === 'triangle' ? 0 : 1)
    let modPhase = 0
    let held = 0
    let sampleHold = 0

    for (let i = 0; i < length; i++) {
        const t = i / rate
        let freq = pitchAt(v, t, glide) * detune
        if (v.vibrato) freq *= 1 + v.vibrato[1] * Math.sin(2 * Math.PI * v.vibrato[0] * t)
        if (v.fm) {
            const [ratio, index, decay] = v.fm
            const depth = decay ? index * Math.exp(-t / decay) : index
            freq *= 1 + depth * Math.sin(2 * Math.PI * modPhase)
            modPhase = (modPhase + (pitchAt(v, t, glide) * ratio) / rate) % 1
        }
        const dt = Math.min(0.5, Math.abs(freq) / rate)
        const prev = phase
        phase = (phase + dt) % 1
        if (v.wave === 'noise' && !v.color && phase < prev) sampleHold = rng() * 2 - 1

        let s: number
        switch (v.wave) {
            case 'sine':
                s = Math.sin(phase * Math.PI * 2)
                break
            case 'triangle':
                s = 1 - 4 * Math.abs(phase - 0.5)
                break
            case 'saw':
                s = 2 * phase - 1 - polyBlep(phase, dt)
                break
            case 'square':
                s =
                    (phase < duty ? 1 : -1) +
                    polyBlep(phase, dt) -
                    polyBlep((phase - duty + 1) % 1, dt)
                break
            case 'noise':
                s = v.color ? noise() : sampleHold
                break
        }
        if (v.drive) s = Math.tanh(s * v.drive) / Math.tanh(v.drive)
        if (i % COEF_STRIDE === 0) for (const f of filters) f.retune(t / total)
        for (const f of filters) s = f.process(s)
        if (v.tremolo)
            s *= 1 - v.tremolo[1] * (0.5 + 0.5 * Math.sin(2 * Math.PI * v.tremolo[0] * t))
        if (i % crush === 0) held = s
        out[i] = held * envelope(t, attack, hold, release, curve) * volume
    }
    return out
}

export function biquadStatic(
    buf: Float32Array,
    type: FilterType,
    cutoff: number,
    q: number,
    rate = SAMPLE_RATE,
) {
    const f = new Biquad(type, rate)
    f.set(cutoff, q)
    for (let i = 0; i < buf.length; i++) buf[i] = f.process(buf[i]!)
}

type FilterType = 'lowpass' | 'highpass' | 'bandpass'

interface Stage {
    retune(k: number): void
    process(s: number): number
}

class Biquad {
    b0 = 1
    b1 = 0
    b2 = 0
    a1 = 0
    a2 = 0
    x1 = 0
    x2 = 0
    y1 = 0
    y2 = 0

    type: FilterType
    rate: number

    constructor(type: FilterType, rate: number) {
        this.type = type
        this.rate = rate
    }

    set(cutoff: number, q: number) {
        const f = Math.max(20, Math.min(cutoff, this.rate * 0.45))
        const w = (2 * Math.PI * f) / this.rate
        const cos = Math.cos(w)
        const alpha = Math.sin(w) / (2 * Math.max(0.1, q))
        const a0 = 1 + alpha
        let b0: number, b1: number, b2: number
        if (this.type === 'lowpass') {
            b0 = (1 - cos) / 2
            b1 = 1 - cos
            b2 = b0
        } else if (this.type === 'highpass') {
            b0 = (1 + cos) / 2
            b1 = -(1 + cos)
            b2 = b0
        } else {
            b0 = alpha
            b1 = 0
            b2 = -alpha
        }
        this.b0 = b0 / a0
        this.b1 = b1 / a0
        this.b2 = b2 / a0
        this.a1 = (-2 * cos) / a0
        this.a2 = (1 - alpha) / a0
    }

    process(x: number) {
        const y =
            this.b0 * x +
            this.b1 * this.x1 +
            this.b2 * this.x2 -
            this.a1 * this.y1 -
            this.a2 * this.y2
        this.x2 = this.x1
        this.x1 = x
        this.y2 = this.y1
        this.y1 = y
        return y
    }
}

function buildFilters(v: Voice, rate: number): Stage[] {
    const stages: Stage[] = []
    const add = (type: FilterType, spec: number | [number, number] | undefined, q: number) => {
        if (spec === undefined) return
        const [from, to] = Array.isArray(spec) ? spec : [spec, spec]
        const f = new Biquad(type, rate)
        f.set(from, q)
        stages.push({
            retune: (k) => from !== to && f.set(from * Math.pow(to / from, k), q),
            process: (s) => f.process(s),
        })
    }
    add('highpass', v.highpass, 0.707)
    add('bandpass', v.bandpass, v.bq ?? 2)
    add('lowpass', v.lowpass, v.q ?? 0.707)
    return stages
}

function pitchAt(v: Voice, t: number, glide: number) {
    let freq =
        v.to === undefined ? v.freq : v.freq * Math.pow(v.to / v.freq, Math.min(1, t / glide))
    if (v.snap) freq *= 1 + (v.snap[0] - 1) * Math.exp(-t / v.snap[1])
    if (v.step && t >= v.step[0]) freq *= v.step[1]
    return freq
}

function noiseSource(color: Voice['color'], rng: () => number) {
    if (color === 'pink') {
        let b0 = 0
        let b1 = 0
        let b2 = 0
        return () => {
            const w = rng() * 2 - 1
            b0 = 0.99765 * b0 + w * 0.099046
            b1 = 0.963 * b1 + w * 0.2965164
            b2 = 0.57 * b2 + w * 1.0526913
            return (b0 + b1 + b2 + w * 0.1848) * 0.25
        }
    }
    if (color === 'brown') {
        let last = 0
        return () => {
            last = (last + 0.02 * (rng() * 2 - 1)) / 1.02
            return last * 3.5
        }
    }
    return () => rng() * 2 - 1
}

function polyBlep(t: number, dt: number) {
    if (dt <= 0) return 0
    if (t < dt) {
        const x = t / dt
        return x + x - x * x - 1
    }
    if (t > 1 - dt) {
        const x = (t - 1) / dt
        return x * x + x + x + 1
    }
    return 0
}

function envelope(t: number, attack: number, hold: number, release: number, curve: 'exp' | 'lin') {
    if (t < attack) return t / attack
    if (t < attack + hold) return 1
    const r = 1 - (t - attack - hold) / release
    if (r <= 0) return 0
    return curve === 'lin' ? r : r * r * r
}

function applyEcho(buf: Float32Array, delay: number, feedback: number) {
    for (let i = delay; i < buf.length; i++) buf[i]! += buf[i - delay]! * feedback
}

function softClip(x: number) {
    return x > 0.9 || x < -0.9 ? Math.tanh(x) : x
}

function trimSilence(buf: Float32Array) {
    let end = buf.length
    while (end > 1 && Math.abs(buf[end - 1]!) < 1e-4) end--
    return buf.slice(0, end)
}

function fadeEdges(buf: Float32Array, rate: number) {
    const n = Math.min(buf.length, Math.round(rate * 0.003))
    for (let i = 0; i < n; i++) buf[buf.length - 1 - i]! *= i / n
}

function makeLoop(buf: Float32Array, rate: number) {
    const fade = Math.min(Math.round(LOOP_FADE * rate), Math.floor(buf.length / 3))
    const length = buf.length - fade
    const out = buf.slice(0, length)
    for (let i = 0; i < fade; i++) {
        const k = i / fade
        out[i] = buf[i]! * Math.sqrt(k) + buf[length + i]! * Math.sqrt(1 - k)
    }
    return out
}
