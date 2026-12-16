import { alpha, mix, TRANSPARENT, type Rgba } from './color.ts'

export class PixelBuffer {
    readonly width: number
    readonly height: number
    readonly data: Uint32Array

    constructor(width: number, height: number, fill: Rgba = TRANSPARENT) {
        this.width = width
        this.height = height
        this.data = new Uint32Array(width * height)
        if (fill) this.data.fill(fill)
    }

    inside(x: number, y: number) {
        return x >= 0 && y >= 0 && x < this.width && y < this.height
    }

    get(x: number, y: number): Rgba {
        return this.inside(x, y) ? (this.data[y * this.width + x] as number) : TRANSPARENT
    }

    set(x: number, y: number, color: Rgba) {
        x |= 0
        y |= 0
        if (this.inside(x, y)) this.data[y * this.width + x] = color >>> 0
    }

    blend(x: number, y: number, color: Rgba, amount = 1) {
        x |= 0
        y |= 0
        if (!this.inside(x, y)) return
        const i = y * this.width + x
        const under = this.data[i] as number
        const k = (alpha(color) / 255) * amount
        this.data[i] = alpha(under) === 0 ? color >>> 0 : mix(under, color | 0xff000000, k) >>> 0
    }

    rect(x: number, y: number, w: number, h: number, color: Rgba) {
        for (let yy = y; yy < y + h; yy++)
            for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color)
    }

    hline(x0: number, x1: number, y: number, color: Rgba) {
        for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, color)
    }

    vline(x: number, y0: number, y1: number, color: Rgba) {
        for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, color)
    }

    line(x0: number, y0: number, x1: number, y1: number, color: Rgba) {
        x0 |= 0
        y0 |= 0
        x1 |= 0
        y1 |= 0
        const dx = Math.abs(x1 - x0)
        const dy = -Math.abs(y1 - y0)
        const sx = x0 < x1 ? 1 : -1
        const sy = y0 < y1 ? 1 : -1
        let err = dx + dy
        for (;;) {
            this.set(x0, y0, color)
            if (x0 === x1 && y0 === y1) return
            const e2 = 2 * err
            if (e2 >= dy) {
                err += dy
                x0 += sx
            }
            if (e2 <= dx) {
                err += dx
                y0 += sy
            }
        }
    }

    ellipse(cx: number, cy: number, rx: number, ry: number, color: Rgba) {
        for (let y = -ry; y <= ry; y++) {
            for (let x = -rx; x <= rx; x++) {
                if ((x * x) / (rx * rx || 1) + (y * y) / (ry * ry || 1) <= 1)
                    this.set(cx + x, cy + y, color)
            }
        }
    }

    forEach(fn: (x: number, y: number, color: Rgba) => Rgba | void) {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                const i = y * this.width + x
                const out = fn(x, y, this.data[i] as number)
                if (out !== undefined) this.data[i] = out >>> 0
            }
        }
    }

    blit(src: PixelBuffer, dx: number, dy: number, flipX = false) {
        for (let y = 0; y < src.height; y++) {
            for (let x = 0; x < src.width; x++) {
                const c = src.get(flipX ? src.width - 1 - x : x, y)
                if (alpha(c) > 0) this.blend(dx + x, dy + y, c)
            }
        }
    }

    outline(color: Rgba, diagonal = false) {
        const copy = this.data.slice()
        const solid = (x: number, y: number) =>
            this.inside(x, y) && alpha(copy[y * this.width + x] as number) > 0
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (solid(x, y)) continue
                const near =
                    solid(x - 1, y) ||
                    solid(x + 1, y) ||
                    solid(x, y - 1) ||
                    solid(x, y + 1) ||
                    (diagonal &&
                        (solid(x - 1, y - 1) ||
                            solid(x + 1, y - 1) ||
                            solid(x - 1, y + 1) ||
                            solid(x + 1, y + 1)))
                if (near) this.data[y * this.width + x] = color >>> 0
            }
        }
    }

    toRGBA(): Uint8ClampedArray<ArrayBuffer> {
        return new Uint8ClampedArray(this.data.slice().buffer)
    }
}
