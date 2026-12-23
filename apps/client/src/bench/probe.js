const DRAW_CALLS = [
    'drawElements',
    'drawArrays',
    'drawElementsInstanced',
    'drawArraysInstanced',
    'drawRangeElements',
]
const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i

export function createGlProbe(gl) {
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

export function describeGpu(gl) {
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
    return { renderer: name, rendering: SOFTWARE.test(name) ? 'software' : 'hardware' }
}

export function countVisible(node) {
    if (!node.visible) return 0
    let n = node.children.length ? 0 : 1
    for (const child of node.children) n += countVisible(child)
    return n
}

export function heapBytes() {
    return performance.memory?.usedJSHeapSize ?? 0
}

// Only the bench script can force a full collection; a plain page load reports null.
export async function settledHeap() {
    return (await window.__settledHeap?.()) ?? null
}

function wrap(gl, name, before) {
    const original = gl[name]
    if (!original) return
    gl[name] = function (...args) {
        before()
        return original.apply(this, args)
    }
}

export function createGpuProbe({ device }) {
    const counts = { draws: 0, binds: 0, uploads: 0 }
    const pass = GPURenderPassEncoder.prototype
    for (const name of ['draw', 'drawIndexed']) wrap(pass, name, () => counts.draws++)
    wrap(pass, 'setBindGroup', () => counts.binds++)
    return {
        counts,
        reset: () => (counts.draws = counts.binds = counts.uploads = 0),
        waitForGpu: () => device.queue.onSubmittedWorkDone(),
    }
}
