const MIN_DURATION = 2
const MAX_DURATION = 16

export class AimMotor {
    constructor(params, random) {
        this.params = params
        this.random = random
        this.move = null
        this.dwell = 0
    }

    reset() {
        this.move = null
        this.dwell = 0
    }

    step(pitch, targetPitch, targetSpeed) {
        const p = this.params
        let delta = targetSpeed * p.trackingGain
        const error = targetPitch - pitch

        if (!this.move && this.dwell > 0) this.dwell--
        if (!this.move && this.dwell === 0 && Math.abs(error) > p.aimSettle) {
            this.move = this.plan(error)
        }

        if (this.move) {
            const m = this.move
            m.tick++
            const now = minimumJerk(m.tick / m.duration)
            const before = minimumJerk((m.tick - 1) / m.duration)
            delta += m.amplitude * (now - before)
            if (m.tick >= m.duration) {
                this.move = null
                this.dwell = p.correctionDelay
            }
        }

        delta += gaussian(this.random) * p.tremor
        return clamp(delta, -p.aimMaxSpeed, p.aimMaxSpeed)
    }

    plan(error) {
        const p = this.params
        const size = Math.abs(error)
        const gain =
            1 + gaussian(this.random) * p.flickNoise - p.flickBias * Math.sign(this.random() - 0.3)
        const duration = Math.round(
            clamp(MIN_DURATION + 2.2 * Math.log2(1 + size / 0.04), MIN_DURATION, MAX_DURATION),
        )
        return { amplitude: error * gain, duration, tick: 0 }
    }
}

export function gaussian(random) {
    const u = Math.max(1e-9, random())
    const v = random()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function minimumJerk(t) {
    const x = clamp(t, 0, 1)
    return x * x * x * (10 - 15 * x + 6 * x * x)
}

function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v
}
