import { hash2 } from '@game/sprites'
import { rgba, vGradient } from './canvas'
import { findRuns } from './grid'
import type { MapGrid } from './types'

// Project light through overhead louvers into the back wall. Each narrow
// band terminates independently so a ledge can split the shaft in two.
export function skylight(ctx: CanvasRenderingContext2D, map: MapGrid, seed: number, color: string) {
    const { tileW, tileH, rows, cols } = map
    const roofs = findRuns(map, (c, r) => r < rows - 1 && map.solid(c, r) && !map.solid(c, r + 1))
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const { from, to, row } of roofs) {
        const span = to - from + 1
        if (span < 3 || (row > 0 && hash2(from, row, seed) < 0.55)) continue
        const y = (row + 1) * tileH
        const reach = 14 * tileH
        const gradient = vGradient(ctx, y, y + reach, [
            [0, rgba(color, 0.22)],
            [0.42, rgba(color, 0.11)],
            [1, rgba(color, 0)],
        ])
        for (let bay = from; bay + 2 <= to; bay += 7) {
            const x = (bay + 1 + hash2(bay, row, seed) * Math.min(3, to - bay - 1)) * tileW
            for (let i = -6; i <= 6; i++) {
                if (i === -3 || i === 2) continue
                const left = x + i * 5
                let h = 0
                while (h < reach && y + h < rows * tileH) {
                    const col = Math.floor((left + 2.5 + h * 0.45) / tileW)
                    if (col >= cols || map.solid(col, Math.floor((y + h) / tileH))) break
                    h += 2
                }
                if (h < tileH * 3) continue
                ctx.globalAlpha = (1 - Math.abs(i) / 7) * (0.65 + 0.35 * hash2(i + 6, bay, seed))
                ctx.fillStyle = gradient
                ctx.beginPath()
                ctx.moveTo(left, y)
                ctx.lineTo(left + 5.5, y)
                ctx.lineTo(left + 5.5 + h * 0.45, y + h)
                ctx.lineTo(left + h * 0.45, y + h)
                ctx.fill()
                // A bright lip just above the receiving platform.
                if (h < reach && (y + h) % tileH === 0) {
                    ctx.fillStyle = rgba(color, 0.32 * (1 - h / reach))
                    ctx.fillRect(left + h * 0.45, y + h - 1, 5, 1)
                }
            }
        }
    }
    ctx.restore()
}
