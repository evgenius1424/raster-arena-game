export const KEY_AIM_SPEED = 2.6

export function createKeyboardAim() {
    let direction = 0
    let last = 0
    let pending = 0

    function advance(now) {
        const dt = Math.max(0, Math.min(50, now - last)) / 1000
        last = now
        pending += direction * KEY_AIM_SPEED * dt
    }

    return {
        change(next, now) {
            if (next === direction) return
            advance(now)
            direction = next
        },
        read(now) {
            advance(now)
            const radians = pending
            pending = 0
            return radians
        },
        reset() {
            direction = last = pending = 0
        },
    }
}
