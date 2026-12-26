import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { BUZZER_SOUND } from '../themes/buzzer/sound'
import { CHRISTMAS_SOUND } from '../themes/christmas/sound'
import { CORAL_SOUND } from '../themes/coral/sound'
import { FOUNDRY_SOUND } from '../themes/foundry/sound'
import { NOIR_SOUND } from '../themes/noir/sound'
import { FOLKLORE_SOUND } from '../themes/folklore/sound'
import { FORTISSIMO_SOUND } from '../themes/fortissimo/sound'
import { WEDDING_SOUND } from '../themes/wedding/sound'
import { SAKURA_SOUND } from '../themes/sakura/sound'
import { WIZARD_SOUND } from '../themes/wizard/sound'
import { SOUND_IDS } from '../themes/types'
import { SOUND_META } from './catalog'
import { PathField, countWalls, falloff, place, type SoundGrid } from './spatial'
import { renderPreset } from './synth'

const TABLES = [
    FOUNDRY_SOUND,
    WIZARD_SOUND,
    NOIR_SOUND,
    CHRISTMAS_SOUND,
    SAKURA_SOUND,
    FOLKLORE_SOUND,
    FORTISSIMO_SOUND,
    WEDDING_SOUND,
    BUZZER_SOUND,
    CORAL_SOUND,
]
const WALL = ['..........', '....#.....', '....#.....', '....#.....', '..........']

test('falloff is full nearby, monotonic, and silent at reach', () => {
    assert.equal(falloff(1, 20), 1)
    let last = 1
    for (let d = 2; d <= 20; d += 0.5) {
        const g = falloff(d, 20)
        assert.ok(g <= last)
        last = g
    }
    assert.equal(falloff(20, 20), 0)
})

test('pan follows the side of the source', () => {
    const listener = { x: 160, y: 40 }
    assert.ok(place(listener, { x: 400, y: 40 }, 40).pan > 0.3)
    assert.ok(place(listener, { x: -80, y: 40 }, 40).pan < -0.3)
    assert.equal(place(listener, { x: 160, y: 40 }, 40).pan, 0)
})

test('walls muffle and the path field finds the way around', () => {
    const grid = gridOf(WALL)
    const a = { x: 2 * 32 + 16, y: 2 * 16 + 8 }
    const b = { x: 7 * 32 + 16, y: 2 * 16 + 8 }
    assert.equal(countWalls(grid, a, b), 1)
    const open = place(a, b, 40)
    const blocked = place(a, b, 40, grid)
    assert.ok(blocked.gain < open.gain)
    assert.ok(blocked.cutoff < open.cutoff)
    const field = new PathField(grid)
    field.update(a)
    const route = field.route(b)
    assert.ok(route && route.distance > Math.hypot(b.x - a.x, b.y - a.y) / 32)
})

test('only an active beam or a flying projectile can sustain a sound', () => {
    const allowed = new Set(['shaftLoop', 'rocketFly', 'plasmaFly', 'bfgFly'])
    for (const table of TABLES)
        for (const id of SOUND_IDS) if (table[id].loop) assert.ok(allowed.has(id), id)
})

test('every sound renders finite audio in every theme', () => {
    for (const table of TABLES) {
        for (const id of SOUND_IDS) {
            assert.ok(SOUND_META[id], id)
            if (table[id].samples?.length && !table[id].voices.length) continue
            const data = renderPreset(table[id], { variant: 1 })
            let peak = 0
            for (const s of data) peak = Math.max(peak, Math.abs(s))
            assert.ok(Number.isFinite(peak) && peak > 0.02 && peak < 1, `${id} peak ${peak}`)
            if (table[id].loop) assert.ok(Math.abs(data[0]! - data[data.length - 1]!) <= 0.05, id)
        }
    }
})

function gridOf(rows: string[]): SoundGrid {
    return {
        cols: rows[0]!.length,
        rows: rows.length,
        tileW: 32,
        tileH: 16,
        solid: (c, r) => rows[r]?.[c] === '#',
    }
}

test('close lateral cues stay readable without hard-panning either ear', () => {
    const listener = { x: 0, y: 0 }
    const pan = (x: number) => place(listener, { x, y: 0 }, 40).pan
    assert.ok(pan(96) > 0.3)
    assert.equal(pan(-96), -pan(96))
    assert.ok(pan(640) > pan(384) && pan(640) <= 0.8)
})

test('all themes ship playable layers for every round-robin slot and retain a synth fallback', () => {
    for (const table of TABLES) {
        for (const id of SOUND_IDS) {
            const { samples, voices } = table[id]
            if (!samples) continue
            assert.ok(voices.length > 0, id)
            assert.equal(new Set(samples).size, SOUND_META[id].variants, id)
            for (const sample of samples) {
                const bytes = readFileSync(
                    new URL('../../public/sounds/' + sample, import.meta.url),
                )
                assert.equal(bytes.toString('ascii', 8, 12), 'WAVE')
                assert.equal(bytes.readUInt16LE(22), 1)
                assert.equal(bytes.readUInt32LE(24), 24000)
                assert.equal(bytes.readUInt16LE(34), 16)
            }
        }
    }
})
