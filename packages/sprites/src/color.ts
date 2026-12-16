export type Rgba = number

export const TRANSPARENT: Rgba = 0

export function rgba(r: number, g: number, b: number, a = 255): Rgba {
    return (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0
}

export function hex(value: string): Rgba {
    const v = value.replace('#', '')
    const n = parseInt(v.length === 3 ? [...v].map((c) => c + c).join('') : v.slice(0, 6), 16)
    const a = v.length === 8 ? parseInt(v.slice(6, 8), 16) : 255
    return rgba((n >> 16) & 255, (n >> 8) & 255, n & 255, a) >>> 0
}

export function red(c: Rgba) {
    return c & 255
}

export function green(c: Rgba) {
    return (c >>> 8) & 255
}

export function blue(c: Rgba) {
    return (c >>> 16) & 255
}

export function alpha(c: Rgba) {
    return (c >>> 24) & 255
}

export function mix(a: Rgba, b: Rgba, t: number): Rgba {
    const k = Math.max(0, Math.min(1, t))
    return (
        rgba(
            Math.round(red(a) + (red(b) - red(a)) * k),
            Math.round(green(a) + (green(b) - green(a)) * k),
            Math.round(blue(a) + (blue(b) - blue(a)) * k),
            Math.round(alpha(a) + (alpha(b) - alpha(a)) * k),
        ) >>> 0
    )
}

export function addLight(base: Rgba, light: Rgba, strength: number): Rgba {
    const k = Math.max(0, strength)
    return (
        rgba(
            Math.min(255, Math.round(red(base) + red(light) * k)),
            Math.min(255, Math.round(green(base) + green(light) * k)),
            Math.min(255, Math.round(blue(base) + blue(light) * k)),
            alpha(base),
        ) >>> 0
    )
}

export function ramp(from: string, to: string, steps: number): Rgba[] {
    const a = hex(from)
    const b = hex(to)
    return Array.from({ length: steps }, (_, i) => mix(a, b, steps === 1 ? 0 : i / (steps - 1)))
}

export function toNumber(c: Rgba): number {
    return (red(c) << 16) | (green(c) << 8) | blue(c)
}
