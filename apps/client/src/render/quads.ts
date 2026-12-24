import {
    Buffer,
    BufferUsage,
    Geometry,
    Matrix,
    RenderContainer,
    Shader,
    State,
    Texture,
    UniformGroup,
    type DestroyOptions,
    type Renderer,
    type TextureSource,
    type WebGLRenderer,
} from 'pixi.js'
import type { Frame } from './atlas'

// Arguments of `quad`. V8 boxes every fractional number passed to a function, a field it reuses.
export const pen = {
    x: 0.5,
    y: 0.5,
    width: 0.5,
    height: 0.5,
    rotation: 0.5,
    anchorX: 0.5,
    anchorY: 0.5,
    alpha: 0.5,
}

export const corners = new Float64Array(8)

const WORDS = 5
const QUAD_WORDS = WORDS * 4
const QUAD_BYTES = QUAD_WORDS * 4
const MAX_QUADS = 4096

const vertex = `
in vec2 aPosition;
in vec2 aUV;
in vec4 aColor;
out vec2 vUV;
out vec4 vColor;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
    vUV = aUV;
    vColor = aColor;
    vec3 at = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
    gl_Position = vec4(at.xy, 0.0, 1.0);
}`

const fragment = `
precision highp float;
in vec2 vUV;
in vec4 vColor;
out vec4 finalColor;
uniform sampler2D uTexture;
void main() {
    finalColor = texture(uTexture, vUV) * vColor;
}`

const shared = createShared()
const shaders = new WeakMap<TextureSource, Shader>()

export class Quads extends RenderContainer {
    private source: TextureSource | null = null
    private used = 0
    private spans = 0
    private readonly spanSources: TextureSource[] = []
    private readonly spanStarts: number[] = []
    private readonly capacity: number
    private readonly floats: Float32Array
    private readonly colors: Uint32Array
    private readonly buffer: Buffer
    private readonly geometry: Geometry
    private readonly call: Parameters<WebGLRenderer['encoder']['draw']>[0]

    constructor(capacity: number) {
        super({})
        this.capacity = Math.min(capacity, MAX_QUADS)
        this.floats = new Float32Array(this.capacity * QUAD_WORDS)
        this.colors = new Uint32Array(this.floats.buffer)
        this.buffer = new Buffer({
            data: this.floats,
            usage: BufferUsage.VERTEX | BufferUsage.COPY_DST,
        })
        const { state } = shared
        const buffer = this.buffer
        // Pixi destroys a geometry's index buffer with it, so no two layers can share one.
        const indexBuffer = new Buffer({
            data: shared.indices.subarray(0, this.capacity * 6),
            usage: BufferUsage.INDEX | BufferUsage.COPY_DST | BufferUsage.STATIC,
        })
        const stride = WORDS * 4
        this.geometry = new Geometry({
            attributes: {
                aPosition: { buffer, format: 'float32x2', stride, offset: 0 },
                aUV: { buffer, format: 'float32x2', stride, offset: 8 },
                aColor: { buffer, format: 'unorm8x4', stride, offset: 16 },
            },
            indexBuffer,
        })
        this.call = {
            geometry: this.geometry,
            shader: shaderFor(Texture.EMPTY.source),
            state,
            size: 0,
            start: 0,
        }
    }

    setSource(source: TextureSource) {
        this.source = source
    }

    clear() {
        this.used = 0
        this.spans = 0
        if (this.source) this.use(this.source)
    }

    // The quads that follow read from `source`. Each change costs one draw call.
    use(source: TextureSource) {
        if (this.spans && this.spanSources[this.spans - 1] === source) return
        this.spanSources[this.spans] = source
        this.spanStarts[this.spans] = this.used
        this.spans++
    }

    quad(frame: Frame, color: number, glows: boolean) {
        if (this.used >= this.capacity) return
        const { x, y, width, height, rotation } = pen
        const cos = rotation ? Math.cos(rotation) : 1
        const sin = rotation ? Math.sin(rotation) : 0
        const left = -pen.anchorX * width
        const top = -pen.anchorY * height
        const right = left + width
        const bottom = top + height
        this.write(frame, color, glows)
        const f = this.floats
        const at = (this.used - 1) * QUAD_WORDS
        f[at] = x + left * cos - top * sin
        f[at + 1] = y + left * sin + top * cos
        f[at + 5] = x + right * cos - top * sin
        f[at + 6] = y + right * sin + top * cos
        f[at + 10] = x + right * cos - bottom * sin
        f[at + 11] = y + right * sin + bottom * cos
        f[at + 15] = x + left * cos - bottom * sin
        f[at + 16] = y + left * sin + bottom * cos
    }

    shape(frame: Frame, color: number, glows: boolean) {
        if (this.used >= this.capacity) return
        this.write(frame, color, glows)
        const f = this.floats
        const at = (this.used - 1) * QUAD_WORDS
        for (let i = 0; i < 4; i++) {
            f[at + i * WORDS] = corners[i * 2]
            f[at + i * WORDS + 1] = corners[i * 2 + 1]
        }
    }

    // `points` and `uvs` hold a centre, then the rim. `uvs` run from 0 to 1 inside `frame`.
    fan(frame: Frame, color: number, points: Float32Array, uvs: Float32Array) {
        const rim = points.length / 2 - 1
        const { x, y } = pen
        const spanU = frame.right - frame.left
        const spanV = frame.bottom - frame.top
        for (let i = 0; i < rim && this.used < this.capacity; i += 2) {
            this.write(frame, color, true)
            const f = this.floats
            const at = (this.used - 1) * QUAD_WORDS
            for (let j = 0; j < 4; j++) {
                const from = j ? (((i + j - 1) % rim) + 1) * 2 : 0
                const to = at + j * WORDS
                f[to] = x + points[from]
                f[to + 1] = y + points[from + 1]
                f[to + 2] = frame.left + uvs[from] * spanU
                f[to + 3] = frame.top + uvs[from + 1] * spanV
            }
        }
    }

    upload() {
        if (this.used) this.buffer.update(this.used * QUAD_BYTES)
    }

    override render(renderer: Renderer) {
        if (!this.used) return
        const { encoder, globalUniforms } = renderer as WebGLRenderer
        const { call, spanSources, spanStarts, spans } = this
        shared.transform.uniforms.uTransformMatrix = this.groupTransform
        for (let i = 0; i < spans; i++) {
            const start = spanStarts[i]
            const count = (i + 1 < spans ? spanStarts[i + 1] : this.used) - start
            if (!count) continue
            call.shader = shaderFor(spanSources[i])
            call.shader.groups[100] = globalUniforms.bindGroup
            call.start = start * 6
            call.size = count * 6
            encoder.draw(call)
        }
    }

    override destroy(options?: DestroyOptions) {
        super.destroy(options)
        this.geometry.destroy()
        this.buffer.destroy()
    }

    private write(frame: Frame, color: number, glows: boolean) {
        const at = this.used++ * QUAD_WORDS
        const { left, top, right, bottom } = frame
        const alpha = Math.max(0, Math.min(1, pen.alpha))
        const packed =
            ((glows ? 0 : alpha * 255 + 0.5) << 24) |
            (((color & 255) * alpha + 0.5) << 16) |
            ((((color >> 8) & 255) * alpha + 0.5) << 8) |
            (((color >> 16) & 255) * alpha + 0.5)
        const f = this.floats
        const c = this.colors
        f[at + 2] = left
        f[at + 3] = top
        c[at + 4] = packed
        f[at + 7] = right
        f[at + 8] = top
        c[at + 9] = packed
        f[at + 12] = right
        f[at + 13] = bottom
        c[at + 14] = packed
        f[at + 17] = left
        f[at + 18] = bottom
        c[at + 19] = packed
    }
}

function shaderFor(source: TextureSource) {
    let shader = shaders.get(source)
    if (shader) return shader
    shader = Shader.from({
        gl: { vertex, fragment, name: 'quads' },
        resources: { uTexture: source, transform: shared.transform },
    })
    shaders.set(source, shader)
    return shader
}

function createShared() {
    const indices = new Uint16Array(MAX_QUADS * 6)
    for (let i = 0; i < MAX_QUADS; i++)
        indices.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6)
    const transform = new UniformGroup({
        uTransformMatrix: { value: new Matrix(), type: 'mat3x3<f32>' },
    })
    const state = State.for2d()
    state.blendMode = 'normal'
    return {
        transform,
        state,
        indices,
    }
}
