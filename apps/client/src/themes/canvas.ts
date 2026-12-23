import { createRandom } from '../core/random'

export function createArt(width: number, height: number, density: number) {
    const canvas = blankCanvas(
        Math.max(1, Math.ceil(width * density)),
        Math.max(1, Math.ceil(height * density)),
    )
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
    ctx.scale(density, density)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    return { canvas, ctx }
}

export function blankCanvas(width: number, height: number) {
    if (typeof document === 'undefined')
        return new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas
}

let noiseCanvas: HTMLCanvasElement | null = null

export function grain(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    alpha: number,
    density: number,
    seeThrough = false,
) {
    const shape = seeThrough ? copyOf(ctx.canvas) : null
    if (!noiseCanvas) noiseCanvas = makeNoise()
    const pattern = ctx.createPattern(noiseCanvas, 'repeat')
    if (!pattern) return
    pattern.setTransform(new DOMMatrix().scale(1 / density, 1 / density))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.globalCompositeOperation = 'overlay'
    ctx.fillStyle = pattern
    ctx.fillRect(x, y, w, h)
    if (shape) {
        ctx.resetTransform()
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'destination-in'
        ctx.drawImage(shape, 0, 0)
    }
    ctx.restore()
}

export function vGradient(
    ctx: CanvasRenderingContext2D,
    y0: number,
    y1: number,
    stops: [number, string][],
) {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    for (const [at, color] of stops) g.addColorStop(at, color)
    return g
}

export function hGradient(
    ctx: CanvasRenderingContext2D,
    x0: number,
    x1: number,
    stops: [number, string][],
) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0)
    for (const [at, color] of stops) g.addColorStop(at, color)
    return g
}

export function radial(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    stops: [number, string][],
) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    for (const [at, color] of stops) g.addColorStop(at, color)
    return g
}

export function shade(hex: string, amount: number): string {
    const n = parseInt(hex.slice(1), 16)
    const mixTo = amount < 0 ? 0 : 255
    const k = Math.abs(amount)
    const ch = (v: number) => Math.round(v + (mixTo - v) * k)
    const r = ch((n >> 16) & 255)
    const g = ch((n >> 8) & 255)
    const b = ch(n & 255)
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

export function rgba(hex: string, alpha: number): string {
    const n = parseInt(hex.slice(1), 16)
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

export function hueColor(hue: number) {
    const channel = (offset: number) => {
        const k = (offset + hue / 60) % 6
        return Math.round(245 - 204 * Math.max(0, Math.min(k, 4 - k, 1))).toString(16)
    }
    return '#' + channel(5) + channel(3) + channel(1)
}

export function rect(
    ctx: CanvasRenderingContext2D,
    color: string,
    x: number,
    y: number,
    w: number,
    h: number,
) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
}

export function fill(ctx: CanvasRenderingContext2D, color: string, path: string) {
    ctx.fillStyle = color
    ctx.fill(new Path2D(path))
}

export function stroke(ctx: CanvasRenderingContext2D, path: string, color: string, width: number) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke(new Path2D(path))
}

export function glow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: string,
    alpha: number,
) {
    ctx.fillStyle = radial(ctx, x, y, r, [
        [0, rgba(color, alpha)],
        [0.5, rgba(color, alpha * 0.36)],
        [1, rgba(color, 0)],
    ])
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

export function disc(
    ctx: CanvasRenderingContext2D,
    color: string,
    x: number,
    y: number,
    r: number,
) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
}

function copyOf(canvas: HTMLCanvasElement) {
    const copy = blankCanvas(canvas.width, canvas.height)
    copy.getContext('2d')!.drawImage(canvas, 0, 0)
    return copy
}

function makeNoise() {
    const size = 160
    const canvas = blankCanvas(size, size)
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
    const img = ctx.createImageData(size, size)
    const rng = createRandom(1337)
    for (let i = 0; i < size * size; i++) {
        const v = 90 + Math.floor(rng() * 76)
        img.data[i * 4] = v
        img.data[i * 4 + 1] = v
        img.data[i * 4 + 2] = v
        img.data[i * 4 + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    return canvas
}
