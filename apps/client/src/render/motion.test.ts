import test from 'node:test'
import assert from 'node:assert/strict'
import {
    noteHit,
    hitDirection,
    flinch,
    bootAngle,
    createMotion,
    updateMotion,
    updateWeapon,
    muzzle,
    RECOIL,
} from './motion'
import { FOUNDRY_SIZES } from '../themes/foundry/character.ts'
import { WIZARD_SIZES } from '../themes/wizard/character.ts'
import type { Player } from '../game/player'
import type { CharacterSizes } from '../themes/types'

for (const sizes of [FOUNDRY_SIZES, WIZARD_SIZES]) {
    test('locked stance and level gait, stride ' + sizes.stride, () => {
        for (const hz of [60, 144])
            for (const facing of [-1, 1])
                for (const crouch of [false, true]) {
                    const m = createMotion()
                    let anchor = 0,
                        plants = 0
                    let hip: number | undefined, head: number | undefined
                    for (let i = 0; i < 3 * hz; i++) {
                        const x = (i * 150) / hz
                        updateMotion(
                            m,
                            { velocityX: 3, crouch },
                            { x, y: 0 },
                            sizes,
                            facing,
                            true,
                            Infinity,
                            60 / hz,
                            (1000 * i) / hz,
                        )
                        const foot = m.supportFront ? m.front : m.back
                        if (!i || m.plant) {
                            anchor = x + foot.x * facing
                            plants++
                        }
                        assert.ok(Math.abs(x + foot.x * facing - anchor) < 1)
                        assert.equal(foot.y, 0)
                        if (i > hz) {
                            const neck = m.hipY - Math.cos(m.lean) * (sizes.torso + sizes.neck)
                            hip ??= m.hipY
                            head ??= neck
                            assert.ok(
                                Math.abs(hip - m.hipY) < 0.00001 && Math.abs(head - neck) < 0.00001,
                            )
                        }
                    }
                    assert.ok(plants > 20)
                }
    })
    test(
        '60 and 144 Hz match through acceleration, reversal and stop, stride ' + sizes.stride,
        () => {
            const a = sample(60, sizes),
                b = sample(144, sizes)
            for (let i = 0; i < a.length; i++)
                for (let j = 0; j < a[i].length; j++)
                    assert.ok(Math.abs(a[i][j] - b[i][j]) < 0.5, JSON.stringify([i, j, a[i], b[i]]))
        },
    )
}
test('reset locks after jump, correction and respawn', () => {
    const m = createMotion()
    const frame = (x: number, vy = 0, dist = Infinity, reset = false) =>
        updateMotion(
            m,
            { velocityX: 3, velocityY: vy },
            { x, y: 0 },
            FOUNDRY_SIZES,
            1,
            !vy,
            dist,
            1,
            100,
            reset,
        )
    frame(0)
    frame(3)
    frame(6, -6)
    assert.equal(m.direction, 0)
    assert.equal(m.back.y, 0)
    for (let i = 0; i < 8; i++) frame(9, 5)
    const high = m.front.y
    frame(10, 5, 4)
    assert.ok(m.front.y < high)
    frame(13)
    assert.ok(m.landing && m.impact > 2)
    frame(130)
    assert.ok(Math.abs(m.anchor - 130) < 10 && !m.plant)
    frame(132, 0, Infinity, true)
    assert.equal(m.impact, 0)
    assert.equal(m.anchor, 135.5)
})
test('main muzzle and rotation through kick, recovery and wall crop', () => {
    const lengths = [11, 20, 21, 19, 24, 28, 21, 21, 25]
    assert.equal(RECOIL.length, lengths.length)
    for (const [id, length] of lengths.entries())
        for (const facing of [-1, 1])
            for (const angle of [-Math.PI / 2, -0.55, 0, 0.7, Math.PI / 2])
                for (const grip of [
                    { x: 1, y: -3 },
                    { x: 7.5, y: 6.5 },
                ]) {
                    const m = createMotion()
                    m.facing = facing
                    const pos = { x: 132, y: 77 }
                    for (let i = 0; i < 20; i++) {
                        updateWeapon(m, id, i === 0 ? 10 : 0, 1)
                        muzzle(m, pos, grip, angle, length, i % 2 ? 10 : Infinity)
                        assert.equal(m.rotation, angle)
                        assert.equal(m.aimX, pos.x + (grip.x + Math.cos(angle) * length) * facing)
                        assert.equal(m.aimY, pos.y + grip.y + Math.sin(angle) * length)
                        const spec = RECOIL[id]
                        assert.ok(
                            Math.abs(m.recoil - spec.kick * Math.exp((-3 * i) / spec.recovery)) <
                                0.0001,
                        )
                        assert.ok(
                            Math.abs(
                                (m.tipX - grip.x) * Math.sin(angle) -
                                    (m.tipY - grip.y) * Math.cos(angle),
                            ) < 1e-8,
                        )
                    }
                }
})
test('incoming direction, knockback fallback and heavy flinch recovery', () => {
    const p = { x: 100, velocityX: -2 } as Player
    noteHit(p, { x: 40 } as Player)
    assert.equal(hitDirection(p, 0), 1)
    assert.equal(hitDirection(p, 0), -1)
    assert.ok(flinch(25, 1, 0) > flinch(24, 1, 0))
    assert.ok(Math.abs(flinch(40, -1, 300)) < 0.005)
})

test('reversing at the same position keeps both feet continuous and a snap cannot retrigger fire', () => {
    const m = createMotion()
    for (let x = 0; x <= 8; x += 2)
        updateMotion(m, { velocityX: 3 }, { x, y: 0 }, FOUNDRY_SIZES, 1, true, Infinity, 1, 100)
    const before = [m.front.x, m.front.y, m.back.x, m.back.y]
    updateWeapon(m, 2, 12, 1)
    updateMotion(m, { velocityX: -3 }, { x: 8, y: 0 }, FOUNDRY_SIZES, 1, true, Infinity, 1, 110)
    assert.deepEqual([m.front.x, m.front.y, m.back.x, m.back.y], before)
    updateMotion(m, { velocityX: -3 }, { x: 54, y: 0 }, FOUNDRY_SIZES, 1, true, Infinity, 1, 120)
    updateWeapon(m, 2, 11, 1)
    assert.ok(!m.fired)
})

test('a hard landing or a wall stop at 30 fps is not mistaken for a teleport', () => {
    const m = createMotion()
    const frame = (x: number, y: number, vx: number, vy: number, grounded: boolean) =>
        updateMotion(
            m,
            { velocityX: vx, velocityY: vy },
            { x, y },
            FOUNDRY_SIZES,
            1,
            grounded,
            Infinity,
            2,
            100,
        )
    frame(0, 0, 3, 5, false)
    frame(6, 10, 3, 5, false)
    frame(12, 20, 3, 0, true)
    assert.ok(m.landing && m.impact > 2)
    const walk = m.walk
    frame(18, 20, 0, 0, true)
    assert.ok(m.walk > 0 && m.walk < 1 && walk > 0)
})

function sample(hz: number, s: CharacterSizes) {
    const m = createMotion(),
        out: number[][] = []
    for (let i = 0; i <= hz * 3; i++) {
        const t = i / hz,
            x = 132 * Math.min(t, Math.max(0, 2 - t))
        updateMotion(
            m,
            { crouch: t > 0.5 && t <= 1.5, velocityX: t <= 1 ? 3 : t <= 2 ? -3 : 0 },
            { x, y: 0 },
            s,
            1,
            true,
            Infinity,
            i ? 60 / hz : 0,
            t * 1000,
        )
        if (i % (hz / 12) === 0)
            out.push([
                m.front.x,
                m.front.y,
                m.back.x,
                m.back.y,
                m.hipX,
                m.hipY,
                m.lean * s.torso,
                m.headX,
                m.armX,
                m.sway * 12,
            ])
    }
    return out
}

test('hair and capes stream behind a runner, settle at rest and reset on a teleport', () => {
    for (const facing of [-1, 1]) {
        const m = createMotion()
        let x = 0
        const run = (vx: number, frames: number) => {
            for (let i = 0; i < frames; i++) {
                x += vx
                const player = { velocityX: vx }
                updateMotion(m, player, { x, y: 0 }, FOUNDRY_SIZES, facing, true, Infinity, 1, i)
                assert.ok(m.trailSway >= -0.12 && m.tipSway >= -0.12)
            }
        }
        run(3 * facing, 60)
        assert.ok(m.trailSway > 0.4 && m.tipSway > m.trailSway)
        run(0, 120)
        assert.ok(Math.abs(m.trailSway) < 0.01 && Math.abs(m.tipSway) < 0.01)
        run(3 * facing, 60)
        x += 500
        run(0, 1)
        assert.ok(Math.abs(m.trailSway) < 0.01 && Math.abs(m.tipSway) < 0.01)
    }
})

test('boots stay flat on the floor and roll only as far as the lifted toe allows', () => {
    for (const shin of [-1.4, -0.4, 0.4, 1.4]) {
        for (let lift = 0; lift <= 10; lift += 0.25) {
            const angle = bootAngle(shin, lift)
            assert.ok(Math.abs(Math.sin(angle)) * 6.7 <= lift)
            if (lift === 0) assert.ok(angle === 0)
            else assert.equal(Math.sign(angle), Math.sign(shin))
        }
    }
})

test('Foundry keeps the takeoff stride, then tucks and settles both boots at rest', () => {
    const m = createMotion()
    const step = (x: number, vx: number, vy: number) =>
        updateMotion(
            m,
            { velocityX: vx, velocityY: vy },
            { x, y: 0 },
            FOUNDRY_SIZES,
            1,
            vy === 0,
            Infinity,
            1,
            100,
        )
    for (let x = 0; x <= 24; x += 3) step(x, 3, 0)
    const front = m.front.x,
        back = m.back.x
    step(27, 3, -6)
    assert.equal(m.front.x, front)
    assert.equal(m.back.x, back)
    for (let i = 0; i < 6; i++) step(30 + 3 * i, 3, -4)
    assert.ok(m.front.y > m.back.y && m.front.x > m.back.x)
    step(48, 3, 5)
    step(51, 0, 0)
    assert.ok(m.landing && m.front.y === 0 && m.back.y === 0)
})
