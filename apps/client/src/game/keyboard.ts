const DEGREE = Math.PI / 180

export const FINE_AIM_SPEED = 45 * DEGREE
export const STEADY_AIM_SPEED = 149 * DEGREE
export const FINE_AIM_SECONDS = 0.1
export const AIM_RAMP_SECONDS = 0.05

export function createKeyboardAim() {
    let direction = 0
    let last = 0
    let held = 0
    let pending = 0

    function advance(now: number) {
        const dt = Math.max(0, Math.min(50, now - last)) / 1000
        last = now
        if (!direction) return
        pending += direction * (turnAfter(held + dt) - turnAfter(held))
        held += dt
    }

    return {
        change(next: number, now: number) {
            if (next === direction) return
            advance(now)
            direction = next
            held = 0
        },
        read(now: number) {
            advance(now)
            const radians = pending
            pending = 0
            return radians
        },
        reset() {
            direction = last = held = pending = 0
        },
    }
}

function turnAfter(seconds: number) {
    const sinceFine = Math.max(0, seconds - FINE_AIM_SECONDS)
    const ramp = Math.min(AIM_RAMP_SECONDS, sinceFine)
    const boosted = (ramp * ramp) / (2 * AIM_RAMP_SECONDS) + sinceFine - ramp
    return FINE_AIM_SPEED * seconds + (STEADY_AIM_SPEED - FINE_AIM_SPEED) * boosted
}
