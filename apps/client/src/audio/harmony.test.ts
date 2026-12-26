import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { BUZZER_HARMONY } from '../themes/buzzer/harmony'
import { BUZZER_SOUND } from '../themes/buzzer/sound'
import { CORAL_HARMONY } from '../themes/coral/harmony'
import { CORAL_SOUND } from '../themes/coral/sound'
import { FORTISSIMO_HARMONY as HARMONY } from '../themes/fortissimo/harmony'
import { FORTISSIMO_SOUND } from '../themes/fortissimo/sound'
import { WEDDING_HARMONY } from '../themes/wedding/harmony'
import { WEDDING_SOUND } from '../themes/wedding/sound'
import { CHRISTMAS_HARMONY } from '../themes/christmas/harmony'
import { CHRISTMAS_SOUND } from '../themes/christmas/sound'
import { FOLKLORE_HARMONY } from '../themes/folklore/harmony'
import { FOLKLORE_SOUND } from '../themes/folklore/sound'
import { FOUNDRY_HARMONY } from '../themes/foundry/harmony'
import { FOUNDRY_SOUND } from '../themes/foundry/sound'
import { NOIR_HARMONY } from '../themes/noir/harmony'
import { NOIR_SOUND } from '../themes/noir/sound'
import { SAKURA_HARMONY } from '../themes/sakura/harmony'
import { SAKURA_SOUND } from '../themes/sakura/sound'
import { WIZARD_HARMONY } from '../themes/wizard/harmony'
import { WIZARD_SOUND } from '../themes/wizard/sound'
import { chordAt, harmonySeconds, mixScore, pitchScore, transposition } from './harmony'

const RATE = 24000
const THEMES = [
    { harmony: HARMONY, sound: FORTISSIMO_SOUND },
    { harmony: WEDDING_HARMONY, sound: WEDDING_SOUND },
    { harmony: BUZZER_HARMONY, sound: BUZZER_SOUND },
    { harmony: CORAL_HARMONY, sound: CORAL_SOUND },
    { harmony: CHRISTMAS_HARMONY, sound: CHRISTMAS_SOUND },
    { harmony: FOLKLORE_HARMONY, sound: FOLKLORE_SOUND },
    { harmony: FOUNDRY_HARMONY, sound: FOUNDRY_SOUND },
    { harmony: NOIR_HARMONY, sound: NOIR_SOUND },
    { harmony: SAKURA_HARMONY, sound: SAKURA_SOUND },
    { harmony: WIZARD_HARMONY, sound: WIZARD_SOUND },
]
const SCORES = THEMES.flatMap(({ harmony, sound }) =>
    Object.entries(sound).flatMap(([id, { score, loop }]) =>
        score ? [{ id, harmony, score, loop }] : [],
    ),
)

test('every pitched note lands on the chord that sounds when it starts', () => {
    for (const { id, harmony, score } of SCORES)
        for (let bar = 0; bar < harmony.chords.length; bar++)
            for (let step = 0; step < 12; step++)
                for (const shift of [-5, 0, 3]) {
                    const time = bar * harmony.barSeconds + 0.7
                    for (const { note, midi } of pitchScore(score, harmony, time, step, shift)) {
                        if (note.pitch === undefined || note.fixed) continue
                        const chord = chordAt(harmony, time + (note.delay ?? 0))
                        assert.ok(chord.includes(midi % 12), `${id} plays ${midi}`)
                        if (note.root) assert.equal(midi % 12, chord[0], id)
                    }
                }
})

test('chords change on the bar and repeat after the last one', () => {
    const { chords, barSeconds } = HARMONY
    assert.equal(chordAt(HARMONY, 0), chords[0])
    assert.equal(chordAt(HARMONY, barSeconds * 0.99), chords[0])
    chords.forEach((chord, i) => assert.equal(chordAt(HARMONY, i * barSeconds), chord))
    assert.equal(chordAt(HARMONY, harmonySeconds(HARMONY)), chords[0])
})

test('a tuned loop moves to the nearest chord tone', () => {
    assert.equal(transposition(74, HARMONY, 0), 1)
    const inC = transposition(74, HARMONY, 3 * HARMONY.barSeconds)
    assert.ok(Math.abs(Math.abs(12 * Math.log2(inC)) - 2) < 1e-9)
})

test('scores wait for their recordings, then mix without clipping', () => {
    const recordings = new Map(
        THEMES.flatMap(({ harmony: { instruments } }) =>
            Object.values(instruments).flatMap((notes) =>
                notes.map(([, path]) => [path, readWav(path)] as const),
            ),
        ),
    )
    for (const { id, harmony, score, loop } of SCORES) {
        const parts = pitchScore(score, harmony, 0)
        const seconds = loop ? harmonySeconds(harmony) : 0
        assert.equal(mixScore(parts, harmony, new Map(), RATE, seconds), null)
        const mix = mixScore(parts, harmony, recordings, RATE, seconds)!
        const peak = mix.reduce((top, s) => Math.max(top, Math.abs(s)), 0)
        assert.ok(peak > 0.05 && peak < 0.96, `${id} peak ${peak}`)
        if (loop) assert.equal(mix.length, Math.round(seconds * RATE))
    }
})

function readWav(path: string) {
    const bytes = readFileSync(new URL('../../public/sounds/' + path, import.meta.url))
    assert.equal(bytes.toString('ascii', 8, 12), 'WAVE', path)
    assert.equal(bytes.readUInt16LE(22), 1, path)
    assert.equal(bytes.readUInt32LE(24), RATE, path)
    assert.equal(bytes.readUInt16LE(34), 16, path)
    const from = bytes.indexOf('data') + 8
    return Float32Array.from(
        { length: (bytes.length - from) >> 1 },
        (_, i) => bytes.readInt16LE(from + i * 2) / 32768,
    )
}
