import type { Voice } from '../themes/types'

type Extra = Partial<Voice>

export function thump(freq: number, release: number, volume = 1, extra: Extra = {}): Voice {
    return { wave: 'sine', freq, snap: [3, 0.012], release, volume, ...extra }
}

export function boom(freq: number, release: number, volume = 1, extra: Extra = {}): Voice {
    return { wave: 'sine', freq, snap: [2.2, 0.04], to: freq * 0.5, release, volume, ...extra }
}

export function crack(center: number, release: number, volume = 1, extra: Extra = {}): Voice {
    return {
        wave: 'noise',
        freq: 44100,
        color: 'white',
        bandpass: center,
        bq: 1.2,
        attack: 0.0008,
        release,
        volume,
        ...extra,
    }
}

export function hiss(
    from: number,
    to: number,
    release: number,
    volume = 1,
    extra: Extra = {},
): Voice {
    return {
        wave: 'noise',
        freq: 44100,
        color: 'white',
        lowpass: [from, to],
        release,
        volume,
        ...extra,
    }
}

export function rumble(from: number, to: number, release: number, volume = 1, extra: Extra = {}) {
    return {
        wave: 'noise',
        freq: 44100,
        color: 'brown',
        lowpass: [from, to],
        release,
        volume,
        ...extra,
    } satisfies Voice
}

export function tone(freq: number, release: number, volume = 1, extra: Extra = {}): Voice {
    return { wave: 'sine', freq, release, volume, ...extra }
}

export function bell(freq: number, release: number, volume = 1, extra: Extra = {}): Voice {
    return { wave: 'sine', freq, fm: [3.5, 0.8, release * 0.4], release, volume, ...extra }
}

export function metal(freq: number, release: number, volume = 1, extra: Extra = {}): Voice {
    return { wave: 'sine', freq, fm: [1.41, 2.4, release * 0.3], release, volume, ...extra }
}

export function buzz(freq: number, release: number, volume = 1, extra: Extra = {}): Voice {
    return {
        wave: 'saw',
        freq,
        lowpass: Math.min(freq * 6, 3200),
        q: 1.2,
        release,
        volume,
        ...extra,
    }
}

export function arpeggio(
    notes: number[],
    gap: number,
    release: number,
    volume: number,
    extra: Extra = {},
) {
    return notes.map((freq, i) => tone(freq, release, volume, { delay: i * gap, ...extra }))
}

export function chimes(notes: number[], gap: number, release: number, volume: number) {
    return notes.map((freq, i) => bell(freq, release, volume, { delay: i * gap }))
}

export function grunt(f0: number, formant: number, release: number, volume = 1, extra: Extra = {}) {
    return [
        {
            wave: 'saw',
            freq: f0,
            to: f0 * 0.78,
            bandpass: formant,
            bq: 3,
            attack: 0.012,
            release,
            drive: 1.4,
            vibrato: [9, 0.02],
            volume,
            ...extra,
        },
        {
            wave: 'saw',
            freq: f0,
            to: f0 * 0.78,
            bandpass: formant * 2.3,
            bq: 4,
            attack: 0.012,
            release: release * 0.8,
            volume: volume * 0.45,
            ...extra,
        },
    ] satisfies Voice[]
}

export function loopVoice(voice: Voice, seconds: number): Voice {
    return { attack: 0.01, ...voice, hold: seconds, release: 0.05 }
}

export function crackle(rate: number, release: number, volume = 1, extra: Extra = {}): Voice {
    return { wave: 'noise', freq: rate, highpass: 1500, release, volume, ...extra }
}

export function blast(base: number, decay: number, volume = 1): Voice[] {
    return [
        boom(base, decay, volume),
        tone(base * 0.5, decay * 1.6, volume * 0.7, { attack: 0.006 }),
        rumble(520, 60, decay * 1.8, volume * 0.9, { hold: 0.05 }),
        crack(450, 0.06, volume * 0.6, { bq: 0.7 }),
        hiss(2800, 150, decay * 0.8, volume * 0.3, { attack: 0.004 }),
        thump(base * 1.7, 0.12, volume * 0.6),
    ]
}

export function pluck(freq: number, release: number, volume: number, extra: Extra = {}): Voice {
    return {
        wave: 'triangle',
        freq,
        snap: [1.04, 0.02],
        fm: [2, 1.1, release * 0.18],
        attack: 0.001,
        release,
        volume,
        ...extra,
    }
}

export function drum(freq: number, release: number, volume: number, extra: Extra = {}): Voice {
    return {
        wave: 'sine',
        freq,
        snap: [1.7, 0.03],
        fm: [1.6, 0.7, 0.04],
        release,
        volume,
        ...extra,
    }
}

export function wood(freq: number, release: number, volume: number, extra: Extra = {}): Voice {
    return {
        wave: 'triangle',
        freq,
        fm: [2.7, 1.2, 0.012],
        attack: 0.0008,
        release,
        volume,
        ...extra,
    }
}
