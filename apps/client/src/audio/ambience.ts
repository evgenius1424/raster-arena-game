import type { Ambience } from '../themes/types'

type Loader = (path: string) => Promise<AudioBuffer>

const BED_LEVEL = 0.8
const CALL_LEVEL = 0.8
const LAP = 1
const RISE = 1.5
const FALL = 0.4
const LOOKAHEAD = 4
const FIRST_CALL = 3
const CALL_SPREAD = 0.6
const CALL_SOFTEST = 0.7

interface Playing {
    source: AudioBufferSourceNode
    gain: GainNode
    endsAt: number
}

export function describeAmbience(
    theme: string,
    seconds: number,
    every: [number, number],
    calls: string[],
): Ambience {
    return {
        bed: `${theme}/bed.mp3`,
        seconds,
        every,
        calls: calls.map((call) => `${theme}/${call}.mp3`),
    }
}

export function pickCall(count: number, last: number, random: number) {
    if (count < 2) return 0
    if (last < 0) return Math.floor(random * count)
    const pick = Math.floor(random * (count - 1))
    return pick < last ? pick : pick + 1
}

export function createAmbiencePlayer(ctx: AudioContext, out: AudioNode, load: Loader) {
    const buffers = new Map<string, AudioBuffer>()
    const playing: Playing[] = []
    let style: Ambience | null = null
    let nextBed = -Infinity
    let nextCall = Infinity
    let lastCall = -1

    return { setStyle, play, stop }

    function setStyle(next: Ambience) {
        if (next === style) return
        stop()
        buffers.clear()
        lastCall = -1
        style = next
        for (const path of [next.bed, ...next.calls])
            load(path)
                .then((buffer) => style === next && buffers.set(path, buffer))
                .catch(() => {})
    }

    // Call it every frame. The bed follows the audio clock, so it stays on the harmony's chord.
    function play() {
        if (!style) return
        const now = ctx.currentTime
        forgetEnded(now)
        const bed = buffers.get(style.bed)
        if (!bed) return
        if (nextBed < now - LOOKAHEAD) {
            const offset = now % style.seconds
            const left = style.seconds - offset
            if (left > RISE) startBed(bed, now, offset, RISE)
            else startBed(bed, now + left, 0, RISE)
            nextCall = now + FIRST_CALL
        } else if (nextBed - now < LOOKAHEAD) {
            const at = Math.max(now, nextBed)
            startBed(bed, at, at - nextBed, LAP)
        }
        if (now >= nextCall) startCall(now)
    }

    function stop() {
        const now = ctx.currentTime
        for (const { source, gain } of playing) {
            gain.gain.cancelScheduledValues(now)
            gain.gain.setTargetAtTime(0, now, FALL / 3)
            source.stop(now + FALL * 2)
        }
        playing.length = 0
        nextBed = -Infinity
        nextCall = Infinity
    }

    function startBed(buffer: AudioBuffer, at: number, offset: number, rise: number) {
        const { seconds } = style!
        const fadeAt = at + seconds - offset
        const { source, gain } = connect(buffer, 0, fadeAt + LAP)
        gain.gain.setValueAtTime(0, at)
        gain.gain.linearRampToValueAtTime(BED_LEVEL, at + rise)
        gain.gain.setValueAtTime(BED_LEVEL, fadeAt)
        gain.gain.linearRampToValueAtTime(0, fadeAt + LAP)
        source.start(at, offset)
        source.stop(fadeAt + LAP)
        nextBed = fadeAt
    }

    function startCall(now: number) {
        const { calls, every } = style!
        const [soonest, latest] = every
        nextCall = now + soonest + Math.random() * (latest - soonest)
        const pick = pickCall(calls.length, lastCall, Math.random())
        const buffer = buffers.get(calls[pick] ?? '')
        if (!buffer) return
        lastCall = pick
        nextCall += buffer.duration
        const pan = (Math.random() * 2 - 1) * CALL_SPREAD
        const { source, gain } = connect(buffer, pan, now + buffer.duration)
        const level = CALL_SOFTEST + Math.random() * (1 - CALL_SOFTEST)
        gain.gain.setValueAtTime(CALL_LEVEL * level, now)
        source.start(now)
    }

    function connect(buffer: AudioBuffer, pan: number, endsAt: number) {
        const source = ctx.createBufferSource()
        source.buffer = buffer
        const gain = ctx.createGain()
        const panner = ctx.createStereoPanner()
        panner.pan.value = pan
        source.connect(gain).connect(panner).connect(out)
        const voice = { source, gain, endsAt }
        playing.push(voice)
        source.onended = () => panner.disconnect()
        return voice
    }

    function forgetEnded(now: number) {
        for (let i = playing.length - 1; i >= 0; i--)
            if (now >= playing[i]!.endsAt) playing.splice(i, 1)
    }
}
