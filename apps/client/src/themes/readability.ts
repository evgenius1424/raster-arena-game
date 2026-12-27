import type { SolidGrid } from './types'

export interface Readability {
    step: number
    weak: number
    misread: number
}

export const TARGET = { minStep: 18, maxStep: 45, maxWeak: 15, maxMisread: 6 }

const WEAK_STEP = 12
const DEEP = 12
const CONTACT = 3
const REACH = 16

export function isReadable({ step, weak, misread }: Readability) {
    return (
        step >= TARGET.minStep &&
        step <= TARGET.maxStep &&
        weak <= TARGET.maxWeak &&
        misread <= TARGET.maxMisread
    )
}

// `pixels` is the drawn map as RGBA, one pixel per world unit.
export function measureReadability(map: SolidGrid, pixels: Uint8ClampedArray): Readability {
    const lightness = lightnessOf(pixels)
    const edges = edgeSteps(map, lightness)
    const typical = percentile(edges, 0.5)
    const side = typical < 0 ? -1 : 1
    return {
        step: Math.abs(typical),
        weak: percent(edges, (step) => step * side < WEAK_STEP),
        misread: misreadTiles(map, lightness, side),
    }
}

function edgeSteps(map: SolidGrid, lightness: Float32Array) {
    const { cols, rows, tileW: w, tileH: h, solid } = map
    const width = cols * w
    const mean = (x: number, y: number, across: number, down: number) =>
        meanOf(lightness, width, x, y, across, down)
    const steps: number[] = []
    for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
            if (!solid(col, row)) continue
            const x = col * w
            const y = row * h
            const band = REACH - CONTACT
            if (row > 0 && !solid(col, row - 1))
                steps.push(mean(x, y, w, DEEP) - mean(x, y - REACH, w, band))
            if (row < rows - 1 && !solid(col, row + 1))
                steps.push(mean(x, y + h - DEEP, w, DEEP) - mean(x, y + h + CONTACT, w, band))
            if (col > 0 && !solid(col - 1, row))
                steps.push(mean(x, y, DEEP, h) - mean(x - REACH, y, band, h))
            if (col < cols - 1 && !solid(col + 1, row))
                steps.push(mean(x + w - DEEP, y, DEEP, h) - mean(x + w + CONTACT, y, band, h))
        }
    return steps
}

// The share of tiles that one brightness cut, the best there is, puts on the wrong side.
function misreadTiles(map: SolidGrid, lightness: Float32Array, side: number) {
    const { cols, rows, tileW: w, tileH: h, solid } = map
    const walls: number[] = []
    const open: number[] = []
    for (let row = 1; row < rows - 1; row++)
        for (let col = 1; col < cols - 1; col++)
            (solid(col, row) ? walls : open).push(
                side * meanOf(lightness, cols * w, col * w, row * h, w, h),
            )
    if (!walls.length || !open.length) return 0
    const wrongAt = (cut: number) =>
        (percent(walls, (value) => value <= cut) + percent(open, (value) => value > cut)) / 2
    return Math.min(...walls.concat(open).map(wrongAt))
}

function lightnessOf(pixels: Uint8ClampedArray) {
    const result = new Float32Array(pixels.length / 4)
    for (let i = 0; i < result.length; i++) {
        const luminance =
            0.2126 * LINEAR[pixels[i * 4]!]! +
            0.7152 * LINEAR[pixels[i * 4 + 1]!]! +
            0.0722 * LINEAR[pixels[i * 4 + 2]!]!
        result[i] = luminance > 0.008856 ? 116 * Math.cbrt(luminance) - 16 : 903.3 * luminance
    }
    return result
}

function meanOf(
    values: Float32Array,
    width: number,
    left: number,
    top: number,
    across: number,
    down: number,
) {
    let sum = 0
    for (let y = top; y < top + down; y++)
        for (let x = left; x < left + across; x++) sum += values[y * width + x]!
    return sum / (across * down)
}

function percent(values: number[], test: (value: number) => boolean) {
    return values.length ? (values.filter(test).length / values.length) * 100 : 0
}

function percentile(values: number[], share: number) {
    const sorted = values.toSorted((a, b) => a - b)
    return sorted[Math.floor((sorted.length - 1) * share)] ?? 0
}

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
    const value = i / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
})
