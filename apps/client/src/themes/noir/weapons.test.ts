import { test } from 'node:test'
import assert from 'node:assert/strict'
import { arsenal } from './weapons'

test('all nine weapons put the hands behind the barrel tip inside the canvas', () => {
    assert.equal(arsenal.length, 9)
    for (const [id, { width, sockets }] of arsenal.entries()) {
        const { rearGrip, frontGrip, muzzle } = sockets
        assert.equal(muzzle.x, width - 1)
        assert.equal(muzzle.x - rearGrip.x, [11, 20, 21, 19, 24, 28, 21, 21, 25][id])
        assert.equal(frontGrip === null, id === 0 || id === 6)
        let prev = -1
        for (const point of [rearGrip, frontGrip, muzzle]) {
            if (!point) continue
            assert.ok(point.x > prev && point.x < width && point.y >= 0 && point.y < 20)
            prev = point.x
        }
    }
})
