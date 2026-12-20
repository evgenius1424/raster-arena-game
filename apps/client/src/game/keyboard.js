// Integrate between key transitions as well as frames so short taps survive slow frames.
export function createKeyboardAim() {
    let direction = 0
    let last = 0
    let held = 0
    let pending = 0

    // Start at 24 degrees/s, then ramp to 180 degrees/s over 200 ms.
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

export function selectWeapon(player, commands) {
    let slot = player.currentWeapon
    let selected = -1
    const count = player.weapons.length
    for (const code of commands) {
        if (code.startsWith('Digit')) {
            const index = Number(code.slice(5)) - 1
            if (player.weapons[index]) selected = slot = index
            continue
        }
        const step = code === 'KeyQ' || code === 'Comma' ? -1 : 1
        for (let i = 1; i < count; i++) {
            const next = (slot + step * i + count) % count
            if (player.weapons[next] && player.ammo[next] !== 0) {
                selected = slot = next
                break
            }
        }
    }
    return selected
}
