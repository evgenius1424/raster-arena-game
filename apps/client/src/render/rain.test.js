import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { openFloors } from '../themes/grid'
import { rainPaths, sampleDrop, traceDrop } from './rain'
import { resolveQuality, parseFx } from './quality'
import { seedVisualRandom, visualRandom } from './random'

const style = { amount: 112, slant: -0.065, splashMs: 105, color: 1, shade: 2 }

test('skip the entire roof, stop at the overhang and let gaps through', () => {
    const map = grid('######', '##...#', '#.#..#', '#...##', '####.#')
    assert.deepEqual([...openFloors(map)], [-1, 4, 2, 4, 3, -1])
    assert.equal(openFloors(map), openFloors(map))
    assert.equal(traceDrop(map, 48, 0).start, 32)
    assert.equal(traceDrop(map, 80, 0).end, 32)
    assert.equal(traceDrop(map, 112, 0).end, 64)
    assert.equal(traceDrop(map, 5, 0), undefined)
    assert.deepEqual([...openFloors(grid('##', '#.', '#.'))], [-1, -1])
})

test('reject a slanted path entering the side of a roof or the dry space below it', () => {
    const map = grid('####', '#..#', '#.##', '#..#', '#..#', '####')
    assert.equal(traceDrop(map, 55, 0.4), undefined)
    assert.equal(traceDrop(map, 38, 0.5), undefined)
    assert.equal(traceDrop(map, 60, 0.5).end, 32)
})

for (const name of ['crucible', 'spire']) {
    const rows = readFileSync(
        new URL('../../public/maps/' + name + '.txt', import.meta.url),
        'utf8',
    )
        .trimEnd()
        .split(/\r?\n/)
    const map = grid(...rows)
    test(name + ' has 18 open floors and every drop stays in open air until contact', () => {
        const floors = openFloors(map)
        assert.equal(floors.filter((r) => r >= 0).length, 18)
        for (let seed = 1; seed <= 5; seed++) {
            const paths = rainPaths(map, seed, style)
            assert.equal(paths.length, style.amount)
            for (const path of paths) {
                const p = {}
                for (let y = path.start; y < path.end; y += 0.5) {
                    const x = path.x + (y - path.start) * path.slant
                    const col = Math.floor(x / map.tileW)
                    assert.ok(!map.solid(col, Math.floor(y / map.tileH)))
                    assert.ok(y < floors[col] * map.tileH)
                }
                sampleDrop(path, path.period - path.offset + path.duration + 1, p)
                assert.equal(p.y, path.end)
                const col = Math.floor(p.x / map.tileW)
                assert.equal(floors[col] * map.tileH, p.y)
                assert.equal(map.solid(col, p.y / map.tileH - 1), false)
                assert.equal(map.solid(col, p.y / map.tileH), true)
            }
        }
    })
    test(name + ' positions agree at 60 and 144 Hz across multiple cycles', () => {
        seedVisualRandom(42)
        const expected = visualRandom()
        seedVisualRandom(42)
        const paths = rainPaths(map, 73, style)
        assert.equal(visualRandom(), expected)
        assert.deepEqual(paths, rainPaths(map, 73, style))
        for (const path of paths) {
            const a = {},
                b = {}
            for (let frame = 0; frame <= 60 * 4; frame++) {
                sampleDrop(path, (frame * 1000) / 60, a)
                if (frame % 5) continue
                sampleDrop(path, ((frame / 5) * 12 * 1000) / 144, b)
                assert.deepEqual(a, b)
            }
        }
    })
}

test('rain follows the live quality flags', () => {
    for (const profile of ['low', 'high', 'ultra']) {
        assert.equal(resolveQuality(profile).fx.rain, profile !== 'low')
        assert.equal(resolveQuality(profile, parseFx('-rain')).fx.rain, false)
    }
})

function grid(...rows) {
    return {
        cols: rows[0].length,
        rows: rows.length,
        tileW: 32,
        tileH: 16,
        solid: (x, y) => /[012#]/.test(rows[y]?.[x] ?? '#'),
    }
}
