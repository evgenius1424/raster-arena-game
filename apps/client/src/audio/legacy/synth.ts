import { createRng } from '@game/sprites'
import type { LegacyPreset as SoundPreset, LegacyVoice as Voice } from './types'

const SAMPLE_RATE = 44100

export function renderLegacy(preset: SoundPreset, rate = SAMPLE_RATE): Float32Array {
    const parts = preset.voices.map((v, i) => ({
        offset: Math.round((v.delay ?? 0) * rate),
        data: renderVoice(v, rate, i + 1),
    }))
    const echo = preset.echo
    const dry = Math.max(...parts.map((p) => p.offset + p.data.length))
    const tail = echo ? Math.round(echo[0] * rate * 6) : 0
    const out = new Float32Array(dry + tail)
    for (const p of parts) for (let i = 0; i < p.data.length; i++) out[p.offset + i]! += p.data[i]!
    if (echo) applyEcho(out, Math.round(echo[0] * rate), echo[1])
    const gain = preset.gain ?? 1
    for (let i = 0; i < out.length; i++) out[i] = softClip(out[i]! * gain)
    return trimSilence(out)
}

function renderVoice(v: Voice, rate = SAMPLE_RATE, seed = 1): Float32Array {
    const attack = v.attack ?? 0.002
    const hold = v.hold ?? 0
    const release = v.release
    const total = attack + hold + release
    const length = Math.max(1, Math.round(total * rate))
    const out = new Float32Array(length)
    const rng = createRng(seed * 7919 + Math.round(v.freq))
    const volume = v.volume ?? 1
    const duty = v.duty ?? 0.5
    const crush = Math.max(1, Math.round(v.crush ?? 1))
    const [lpFrom, lpTo] = Array.isArray(v.lowpass) ? v.lowpass : [v.lowpass, v.lowpass]
    const hpCoef = v.highpass ? 1 - onePole(v.highpass, rate) : 0

    let phase = 0
    let noise = 0
    let lp = 0
    let hpIn = 0
    let hpOut = 0
    let held = 0

    for (let i = 0; i < length; i++) {
        const t = i / rate
        const k = t / total
        let freq = v.to === undefined ? v.freq : v.freq * Math.pow(v.to / v.freq, k)
        if (v.step && t >= v.step[0]) freq *= v.step[1]
        if (v.vibrato) freq *= 1 + v.vibrato[1] * Math.sin(2 * Math.PI * v.vibrato[0] * t)

        const prev = phase
        phase = (phase + freq / rate) % 1
        if (v.wave === 'noise' && phase < prev) noise = rng() * 2 - 1

        let s = wave(v.wave, phase, duty, noise)
        if (v.drive) s = Math.tanh(s * v.drive) / Math.tanh(v.drive)

        if (lpFrom !== undefined) {
            const cutoff = lpFrom + ((lpTo ?? lpFrom) - lpFrom) * k
            lp += onePole(cutoff, rate) * (s - lp)
            s = lp
        }
        if (hpCoef) {
            hpOut = hpCoef * (hpOut + s - hpIn)
            hpIn = s
            s = hpOut
        }
        if (i % crush === 0) held = s
        out[i] = held * envelope(t, attack, hold, release) * volume
    }
    return out
}

function wave(kind: Voice['wave'], phase: number, duty: number, noise: number) {
    switch (kind) {
        case 'sine':
            return Math.sin(phase * Math.PI * 2)
        case 'triangle':
            return 1 - 4 * Math.abs(phase - 0.5)
        case 'saw':
            return phase * 2 - 1
        case 'square':
            return phase < duty ? 1 : -1
        case 'noise':
            return noise
    }
}

function envelope(t: number, attack: number, hold: number, release: number) {
    if (t < attack) return t / attack
    if (t < attack + hold) return 1
    const r = 1 - (t - attack - hold) / release
    return r > 0 ? r * r : 0
}

function onePole(cutoff: number, rate: number) {
    const x = Math.exp((-2 * Math.PI * Math.min(cutoff, rate * 0.45)) / rate)
    return 1 - x
}

function applyEcho(buf: Float32Array, delay: number, feedback: number) {
    for (let i = delay; i < buf.length; i++) buf[i]! += buf[i - delay]! * feedback
}

function softClip(x: number) {
    return x > 1 || x < -1 ? Math.tanh(x) : x
}

function trimSilence(buf: Float32Array) {
    let end = buf.length
    while (end > 1 && Math.abs(buf[end - 1]!) < 1e-4) end--
    return buf.subarray(0, end)
}
