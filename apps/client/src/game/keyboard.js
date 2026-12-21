export function createKeyboardAim() {
    let direction = 0
    let last = 0
    let held = 0
    let pending = 0

    function distance(seconds) {
        const ramp = Math.min(0.2, seconds)
        return 24 * seconds + 156 * ((ramp * ramp) / 0.4 + seconds - ramp)
    }

    function advance(now) {
        const dt = Math.max(0, Math.min(50, now - last)) / 1000
        last = now
        pending += direction * (distance(held + dt) - distance(held))
        held += dt
    }

    return {
        change(next, now) {
            if (next === direction) return
            advance(now)
            direction = next
            held = 0
        },
        read(now) {
            advance(now)
            const radians = (pending * Math.PI) / 180
            pending = 0
            return radians
        },
        reset() {
            direction = last = held = pending = 0
        },
    }
}
