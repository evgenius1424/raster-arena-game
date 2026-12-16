import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
    blobMask,
    createRng,
    E,
    hex,
    N,
    NE,
    neighborMask,
    packAtlas,
    parseGrid,
    PixelBuffer,
    S,
    W,
} from './index.ts'

const RED = hex('#ff0000')
const BLUE = hex('#0000ff')

test('parseGrid maps characters and strips indentation', () => {
    const buf = parseGrid(
        `
        .r.
        rbr
        `,
        { r: RED, b: BLUE },
    )
    assert.equal(buf.width, 3)
    assert.equal(buf.height, 2)
    assert.equal(buf.get(0, 0), 0)
    assert.equal(buf.get(1, 0), RED)
    assert.equal(buf.get(1, 1), BLUE)
})

test('parseGrid rejects unknown characters', () => {
    assert.throws(() => parseGrid('x', {}), /Unknown grid character/)
})

test('outline surrounds solid pixels only', () => {
    const buf = new PixelBuffer(3, 3)
    buf.set(1, 1, RED)
    buf.outline(BLUE)
    assert.equal(buf.get(1, 0), BLUE)
    assert.equal(buf.get(0, 0), 0)
    assert.equal(buf.get(1, 1), RED)
})

test('rng is deterministic per seed', () => {
    const a = createRng(42)
    const b = createRng(42)
    const c = createRng(43)
    const seqA = [a(), a(), a()]
    assert.deepEqual(seqA, [b(), b(), b()])
    assert.notDeepEqual(seqA, [c(), c(), c()])
})

test('neighborMask and blobMask drop unsupported corners', () => {
    const solid = new Set(['1,0', '1,1', '2,1'])
    const at = (c: number, r: number) => solid.has(`${c},${r}`)
    const mask = neighborMask(at, 1, 1)
    assert.equal(mask, N | E)
    const lonely = blobMask(NE | N)
    assert.equal(lonely, N)
    assert.equal(blobMask(N | E | NE | S | W), N | E | NE | S | W)
})

test('packAtlas places every sprite without overlap', () => {
    const items = Array.from({ length: 30 }, (_, i) => ({
        id: `s${i}`,
        width: 10 + (i % 7) * 5,
        height: 8 + (i % 5) * 6,
    }))
    const layout = packAtlas(items, 128)
    const rects = [...layout.rects.values()]
    assert.equal(rects.length, items.length)
    for (const a of rects) {
        assert.ok(a.x + a.width <= layout.width && a.y + a.height <= layout.height)
        for (const b of rects) {
            if (a === b) continue
            const overlap =
                a.x < b.x + b.width &&
                b.x < a.x + a.width &&
                a.y < b.y + b.height &&
                b.y < a.y + a.height
            assert.ok(!overlap, `${a.id} overlaps ${b.id}`)
        }
    }
})
