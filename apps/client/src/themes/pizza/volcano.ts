import { blankCanvas } from '../canvas'
import { fbm, noise, ridges, smooth } from './noise'
import type { Ctx } from './draw'

const COLS = 420
const ROWS = 230
const SPAN = 3.4
const DEEP = 2.4
const PEAK = 0.62
const LIP = 0.105
const CENTRE = 1.05
const EYE = { z: -2.1, height: 0.05 }
const LIGHT = normal(-0.66, 0.5, -0.56)
const VENTS = [
    { from: -1.9, sway: 0.2, reach: 0.47, wide: 0.011 },
    { from: -1.18, sway: 0.16, reach: 0.31, wide: 0.009 },
    { from: -2.62, sway: 0.13, reach: 0.25, wide: 0.007 },
]

export function paintVolcano(ctx: Ctx, x: number, foot: number, size: number, sharp: number) {
    const [w, h] = [size * 2.7, size * 0.76]
    const [cols, rows] = [Math.round(w * sharp), Math.round(h * sharp)]
    const canvas = blankCanvas(cols, rows)
    const c = canvas.getContext('2d')!
    const image = c.createImageData(cols, rows)
    const land = heights()
    const zoom = (cols / 2.7) * (CENTRE - EYE.z)
    for (let col = 0; col < cols; col++) march(image, land, col, (col - cols / 2) / zoom, zoom)
    c.putImageData(image, 0, 0)
    ctx.drawImage(canvas, x - w / 2, foot - h, w, h)
}

function march(
    { data, width, height }: ImageData,
    land: Float32Array,
    col: number,
    slant: number,
    zoom: number,
) {
    let skyline = height
    const steps = 340
    for (let i = 0; i < steps && skyline > 0; i++) {
        const z = (i / steps) * DEEP
        const away = z - EYE.z
        const x = slant * away
        const y = heightAt(land, x, z)
        const top = Math.max(
            0,
            Math.floor(
                height - ((y - EYE.height) * zoom) / away - (EYE.height * zoom) / CENTRE / 2,
            ),
        )
        if (top >= skyline) continue
        const [r, g, b] = lit(land, x, y, z)
        for (let row = top; row < skyline; row++) {
            const at = (row * width + col) * 4
            data[at] = r
            data[at + 1] = g
            data[at + 2] = b
            data[at + 3] = 255
        }
        skyline = top
    }
}

function lit(land: Float32Array, x: number, y: number, z: number): [number, number, number] {
    const step = 0.011
    const [nx, ny, nz] = normal(
        heightAt(land, x - step, z) - heightAt(land, x + step, z),
        step * 2,
        heightAt(land, x, z - step) - heightAt(land, x, z + step),
    )
    const moon = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2])
    const [dx, dy, dz] = [-x, PEAK + 0.1 - y, CENTRE - 0.1 - z]
    const far = Math.hypot(dx, dy, dz)
    const ember = Math.max(0.12, (nx * dx + ny * dy + nz * dz) / far) / (1 + (far * 6.4) ** 2)
    const grit = 0.86 + fbm(x * 90, z * 90, 2) * 0.28
    const green = smooth(0.3, 0.06, y) * smooth(0.5, 0.8, ny)
    const glow = lava(x, z)
    const mist = smooth(0.2, 0, y) * 0.7
    const mix = (
        rock: number,
        leaf: number,
        cool: number,
        warm: number,
        haze: number,
        fire: number,
    ) => {
        const base = (rock * (1 - green) + leaf * green) * grit
        const seen = base * (0.3 + moon * cool) + ember * warm
        return Math.min(
            255,
            (seen * (1 - mist) + haze * mist) * (1 - Math.min(1, glow)) + fire * glow,
        )
    }
    return [
        mix(88, 56, 1.1, 480, 96, 255),
        mix(68, 62, 1.16, 160, 56, 146),
        mix(80, 70, 1.46, 60, 78, 58),
    ]
}

function lava(x: number, z: number) {
    const [dx, dz] = [x, z - CENTRE]
    const r = Math.hypot(dx, dz)
    if (r < LIP * 0.8 || r > 0.62) return 0
    const angle = Math.atan2(dz, dx)
    let glow = 0
    for (const { from, sway, reach, wide } of VENTS) {
        const path = from + (noise(r * 13 + from * 9, 4) - 0.5) * sway * 2
        const off = Math.abs(angle - path) * r
        const fade = 1 - smooth(reach * 0.55, reach, r)
        glow +=
            fade * (Math.exp(-((off / wide) ** 2)) + 0.36 * Math.exp(-((off / (wide * 4.4)) ** 2)))
    }
    return glow * (0.72 + noise(r * 60, angle * 9) * 0.5)
}

function heights() {
    const land = new Float32Array(COLS * ROWS)
    for (let row = 0; row < ROWS; row++)
        for (let col = 0; col < COLS; col++) {
            const x = (col / (COLS - 1) - 0.5) * SPAN
            const z = (row / (ROWS - 1)) * DEEP
            land[row * COLS + col] = ground(x, z)
        }
    return land
}

function ground(x: number, z: number) {
    const [dx, dz] = [x, z - CENTRE]
    const r = Math.hypot(dx, dz)
    const angle = Math.atan2(dz, dx)
    const cone = PEAK * Math.exp(-(Math.max(0, r - LIP) * 2.6)) * smooth(1.75, 0.5, r)
    const bowl = r < LIP ? (1 - r / LIP) * 0.15 : 0
    const worn = smooth(LIP, 0.5, r) * smooth(1.5, 0.7, r)
    const warp = fbm(x * 5 + 9, z * 5, 3) - 0.5
    const gully = ridges(angle * 5.4 + warp * 1.1, r * 1.7, 4) * 0.115 * worn
    const rim =
        (noise(angle * 1.7 + 20, 2) + noise(angle * 8, 7) * 0.24 - 0.62) *
        0.07 *
        Math.exp(-(((r - LIP) * 14) ** 2))
    const wall = Math.hypot(dx + 0.05, dz - 0.05) - 0.5
    const somma =
        0.17 *
        Math.exp(-((wall / 0.1) ** 2)) *
        smooth(-0.1, 0.5, Math.cos(angle - 2.55)) *
        (0.75 + ridges(angle * 7, 3, 3) * 0.5)
    const rough = (fbm(x * 11, z * 11, 4) - 0.5) * 0.045 * smooth(0.05, 0.4, r)
    return Math.max(0, cone - bowl + rim - gully * 0.8 + somma + rough + 0.012) * smooth(0, 0.22, z)
}

function heightAt(land: Float32Array, x: number, z: number) {
    const u = Math.min(COLS - 1.001, Math.max(0, (x / SPAN + 0.5) * (COLS - 1)))
    const v = Math.min(ROWS - 1.001, Math.max(0, (z / DEEP) * (ROWS - 1)))
    const [col, row] = [u | 0, v | 0]
    const [fx, fy] = [u - col, v - row]
    const at = row * COLS + col
    return (
        (land[at]! * (1 - fx) + land[at + 1]! * fx) * (1 - fy) +
        (land[at + COLS]! * (1 - fx) + land[at + COLS + 1]! * fx) * fy
    )
}

function normal(x: number, y: number, z: number): [number, number, number] {
    const long = Math.hypot(x, y, z)
    return [x / long, y / long, z / long]
}
