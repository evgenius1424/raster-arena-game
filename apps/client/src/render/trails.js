export const profiles = {
    rocket: { width: 7, length: 44, ticks: 9 },
    plasma: { width: 4, length: 32, ticks: 5 },
    grenade: { width: 2.5, length: 19, ticks: 4 },
    bfg: { width: 10, length: 48, ticks: 11 },
}

export function advance(strip, id, type, x, y, vx, vy, now) {
    const style = profiles[type]
    const speed = Math.hypot(vx, vy)
    const dt = now - strip.time
    const dx = x - strip.x,
        dy = y - strip.y
    const distance = Math.hypot(dx, dy)
    const reset =
        strip.id !== id ||
        dt > 100 ||
        dt < 0 ||
        distance > Math.min(32, 4 + speed * (1 + dt / 20)) ||
        dx * vx + dy * vy < -speed ||
        Math.abs(dx * vy - dy * vx) > 3 * speed
    strip.id = id
    strip.time = now
    strip.x = x
    strip.y = y
    strip.width = style.width
    strip.angle = Math.atan2(vy, vx)
    strip.length = reset ? 0 : Math.min(style.length, speed * style.ticks, strip.length + distance)
    strip.moved = reset ? 0 : distance
    strip.live = true
}

export function acquire(pool, id) {
    let free
    for (let i = 0; i < pool.length; i++) {
        const slot = pool[i]
        if (slot.id === id) return slot
        if (slot.id === null) free = slot
    }
    return free
}

export function releaseMissing(pool) {
    for (let i = 0; i < pool.length; i++) {
        const slot = pool[i]
        if (!slot.live) {
            slot.id = null
            slot.sprite.visible = false
        }
        slot.live = false
    }
}
