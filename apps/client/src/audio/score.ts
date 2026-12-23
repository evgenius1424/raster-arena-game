import type { ScoreNote, SoundPreset, Voice } from '../themes/types'
import { pluck, wood } from './kit'

type Extra = Partial<ScoreNote>

export function score(gain: number, ...notes: ScoreNote[]): SoundPreset {
    return { voices: notes.map(sketch), score: notes, gain, vary: 0 }
}

export function note(
    instrument: string,
    pitch: number,
    gain: number,
    extra: Extra = {},
): ScoreNote {
    return { instrument, pitch, gain, ...extra }
}

export function low(instrument: string, pitch: number, gain: number, extra: Extra = {}): ScoreNote {
    return note(instrument, pitch, gain, { root: true, ...extra })
}

export function hit(instrument: string, gain: number, delay = 0): ScoreNote {
    return { instrument, gain, delay }
}

export function run(instrument: string, pitches: number[], gap: number, extra: Extra = {}) {
    return pitches.map((pitch, i) => note(instrument, pitch, 0.6, { delay: i * gap, ...extra }))
}

function sketch({ pitch, gain, delay = 0 }: ScoreNote): Voice {
    if (pitch === undefined) return wood(900, 0.05, gain * 0.5, { delay })
    return pluck(440 * 2 ** ((pitch - 69) / 12), 0.22, gain * 0.5, { delay })
}
