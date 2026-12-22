const FIRST_MS = 9000

export function flightAt(time, { crossMs, everyMs, y, bob }, width, margin, out) {
    const t = (time - FIRST_MS) % everyMs
    out.visible = time >= FIRST_MS && t < crossMs
    if (!out.visible) return out
    const k = t / crossMs
    out.x = -margin + k * (width + margin * 2)
    out.y = y + Math.sin(k * Math.PI * 3) * bob
    out.tilt = Math.cos(k * Math.PI * 3) * 0.05
    return out
}
