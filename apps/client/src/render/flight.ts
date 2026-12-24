import type { Flyover, Point } from '../themes/types'

export type Flight = Pick<Flyover, 'crossMs' | 'everyMs' | 'y' | 'bob'>

export interface FlightSpot extends Point {
    alpha: number
}

const FIRST_MS = 9000
const FADE_MS = 1500

export function flightAt(
    time: number,
    { crossMs, everyMs, y, bob }: Flight,
    width: number,
    margin: number,
    out: FlightSpot,
) {
    const t = (time - FIRST_MS) % everyMs
    out.alpha = 0
    if (time < FIRST_MS || t >= crossMs) return out
    const k = t / crossMs
    out.alpha = Math.min(1, t / FADE_MS, (crossMs - t) / FADE_MS)
    out.x = margin + k * (width - margin * 2)
    out.y = y + Math.sin(k * Math.PI * 3) * bob
    return out
}
