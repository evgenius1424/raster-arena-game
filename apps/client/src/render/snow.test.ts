import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { openFloors } from '../themes/grid'
import { flightAt, type FlightSpot } from './flight'
import { rainPaths, sampleFlake, type DropPoint } from './rain'
import { twinkle } from './twinkle'

const style = {
    amount: 100,
    slant: -0.06,
    splashMs: 900,
    color: 1,
    shade: 2,
    snow: { sway: 5, minSpeed: 0.016, maxSpeed: 0.03 },
}
const flyover = { crossMs: 24000, everyMs: 58000, y: 100, bob: 9 }

for (const name of ['crucible', 'spire', 'bornagain', 'facecontrol', 'overlook', 'caldera']) {
    test(`${name}: flakes stay in open air, land on open floors and never fall fast`, () => {
        const map = load(name)
        const floors = openFloors(map)
        const paths = rainPaths(map, 5, style)
        assert.equal(paths.length, style.amount)
        const p = {} as DropPoint
        for (const path of paths) {
            const begin = path.period - path.offset
            assert.ok((path.end - path.start) / path.duration <= style.snow.maxSpeed)
            for (let t = 1; t < path.duration; t += 50) {
                sampleFlake(path, begin + t, style.snow.sway, p)
                const col = Math.floor(p.x / map.tileW)
                assert.ok(p.y <= floors[col] * map.tileH)
                assert.ok(!map.solid(col, Math.floor(p.y / map.tileH)))
            }
            sampleFlake(path, begin + path.duration + 1, style.snow.sway, p)
            assert.equal(p.y, floors[Math.floor(p.x / map.tileW)] * map.tileH)
        }
    })
}

test('bulbs twinkle slowly, go dark after a blast and come back', () => {
    const bulb = { phase: 1, out: 1000, back: 900 }
    assert.ok(twinkle(900, bulb) > 0.3)
    assert.equal(twinkle(1500, bulb), 0)
    assert.ok(twinkle(2030, bulb) > 0 && twinkle(2030, bulb) < 0.6)
    const idle = { phase: 0, out: -Infinity, back: 0 }
    for (let t = 0; t < 9000; t += 16) {
        assert.ok(twinkle(t, idle) >= 0.36 && twinkle(t, idle) <= 1)
        assert.ok(Math.abs(twinkle(t + 16, idle) - twinkle(t, idle)) < 0.01)
    }
})

test('the sleigh stays inside the map, fades at both ends and then rests', () => {
    const out = {} as FlightSpot
    assert.equal(flightAt(0, flyover, 640, 50, out).alpha, 0)
    for (let t = 9000; t < 33000; t += 100) {
        flightAt(t, flyover, 640, 50, out)
        assert.ok(out.x >= 50 && out.x <= 590)
    }
    assert.ok(out.alpha > 0 && out.alpha < 0.1)
    assert.equal(flightAt(21000, flyover, 640, 50, out).alpha, 1)
    assert.equal(flightAt(33001, flyover, 640, 50, out).alpha, 0)
    assert.equal(flightAt(9000 + 58000, flyover, 640, 50, out).x, 50)
})

function load(name: string) {
    const rows = readFileSync(new URL(`../../public/maps/${name}.txt`, import.meta.url), 'utf8')
        .trimEnd()
        .split(/\r?\n/)
    return {
        cols: rows[0].length,
        rows: rows.length,
        tileW: 32,
        tileH: 16,
        solid: (x: number, y: number) => /[012#]/.test(rows[y]?.[x] ?? '#'),
    }
}
