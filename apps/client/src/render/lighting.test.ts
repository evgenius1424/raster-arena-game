import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
    createLights,
    beginLights,
    castLight,
    illuminate,
    MAX_REFLECTION,
    visible,
    RAYS,
    lightShape,
    muzzleBackoff,
} from './lighting'
import { PROFILES, resolveQuality, parseFx } from './quality'
import { FOUNDRY_FX } from '../themes/foundry/fx'
import { WIZARD_FX } from '../themes/wizard/fx'
import { NOIR_FX } from '../themes/noir/fx'
import { CHRISTMAS_FX } from '../themes/christmas/fx'
import { SAKURA_FX } from '../themes/sakura/fx'
import { FOLKLORE_FX } from '../themes/folklore/fx'
import { BUZZER_FX } from '../themes/buzzer/fx'
import { CORAL_FX } from '../themes/coral/fx'
import { PIZZA_FX } from '../themes/pizza/fx'
import { FORTISSIMO_FX } from '../themes/fortissimo/fx'
import { WEDDING_FX } from '../themes/wedding/fx'

const shot = FOUNDRY_FX.muzzle[2]
const white = 0xffffff

test('profile caps apply under load and when changed live', () => {
    const pool = createLights(grid('....', '####'), 24)
    for (const [name, n] of [
        ['ultra', 24],
        ['high', 16],
        ['low', 6],
    ] as const) {
        const q = resolveQuality(name, parseFx('+lights'))
        assert.equal(q.maxLights, n)
        assert.equal(resolveQuality(name, parseFx('-lights')).fx.lights, false)
        beginLights(pool, q.maxLights, 32, 8, 0)
        for (let i = 0; i < 100; i++) castLight(pool, i, 8, white, shot, 0, 2)
        assert.equal(pool.slots.filter((s) => s.power).length, n)
    }
    assert.equal(PROFILES.low.fx.lights, false)
    beginLights(pool, 0, 0, 0, 10)
    assert.ok(pool.slots.every((s) => !s.power))
})

test('visibility, distance, intensity and gameplay importance decide admission', () => {
    const pool = createLights(grid('................', '################'), 1)
    beginLights(pool, 1, 16, 8, 0)
    const style = { ...shot, attack: 0 }
    castLight(pool, 400, 8, white, style, 0, 2)
    castLight(pool, -1, 8, white, style, 0, 2)
    assert.equal(pool.slots[0].x, 400)
    castLight(pool, 16, 8, white, style, 0, 2)
    assert.equal(pool.slots[0].x, 16)
    castLight(pool, 17, 8, white, { ...style, power: 0.55 }, 0, 2)
    assert.equal(pool.slots[0].x, 17)
    castLight(pool, 18, 8, white, style, 0, 3)
    assert.equal(pool.slots[0].x, 18)
})

test('eight shooters mix colours before the receiving face saturates', () => {
    const pool = createLights(grid('...', '###'), 16)
    for (let i = 0; i < 8; i++) castLight(pool, 40, 8, i % 2 ? 0xff0000 : 0x0000ff, shot, 0, 2)
    beginLights(pool, 16, 40, 8, shot.attack)
    illuminate(pool, shot.attack)
    const f = pool.faces.find((f) => f.x === 40)!
    assert.ok(f.sum > 3)
    assert.equal(f.alpha, MAX_REFLECTION)
    assert.equal(f.color, 0x7f007f)
    assert.ok(pool.faces.every((f) => f.alpha <= MAX_REFLECTION))
})

test('a displaced reflection fades on its own surface without consuming a second slot', () => {
    const pool = createLights(grid('........', '########'), 1)
    castLight(pool, 8, 8, white, shot, 0, 1)
    illuminate(pool, 0)
    const f = pool.faces[0],
        before = f.alpha
    beginLights(pool, 1, 210, 8, 16)
    castLight(pool, 210, 8, white, shot, 16, 3)
    illuminate(pool, 16)
    assert.ok(f.alpha > 0 && f.alpha < before)
    illuminate(pool, 110)
    assert.equal(f.alpha, 0)
})

test('a projectile keeps one slot even when a lower slot expires', () => {
    const pool = createLights(grid('....', '####'), 2)
    const style = FOUNDRY_FX.projectile.plasma.light!
    castLight(pool, 5, 8, white, shot, 0, 2)
    for (let i = 0; i < 20; i++) {
        beginLights(pool, 2, 0, 0, i * 16)
        castLight(pool, 10 + i, 8, white, style, i * 16, 1, 0)
    }
    assert.equal(pool.slots[1].x, 29)
    assert.equal(pool.slots[1].start, 0)
    assert.equal(pool.slots[0].power, 0)
    beginLights(pool, 2, 0, 0, 400)
    assert.equal(pool.slots[1].power, 0)
})

test('one-tile walls block opposite faces, floors and characters', () => {
    const map = grid('..#..', '..#..', '..#..', '#####')
    const pool = createLights(map, 1)
    castLight(pool, 52, 24, white, shot, 0, 2)
    illuminate(pool, 0)
    assert.ok(pool.faces.some((f) => f.nx === -1 && f.alpha))
    assert.ok(pool.faces.some((f) => f.ny === -1 && f.alpha))
    assert.ok(pool.faces.every((f) => f.x <= 64 || !f.alpha))
    assert.equal(visible(map, { x: 52, y: 24 }, { x: 105, y: 14 }), false)
})

test('one-tile platforms block light in both vertical directions', () => {
    const map = grid('#####', '.....', '#####', '.....', '#####')
    for (const y of [24, 56]) {
        const pool = createLights(map, 1)
        castLight(pool, 72, y, white, shot, 0, 2)
        illuminate(pool, 0)
        assert.ok(pool.faces.some((f) => f.ny === -1 && f.alpha))
        assert.ok(pool.faces.some((f) => f.ny === 1 && f.alpha))
        assert.ok(pool.faces.every((f) => Math.abs(f.y - y) <= 8 || !f.alpha))
        assert.equal(visible(map, { x: 72, y }, { x: 72, y: 80 - y }), false)
    }
})

test('30, 60 and 144 Hz agree on muzzle and explosion fades after dropped frames', () => {
    for (const theme of [
        FOUNDRY_FX,
        WIZARD_FX,
        NOIR_FX,
        CHRISTMAS_FX,
        SAKURA_FX,
        FOLKLORE_FX,
        FORTISSIMO_FX,
        WEDDING_FX,
        BUZZER_FX,
        CORAL_FX,
        PIZZA_FX,
    ]) {
        for (const style of [...Object.values(theme.muzzle), theme.explosion.rocket.light]) {
            const samples: number[] = []
            const early: number[] = []
            for (const hz of [30, 60, 144]) {
                const pool = createLights(grid('...', '###'), 1)
                castLight(pool, 40, 8, white, style, 0, style.attack ? 2 : 3)
                illuminate(pool, 0)
                for (let i = 1; i <= hz / 6; i++) {
                    if (i === Math.ceil(hz / 30)) {
                        beginLights(pool, 1, 40, 8, 1000 / 30)
                        illuminate(pool, 1000 / 30)
                        early.push(pool.faces[2].alpha)
                    }
                    const t = (i * 1000) / hz
                    beginLights(pool, 1, 40, 8, t)
                    illuminate(pool, t)
                }
                samples.push(pool.faces[2].alpha)
                beginLights(pool, 1, 40, 8, 600)
                illuminate(pool, 600)
                assert.ok(pool.faces.every((f) => !f.alpha))
            }
            assert.ok(Math.min(...early) > 0)
            assert.ok(Math.max(...early) - Math.min(...early) < 0.01)
            assert.ok(Math.max(...samples) - Math.min(...samples) < 1e-6)
        }
    }
})

test('a flash fills open space and stops inside the first wall it meets', () => {
    const map = grid('..#..', '..#..', '..#..', '#####')
    const size = (RAYS + 1) * 2
    const at = new Float32Array(size)
    const uv = new Float32Array(size)
    lightShape(map, 52, 24, 40, at, uv)
    const xs = at.filter((_, i) => i % 2 === 0)
    assert.ok(Math.max(...xs) >= 12 && Math.max(...xs) < 32)
    assert.equal(Math.min(...xs), -40)
    assert.ok(at.filter((_, i) => i % 2).every((y) => 24 + y < 64))
    assert.ok(uv.every((v) => v >= 0 && v <= 1))
})

test('a barrel tip inside a wall lights from the open side', () => {
    const map = grid('..#..', '..#..')
    const back = muzzleBackoff(map, 70, 8, 0)
    assert.ok(back > 6 && 70 - back < 64)
    assert.equal(muzzleBackoff(map, 40, 8, 0), 0)
    assert.ok(muzzleBackoff(map, 90, 8, Math.PI) >= 6)
})

function grid(...rows: string[]) {
    return {
        rows: rows.length,
        cols: rows[0].length,
        tileW: 32,
        tileH: 16,
        solid: (c: number, r: number) => rows[r]?.[c] === '#',
    }
}
