import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRagdoll, startRagdoll, advanceRagdoll, blastRagdoll } from './ragdoll'

for (const map of ['crucible', 'spire', 'bornagain', 'facecontrol', 'overlook', 'caldera'])
    test(map + ' ragdoll constraints and sleep', () => {
        const rows = readFileSync(
            new URL('../../public/maps/' + map + '.txt', import.meta.url),
            'utf8',
        )
            .trimEnd()
            .split('\n')
        const grid = {
            tileW: 32,
            tileH: 16,
            solid: (x: number, y: number) => /[012]/.test(rows[y]?.[x] ?? '0'),
        }
        let seed = 42
        const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
        for (let n = 0; n < 200; n++) {
            let c: number, r: number
            do {
                c = Math.floor(random() * rows[0].length)
                r = Math.floor(random() * rows.length)
            } while (grid.solid(c, r) || grid.solid(c, r - 1) || grid.solid(c, r + 1))
            const x = c * 32 + 11 + random() * 10,
                y = r * 16
            const d = createRagdoll()
            const facing = n % 4 < 2 ? 1 : -1
            const pose = [
                [0, 0],
                [0, -13],
                [0, -14],
                [-2, -6],
                [5, -5],
                [2, -6],
                [9, -7],
                [4, 10],
                [0, 21],
                [6, 9],
                [4, 20],
            ]
            d.points.forEach((p, i) => {
                p.x = x + facing * pose[i][0]
                p.y = y + pose[i][1]
            })
            startRagdoll(
                d,
                grid,
                { torso: 13, neck: 1.5, thigh: 11, shin: 11, upperArm: 7.5, foreArm: 7 },
                facing,
                random() * 20 - 10,
                random() * 16 - 8,
                n % 2 ? 1 : -1,
                [1, 4, 5][n % 3],
            )
            const other = { ...d, points: structuredClone(d.points) }
            for (let i = 1; i <= 60; i++) {
                advanceRagdoll(d, (i * 1000) / 60)
                assert.ok(Math.abs(d.points[0].x - x) <= 128)
                for (const [j, p] of d.points.entries()) {
                    assert.ok(
                        !grid.solid(Math.floor(p.x / 32), Math.floor(p.y / 16)),
                        n + ' tile ' + j,
                    )
                    if (!j) continue
                    const a = d.points[p.parent]
                    assert.ok(Math.abs(Math.hypot(p.x - a.x, p.y - a.y) / p.length - 1) < 0.03)
                    if (j === 1 || j === 3 || j === 5) continue
                    const delta =
                        Math.atan2(p.y - a.y, facing * (p.x - a.x)) -
                        (p.parent ? a.angle : d.points[1].angle + Math.PI)
                    const bend = Math.atan2(Math.sin(delta), Math.cos(delta))
                    const [lo, hi] =
                        j === 2
                            ? [-0.72, 0.72]
                            : j < 7
                              ? [-2.62, -0.06]
                              : j % 2
                                ? [-2.22, 0.55]
                                : [0.06, 2.52]
                    assert.ok(bend >= lo - 1e-6 && bend <= hi + 1e-6, n + ' ' + j + ' ' + bend)
                }
            }
            for (let i = 1; i <= 144; i++) advanceRagdoll(other, (i * 1000) / 144)
            for (const body of [d, other]) advanceRagdoll(body, 1400)
            assert.equal(advanceRagdoll(d, 1450), false)
            assert.deepEqual(d.points, other.points)
            if (!n) {
                blastRagdoll(d, d.points[0].x - 1, d.points[0].y, 100)
                assert.ok(d.pushed)
                advanceRagdoll(d, 1500)
                assert.notDeepEqual(d.points, other.points)
            }
        }
    })
