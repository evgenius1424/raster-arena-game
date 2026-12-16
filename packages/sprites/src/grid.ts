import { PixelBuffer } from './buffer.ts'
import type { Rgba } from './color.ts'

export type Legend = Record<string, Rgba>

export function parseGrid(text: string, legend: Legend): PixelBuffer {
    const rows = text
        .split('\n')
        .map((row) => row.trimEnd())
        .filter((row) => row.trim().length > 0)
    const indent = Math.min(...rows.map((row) => row.length - row.trimStart().length))
    const lines = rows.map((row) => row.slice(indent))
    const width = Math.max(...lines.map((line) => line.length))
    const buffer = new PixelBuffer(width, lines.length)
    lines.forEach((line, y) => {
        for (let x = 0; x < line.length; x++) {
            const ch = line[x] as string
            if (ch === '.' || ch === ' ') continue
            const color = legend[ch]
            if (color === undefined) throw new Error(`Unknown grid character "${ch}" at ${x},${y}`)
            buffer.set(x, y, color)
        }
    })
    return buffer
}
