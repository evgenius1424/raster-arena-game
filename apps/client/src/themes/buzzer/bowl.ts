import type { MapGrid } from '../types'

const HORIZON = 0.47
const CORNER = 0.25
const FLARE = 0.62

export type Bowl = ReturnType<typeof createBowl>

export function createBowl(map: MapGrid) {
    const w = map.cols * map.tileW
    const h = map.rows * map.tileH
    const horizon = h * HORIZON
    const near = (x: number) => {
        const past = Math.abs(x / w - 0.5) - CORNER
        return 1 + FLARE * (past + Math.hypot(past, 0.03))
    }
    const y = (x: number, level: number) => horizon + (h * level - horizon) * near(x)
    const edge = (level: number, from = 0, to = w, move = 'M') => {
        const steps = Math.max(1, Math.ceil(Math.abs(to - from) / 12))
        let path = ''
        for (let i = 0; i <= steps; i++) {
            const x = from + ((to - from) * i) / steps
            path += `${i ? 'L' : move}${x.toFixed(1)} ${y(x, level).toFixed(1)}`
        }
        return path
    }
    const band = (top: number, bottom: number, from = 0, to = w) =>
        `${edge(top, from, to)}${edge(bottom, to, from, 'L')}Z`
    return { w, h, unit: Math.min(w / 640, h / 480), near, y, edge, band }
}
