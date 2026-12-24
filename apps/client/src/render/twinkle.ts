const PERIOD_MS = 4200
const FADE_MS = 260

export interface Light {
    phase: number
    out: number
    back: number
}

export function twinkle(time: number, { phase, out, back }: Light) {
    const wave = 0.68 + 0.32 * Math.sin((time / PERIOD_MS) * Math.PI * 2 + phase)
    const dark = time - out
    if (dark < 0 || dark >= back + FADE_MS) return wave
    return dark < back ? 0 : (wave * (dark - back)) / FADE_MS
}
