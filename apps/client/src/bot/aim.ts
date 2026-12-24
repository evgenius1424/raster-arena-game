import type { BotParams } from './params'
import type { Rng } from '../core/random'

const MIN_DURATION = 2
const MAX_DURATION = 16

interface Flick {
    amplitude: number
    duration: number
    tick: number
}

export class AimMotor {
    params!: BotParams
    private readonly move: Flick = { amplitude: 0.5, duration: 0, tick: 0 }
    private moving = false
    private dwell = 0

    constructor(private readonly random: Rng) {}

    reset() {
        this.moving = false
        this.dwell = 0
    }

    step(pitch: number, targetPitch: number, targetSpeed: number) {
        const p = this.params
        let delta = targetSpeed * p.trackingGain
        const error = targetPitch - pitch

        if (!this.moving && this.dwell > 0) this.dwell--
        if (!this.moving && this.dwell === 0 && Math.abs(error) > p.aimSettle) {
            this.plan(error)
        }

        if (this.moving) {
            const m = this.move
            m.tick++
            const now = minimumJerk(m.tick / m.duration)
            const before = minimumJerk((m.tick - 1) / m.duration)
            delta += m.amplitude * (now - before)
            if (m.tick >= m.duration) {
                this.moving = false
                this.dwell = p.correctionDelay
            }
        }

        delta += gaussian(this.random) * p.tremor
        return clamp(delta, -p.aimMaxSpeed, p.aimMaxSpeed)
    }

    plan(error: number) {
        const p = this.params
        const size = Math.abs(error)
        const gain =
            1 + gaussian(this.random) * p.flickNoise - p.flickBias * Math.sign(this.random() - 0.3)
        const duration = Math.round(
            clamp(MIN_DURATION + 2.2 * Math.log2(1 + size / 0.04), MIN_DURATION, MAX_DURATION),
        )
        this.move.amplitude = error * gain
        this.move.duration = duration
        this.move.tick = 0
        this.moving = true
    }
}

export function gaussian(random: Rng) {
    const u = Math.max(1e-9, random())
    const v = random()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function minimumJerk(t: number) {
    const x = clamp(t, 0, 1)
    return x * x * x * (10 - 15 * x + 6 * x * x)
}

function clamp(v: number, min: number, max: number) {
    return v < min ? min : v > max ? max : v
}
