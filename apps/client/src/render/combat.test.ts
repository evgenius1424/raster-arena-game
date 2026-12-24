import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, acquire, releaseMissing, profiles, type Strip } from './trails'
import { hitFace, createMarks, clearMarks, mark, ringDiameter } from './combat'
import { materialAt, materials } from '../themes/materials'
import type { ProjectileKind } from '../themes/types'

const grid = {
    cols: 4,
    rows: 4,
    tileW: 32,
    tileH: 16,
    solid: (c: number, r: number) => r === 1 && c === 1,
}

test('the incoming direction resolves corners and air has no face', () => {
    assert.equal(hitFace(grid, 'wizard', 32, 16, 1, 0)!.nx, -1)
    assert.equal(hitFace(grid, 'wizard', 32, 16, 0, 1)!.ny, -1)
    assert.equal(hitFace(grid, 'wizard', 48, 32)!.ny, 1)
    assert.equal(hitFace(grid, 'wizard', 64, 24)!.nx, 1)
    assert.equal(hitFace(grid, 'foundry', 48, 16)!.material, materialAt(grid, 'foundry', 1, 1))
    assert.equal(hitFace(grid, 'foundry', 9, 9), null)
})

test('a platform is one material end to end and walls keep the base material', () => {
    const rows = ['.......', '.###.#.', '.....#.', '.##....', '.......', '#######']
    const map = {
        cols: 7,
        rows: 6,
        tileW: 32,
        tileH: 16,
        solid: (c: number, r: number) => rows[r]?.[c] === '#',
    }
    for (const theme of [
        'foundry',
        'wizard',
        'noir',
        'christmas',
        'sakura',
        'folklore',
        'fortissimo',
        'wedding',
        'buzzer',
        'coral',
    ]) {
        const at = (c: number, r: number) => materialAt({ ...map }, theme, c, r)
        assert.equal(at(1, 1), at(3, 1))
        assert.equal(at(1, 3), at(2, 3))
        assert.equal(at(5, 1), materials[theme][0])
        assert.equal(hitFace(map, theme, 176, 16, 0, 1)!.material, materials[theme][0])
        assert.equal(at(5, 2), materials[theme][0])
    }
})

test('marks stay inside the tile, wrap at 64 and clear on rebake', () => {
    const pool = createMarks()
    mark(pool, null, grid, 0, true)
    assert.equal(pool.next, 0)
    for (let i = 0; i < 200; i++) {
        const x = i % 2 ? 32 : 64,
            y = i % 4 < 2 ? 16 : 32
        mark(pool, hitFace(grid, 'wizard', x, y, i % 3, 1), grid, i, i % 2 === 1)
    }
    assert.equal(pool.slots.filter((s) => s.active).length, 64)
    for (const s of pool.slots) {
        assert.ok(s.x >= 32 && s.x + s.width <= 64 && s.width > 0)
        assert.ok(s.y >= 19 && s.y + s.height <= 32 && s.height > 0)
    }
    clearMarks(pool)
    assert.equal(pool.slots.filter((s) => s.active).length, 0)
})

test('ring peak and outer edge are within one short tile of splash', () => {
    for (const radius of [10, 60, 65]) {
        const edge = ringDiameter(radius) / 2
        assert.ok(Math.abs(edge - radius) <= grid.tileH)
        assert.ok(Math.abs(edge * (0.55 + 0.45 * 0.6) - radius) < 0.001)
    }
})

test('each strip has identical shape after the same travel at 30, 60 and 144 Hz', () => {
    for (const kind of Object.keys(profiles) as ProjectileKind[]) {
        const shapes = [30, 60, 144].map((hz) => {
            const slot = { id: null } as Strip
            for (let i = 0; i <= hz / 6; i++)
                advance(slot, 1, kind, (i * 150) / hz, (i * 200) / hz, 3, 4, (i * 1000) / hz)
            return [slot.width, slot.length, slot.angle].map((v) => v.toFixed(5))
        })
        assert.deepEqual(shapes[0], shapes[1])
        assert.deepEqual(shapes[1], shapes[2])
    }
})

test('corrections, removal and reuse cannot join disconnected positions', () => {
    const slot = { id: null as number | null, sprite: { visible: true } } as Strip,
        pool = [slot]
    advance(slot, 2, 'rocket', 0, 0, 4, 0, 0)
    advance(slot, 2, 'rocket', 5, 0, 4, 0, 25)
    assert.equal(slot.length, 5)
    advance(slot, 2, 'rocket', 600, 0, 4, 0, 42)
    assert.equal(slot.length, 0)
    releaseMissing(pool)
    assert.equal(acquire(pool, 2), slot)
    releaseMissing(pool)
    assert.equal(slot.sprite.visible, false)
    assert.equal(slot.id, null)
    assert.equal(acquire(pool, 3), slot)
    advance(slot, 3, 'rocket', 605, 0, 4, 0, 60)
    assert.equal(slot.length, 0)
})
