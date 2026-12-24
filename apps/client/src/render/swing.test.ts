import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { push, swing } from './swing'
import type { Design } from '../themes/props'
import { placeProps } from '../themes/props'

const grid = { tileW: 32, tileH: 16, solid: () => false }
const prop = () => ({ angle: 0, speed: 0, x: 100, y: 16, length: 28, weight: 0.85 })

test('ten blasts stay bounded and settle at either frame rate', () => {
    function run(hz: number) {
        const p = prop()
        for (let n = 0; n < 10; n++) push(p, grid, 66, 35, 110, 1)
        let sample = 0
        for (let i = 1; i <= 1.5 * hz; i++) {
            swing(p, 1 / hz)
            assert.ok(Math.abs(p.angle) <= (35 * Math.PI) / 180)
            if (i === hz / 4) sample = p.angle
        }
        assert.equal(p.angle, 0)
        assert.ok(sample < 0)
        return sample
    }
    assert.ok(Math.abs(run(60) - run(144)) < 1e-10)
})
test('a tile between the blast and the prop blocks the impulse', () => {
    const p = prop()
    push(p, { ...grid, solid: (c) => c === 2 }, 55, 35, 110, 1)
    assert.equal(p.speed, 0)
})
for (const name of ['crucible', 'spire', 'bornagain', 'facecontrol', 'overlook', 'caldera'])
    test(name + ' prop anchors are repeatable and clear', () => {
        const rows = readFileSync(
            new URL('../../public/maps/' + name + '.txt', import.meta.url),
            'utf8',
        )
            .trimEnd()
            .split('\n')
        const map = {
            ...grid,
            cols: rows[0].length,
            rows: rows.length,
            solid: (c: number, r: number) => '012'.includes(rows[r]?.[c] ?? '0'),
            team: () => null,
            reserved: (c: number, r: number) => !'012 '.includes(rows[r]?.[c] ?? ' '),
        }
        const designs = [62, 16, 40, 28, 16, 16].map((width) => ({
            width,
            length: width === 16 ? 35 : 24,
        })) as Design[]
        const sites = placeProps(map, 17, [], designs)
        assert.deepEqual(sites, placeProps(map, 17, [], designs))
        assert.ok(sites.length >= 4)
        for (const { x, y, design } of sites)
            for (let i = x - design.width / 2; i < x + design.width / 2; i++)
                for (let j = y; j < y + design.length; j++) {
                    const c = Math.floor(i / 32),
                        r = Math.floor(j / 16)
                    assert.ok(!map.solid(c, r) && !map.reserved(c, r))
                }
    })
