import { Mesh, MeshGeometry, RenderTexture, Shader, UniformGroup } from 'pixi.js'
import { renderer, stage } from './app'
import { now } from './clock'
import { easeWipe } from './wipeEase'

const WIPE_MS = 520
const FADE_MS = 120
const TRAIL = 0.26
const END = 1.27

const vertex = `
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
    vUV = aUV;
    vec3 at = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
    gl_Position = vec4(at.xy, 0.0, 1.0);
}`

const fragment = `
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform vec2 uSize;
uniform float uWipe;
uniform float uAlpha;
const vec2 DIRECTION = vec2(0.98481, 0.17365);
void main() {
    float span = dot(uSize, DIRECTION);
    float along = dot((vUV - 0.5) * uSize, DIRECTION);
    float front = (0.5 - uWipe) * span + along;
    float solid = clamp(front + 0.5, 0.0, 1.0);
    float trail = clamp(front + ${TRAIL} * span + 0.5, 0.0, 1.0);
    float stripe = step(mod((1.0 - vUV.y) * uSize.y, 8.0), 3.0);
    finalColor = texture(uTexture, vUV) * max(solid, stripe * trail) * uAlpha;
}`

let cover = null
let latest = 0

export async function wipe(change) {
    const id = ++latest
    setCover(createCover())
    try {
        return await change()
    } finally {
        if (cover && id === latest) cover.armed = true
    }
}

// The first frame of the new scene uploads its art, so the clock starts on the second.
export function drawWipe() {
    if (!cover?.armed) return
    if (!cover.shown) {
        cover.shown = true
        return
    }
    cover.start ??= now()
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = (now() - cover.start) / (still ? FADE_MS : WIPE_MS)
    if (t >= 1) return setCover(null)
    const { uniforms } = cover.style
    if (still) uniforms.uAlpha = 1 - t
    else uniforms.uWipe = easeWipe(t) * END
}

addEventListener('resize', () => setCover(null))

function createCover() {
    const { width, height } = renderer.screen
    const texture = RenderTexture.create({
        width,
        height,
        resolution: renderer.resolution,
        antialias: true,
    })
    renderer.render({ container: stage, target: texture, clearColor: renderer.background.color })
    const style = new UniformGroup({
        uSize: { value: new Float32Array([width, height]), type: 'vec2<f32>' },
        uWipe: { value: 0, type: 'f32' },
        uAlpha: { value: 1, type: 'f32' },
    })
    const geometry = new MeshGeometry({
        positions: new Float32Array([0, 0, width, 0, width, height, 0, height]),
        uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    })
    const shader = Shader.from({
        gl: { vertex, fragment },
        resources: { uTexture: texture.source, style },
    })
    return { mesh: new Mesh({ geometry, shader }), texture, style, armed: false, shown: false }
}

function setCover(next) {
    if (cover) {
        const { mesh, texture } = cover
        const { geometry, shader } = mesh
        mesh.destroy()
        geometry.destroy()
        shader.destroy()
        texture.destroy(true)
    }
    cover = next
    if (cover) stage.addChild(cover.mesh)
}
