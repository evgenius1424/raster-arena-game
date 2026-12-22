import test from 'node:test'
import assert from 'node:assert/strict'
import { drawTimed, setClock } from './clock.js'

for (const [effect, life] of [
    ['rail', 12],
    ['shaft', 6],
    ['melee', 6],
    ['custom melee', 9],
    ['long rail', 31],
]) {
    test(effect + ' lifetime follows the render clock', () => {
        for (const hz of [60, 120, 144, 240]) {
            let frame = 0,
                starts = 0
            setClock(() => 1234 + (frame * 1000) / hz)
            const list = [{ life }]
            const duration = (life * 1000) / 60
            while (list.length && frame <= hz) {
                drawTimed(list, (item, first) => {
                    if (first) starts++
                    if (hz === 60) assert.ok(Math.abs(item.age - frame - 1) < 1e-8)
                    assert.ok(item.age >= 1 && item.age <= life)
                })
                if (list.length) frame++
            }
            assert.equal(starts, 1)
            assert.equal(frame, Math.ceil((duration * hz) / 1000))
        }
    })
}
