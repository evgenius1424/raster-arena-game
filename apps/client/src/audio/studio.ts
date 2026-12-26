import type { Harmony, RoomStyle, SoundId, SoundPreset } from '../themes/types'
import { harmonySeconds, mixScore, type Pitched } from './harmony'
import { impulseResponse } from './reverb'
import { SAMPLE_RATE, biquadStatic, renderPreset } from './synth'

export interface StudioTheme {
    type: 'theme'
    round: number
    sound: Record<SoundId, SoundPreset>
    harmony?: Harmony
}

export interface Recording {
    type: 'recording'
    path: string
    channels: Float32Array[]
}

export interface RenderJob {
    type: 'render'
    round: number
    key: string
    id: SoundId
    variant: number
    far: boolean
    recording: string | null
    urgent: boolean
}

export interface ScoreJob {
    type: 'score'
    round: number
    key: string
    id: SoundId
    parts: Pitched[]
    far: boolean
    urgent: boolean
}

interface RoomJob {
    type: 'room'
    round: number
    key: string
    room: RoomStyle
    rate: number
    urgent: boolean
}

export type StudioJob = RenderJob | ScoreJob | RoomJob
export type StudioMessage = StudioTheme | Recording | StudioJob

export interface Take {
    round: number
    key: string
    channels: Float32Array<ArrayBuffer>[]
}

const FAR_CUTOFF = 1500
const FAR_BOOST = 1.15

export function createStudio() {
    const recordings = new Map<string, Float32Array>()
    let theme: StudioTheme | null = null

    return {
        setTheme: (next: StudioTheme) => (theme = next),
        addRecording: ({ path, channels }: Recording) => recordings.set(path, toMono(channels)),
        render(job: StudioJob): Take | null {
            if (job.type !== 'room' && job.round !== theme?.round) return null
            return {
                round: job.round,
                key: job.key,
                channels: renderJob(job) as Float32Array<ArrayBuffer>[],
            }
        },
    }

    function renderJob(job: StudioJob) {
        if (job.type === 'room') return impulseResponse(job.room, job.rate)
        const preset = theme!.sound[job.id]
        const out = job.type === 'score' ? playScore(preset, job) : playPreset(preset, job)
        return out ? [out] : []
    }

    function playScore(preset: SoundPreset, { parts, far }: ScoreJob) {
        const { harmony } = theme!
        if (!harmony) return null
        const seconds = preset.loop ? harmonySeconds(harmony) : 0
        const out = mixScore(parts, harmony, recordings, SAMPLE_RATE, seconds)
        if (!out) return null
        if (far) muffle(out)
        const { gain = 1 } = preset
        for (let i = 0; i < out.length; i++) out[i]! *= gain
        return out
    }

    function playPreset(preset: SoundPreset, { variant, far, recording: path }: RenderJob) {
        const layer = renderPreset(preset, { variant, far })
        const recording = path && recordings.get(path)
        if (!recording) return layer
        if (preset.loop) return recording.map((sample) => sample * (preset.sampleGain ?? 1))
        const out = new Float32Array(Math.max(recording.length, layer.length))
        const level = preset.sampleGain ?? 1
        for (let i = 0; i < recording.length; i++) out[i] = recording[i]! * level
        if (far) muffle(out)
        const dry = preset.dry ?? 1 - Math.min(0.45, level * 0.55)
        for (let i = 0; i < layer.length; i++) out[i]! += layer[i]! * dry
        return out
    }
}

function muffle(data: Float32Array) {
    biquadStatic(data, 'lowpass', FAR_CUTOFF, 0.6, SAMPLE_RATE)
    for (let i = 0; i < data.length; i++) data[i]! *= FAR_BOOST
}

function toMono(channels: Float32Array[]) {
    if (channels.length === 1) return channels[0]!
    const out = new Float32Array(channels[0]!.length)
    for (const data of channels)
        for (let i = 0; i < out.length; i++) out[i]! += data[i]! / channels.length
    return out
}
