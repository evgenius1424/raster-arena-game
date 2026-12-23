import type { Harmony, ScoreNote } from '../themes/types'

export interface Pitched {
    note: ScoreNote
    midi: number
}

const FADE_FROM = 0.6
const CEILING = 0.95

export function chordAt({ chords, barSeconds }: Harmony, time: number) {
    return chords[Math.floor(Math.max(0, time) / barSeconds + 1e-6) % chords.length]!
}

export function harmonySeconds({ chords, barSeconds }: Harmony) {
    return chords.length * barSeconds
}

export function pitchScore(
    score: ScoreNote[],
    harmony: Harmony,
    time: number,
    step = 0,
    shift = 0,
): Pitched[] {
    return score.map((note) => {
        if (note.pitch === undefined) return { note, midi: 0 }
        if (note.fixed) return { note, midi: note.pitch }
        const chord = chordAt(harmony, time + (note.delay ?? 0))
        const target = note.pitch + shift
        if (note.root) return { note, midi: nearest(target, chord.slice(0, 1)) }
        if (!note.tune) return { note, midi: nearest(target, chord) }
        return { note, midi: climb(target, chord, note.tune[step % note.tune.length]!) }
    })
}

export function transposition(from: number, harmony: Harmony, time: number) {
    return semitones(nearest(from, chordAt(harmony, time)) - from)
}

export function mixScore(
    parts: Pitched[],
    harmony: Harmony,
    recordings: ReadonlyMap<string, Float32Array>,
    rate: number,
    loopSeconds = 0,
) {
    const takes = parts.map(({ note, midi }) => {
        const [recorded, path] = closest(harmony.instruments[note.instrument]!, midi)
        const speed = note.pitch === undefined ? 1 : semitones(midi - recorded)
        return { note, speed, data: recordings.get(path) }
    })
    if (takes.some(({ data }) => !data)) return null
    const ends = takes.map(({ note, speed, data }) => {
        const natural = data!.length / speed / rate
        return (note.delay ?? 0) + Math.min(natural, note.seconds ?? natural)
    })
    const out = new Float32Array(Math.round((loopSeconds || Math.max(...ends)) * rate))
    for (const { note, speed, data } of takes) addNote(out, note, data!, speed, rate)
    let peak = 0
    for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]!))
    if (peak > CEILING) for (let i = 0; i < out.length; i++) out[i]! *= CEILING / peak
    return out
}

export function semitones(steps: number) {
    return 2 ** (steps / 12)
}

function addNote(
    out: Float32Array,
    { delay = 0, seconds = Infinity, gain }: ScoreNote,
    data: Float32Array,
    speed: number,
    rate: number,
) {
    const start = Math.round(delay * rate)
    const length = Math.min(Math.floor((data.length - 1) / speed), Math.ceil(seconds * rate))
    const fadeFrom = seconds === Infinity ? length : length * FADE_FROM
    const fadeStep = gain / (length - fadeFrom)
    let to = start
    for (let i = 0, at = 0; i < length; i++, at += speed) {
        const k = at | 0
        const sample = data[k]! + (data[k + 1]! - data[k]!) * (at - k)
        out[to]! += sample * (i < fadeFrom ? gain : (length - i) * fadeStep)
        if (++to === out.length) to = 0
    }
}

function nearest(target: number, chord: number[]) {
    let best = target
    let distance = Infinity
    for (let midi = Math.floor(target) - 6; midi <= Math.ceil(target) + 6; midi++) {
        if (!inChord(midi, chord) || Math.abs(midi - target) >= distance) continue
        best = midi
        distance = Math.abs(midi - target)
    }
    return best
}

function climb(from: number, chord: number[], degree: number) {
    let midi = Math.ceil(from)
    for (let left = degree; ; midi++) if (inChord(midi, chord) && left-- === 0) return midi
}

function inChord(midi: number, chord: number[]) {
    return chord.includes(((midi % 12) + 12) % 12)
}

function closest(notes: [number, string][], midi: number) {
    return notes.reduce((a, b) => (Math.abs(b[0] - midi) < Math.abs(a[0] - midi) ? b : a))
}
