const FIRST_MS = 9000
const FADE_MS = 1500

export function flightAt(
    time,
    { crossMs, everyMs, firstMs = FIRST_MS, y, bob },
    width,
    margin,
    out,
) {
    const t = (time - firstMs) % everyMs
    out.alpha = 0
    if (time < firstMs || t >= crossMs) return out
    const k = t / crossMs
    out.alpha = Math.min(1, t / FADE_MS, (crossMs - t) / FADE_MS)
    out.x = margin + k * (width - margin * 2)
    out.y = y + Math.sin(k * Math.PI * 3) * bob
    return out
}
