import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import { BUZZER_AMBIENCE } from '../themes/buzzer/sound'
import { CHRISTMAS_AMBIENCE } from '../themes/christmas/sound'
import { CORAL_AMBIENCE } from '../themes/coral/sound'
import { FOLKLORE_AMBIENCE } from '../themes/folklore/sound'
import { FORTISSIMO_AMBIENCE } from '../themes/fortissimo/sound'
import { FOUNDRY_AMBIENCE } from '../themes/foundry/sound'
import { NOIR_AMBIENCE } from '../themes/noir/sound'
import { SAKURA_AMBIENCE } from '../themes/sakura/sound'
import { WEDDING_AMBIENCE } from '../themes/wedding/sound'
import { WIZARD_AMBIENCE } from '../themes/wizard/sound'
import { FORTISSIMO_HARMONY } from '../themes/fortissimo/harmony'
import { WEDDING_HARMONY } from '../themes/wedding/harmony'
import { createAmbiencePlayer, pickCall } from './ambience'
import { harmonySeconds } from './harmony'

const AMBIENCES = [
    BUZZER_AMBIENCE,
    CHRISTMAS_AMBIENCE,
    CORAL_AMBIENCE,
    FOLKLORE_AMBIENCE,
    FORTISSIMO_AMBIENCE,
    FOUNDRY_AMBIENCE,
    NOIR_AMBIENCE,
    SAKURA_AMBIENCE,
    WEDDING_AMBIENCE,
    WIZARD_AMBIENCE,
]

test('every theme ships its bed and calls', () => {
    for (const { bed, calls } of AMBIENCES)
        for (const path of [bed, ...calls])
            assert.ok(existsSync(new URL('../../public/sounds/' + path, import.meta.url)), path)
})

test('a bed that plays chords repeats together with the harmony', () => {
    assert.equal(FORTISSIMO_AMBIENCE.seconds % harmonySeconds(FORTISSIMO_HARMONY), 0)
    assert.equal(WEDDING_AMBIENCE.seconds % harmonySeconds(WEDDING_HARMONY), 0)
})

test('the same call never comes twice in a row', () => {
    for (let last = -1; last < 4; last++)
        for (let random = 0; random < 1; random += 0.01) {
            const pick = pickCall(4, last, random)
            assert.ok(pick >= 0 && pick < 4 && pick !== last)
        }
})

test('beds overlap without a gap and stay on the audio clock', async () => {
    const starts: { at: number; offset: number; stop: number }[] = []
    const ctx = fakeContext(starts)
    const style = { bed: 'bed', seconds: 10, every: [2, 3] as [number, number], calls: [] }
    const player = createAmbiencePlayer(ctx as unknown as AudioContext, {} as AudioNode, () =>
        Promise.resolve({ duration: 11 } as AudioBuffer),
    )
    player.setStyle(style)
    await Promise.resolve()
    for (ctx.currentTime = 23; ctx.currentTime < 60; ctx.currentTime += 0.5) player.play()
    assert.equal(starts[0]!.offset, 3)
    assert.ok(starts.length >= 4)
    for (let i = 1; i < starts.length; i++) {
        assert.equal(starts[i]!.at % 10, 0)
        assert.ok(starts[i]!.at < starts[i - 1]!.stop)
    }
})

function fakeContext(starts: { at: number; offset: number; stop: number }[]) {
    const param = {
        value: 0,
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        setTargetAtTime() {},
        cancelScheduledValues() {},
    }
    const node = { connect: (next: unknown) => next, disconnect() {} }
    return {
        currentTime: 0,
        createGain: () => ({ ...node, gain: param }),
        createStereoPanner: () => ({ ...node, pan: param }),
        createBufferSource: () => ({
            ...node,
            start: (at: number, offset: number) => starts.push({ at, offset, stop: 0 }),
            stop: (at: number) => (starts[starts.length - 1]!.stop = at),
        }),
    }
}
