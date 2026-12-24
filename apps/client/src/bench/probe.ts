import type { Container } from 'pixi.js'

const DRAW_CALLS = [
    'drawElements',
    'drawArrays',
    'drawElementsInstanced',
    'drawArraysInstanced',
    'drawRangeElements',
] as const
const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i

export interface HeapSize {
    totalMB: number
    objectsMB: number
    buffersMB: number
}

export type GlProbe = ReturnType<typeof createGlProbe>

declare global {
    interface Window {
        __settledHeap?(): Promise<HeapSize>
    }

    interface Performance {
        memory?: { usedJSHeapSize: number }
    }
}

export function createGlProbe(gl: WebGL2RenderingContext) {
    const counts = { draws: 0, binds: 0, uploads: 0 }
    for (const name of DRAW_CALLS) wrap(gl, name, () => counts.draws++)
    wrap(gl, 'bindTexture', () => counts.binds++)
    wrap(gl, 'texImage2D', () => counts.uploads++)
    wrap(gl, 'texSubImage2D', () => counts.uploads++)
    const pixel = new Uint8Array(4)
    return {
        counts,
        reset: () => (counts.draws = counts.binds = counts.uploads = 0),
        waitForGpu: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel),
    }
}

export function describeGpu(gl: WebGL2RenderingContext) {
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name: string = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
    return { renderer: name, rendering: SOFTWARE.test(name) ? 'software' : 'hardware' }
}

export function countVisible(node: Container): number {
    if (!node.visible) return 0
    let n = node.children.length ? 0 : 1
    for (const child of node.children) n += countVisible(child)
    return n
}

export function heapBytes() {
    return performance.memory?.usedJSHeapSize ?? 0
}

// Only the bench script can force a full collection; a plain page load reports null.
export async function settledHeap(): Promise<HeapSize | null> {
    return (await window.__settledHeap?.()) ?? null
}

type GlCall = (typeof DRAW_CALLS)[number] | 'bindTexture' | 'texImage2D' | 'texSubImage2D'

function wrap(gl: WebGL2RenderingContext, name: GlCall, before: () => void) {
    const original = gl[name] as (...args: unknown[]) => void
    if (!original) return
    gl[name] = function (...args: unknown[]) {
        before()
        return original.apply(gl, args)
    }
}
