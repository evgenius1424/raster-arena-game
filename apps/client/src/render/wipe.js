import { Color, Mesh, MeshGeometry, RenderTexture, Shader, UniformGroup } from 'pixi.js'
import { renderer, stage, theme, world } from './app'
import { now } from './clock'
import { easeWipe } from './wipeEase'

const WIPE_MS = 640
const FADE_MS = 120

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

// Distances are in screen heights. The old picture bends ahead of the ring, tinted by the new theme.
const fragment = `precision highp float;
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform vec2 uSize;
uniform vec2 uOrigin;
uniform vec3 uGlow;
uniform float uWipe;
uniform float uAlpha;
const float EDGE = 0.022;
void main() {
    vec2 at = vUV * uSize;
    vec2 away = at - uOrigin;
    float reach = length(max(uOrigin, uSize - uOrigin));
    float dist = length(away);
    vec2 dir = away / max(dist, 0.001);
    float ahead = dist + EDGE - uWipe * (reach + 0.2);
    float live = smoothstep(0.0, 0.08, uWipe) * (1.0 - smoothstep(0.75, 1.0, uWipe));
    float swell = exp(-pow(max(ahead, 0.0) / 0.11, 2.0)) * live;
    vec2 bend = dir * swell * 0.05 / uSize;
    vec3 old = vec3(
        texture(uTexture, vUV - bend * 1.1).r,
        texture(uTexture, vUV - bend).g,
        texture(uTexture, vUV - bend * 0.9).b
    );
    float keep = smoothstep(-EDGE, EDGE, ahead);
    float line = exp(-abs(ahead) / 0.007) * 0.6 + exp(-abs(ahead) / 0.06) * 0.35;
    vec3 light = mix(uGlow, vec3(1.0), exp(-abs(ahead) / 0.004) * 0.6) * line * live;
    finalColor = vec4(old * keep + light, keep) * uAlpha;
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
export function drawWipe(player) {
    if (!cover?.armed) return
    if (!cover.shown) {
        cover.shown = true
        aim(cover, player)
        return
    }
    cover.start ??= now()
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = (now() - cover.start) / (still ? FADE_MS : WIPE_MS)
    if (t >= 1) return setCover(null)
    const { uniforms } = cover.style
    if (still) uniforms.uAlpha = 1 - t
    else uniforms.uWipe = easeWipe(t)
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
        uSize: { value: new Float32Array([width / height, 1]), type: 'vec2<f32>' },
        uOrigin: { value: new Float32Array(2), type: 'vec2<f32>' },
        uGlow: { value: new Float32Array(3), type: 'vec3<f32>' },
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

function aim({ style }, player) {
    const { width, height } = renderer.screen
    const { x, y } = world.toGlobal(player)
    const inside = (value, size) => Math.min(size, Math.max(0, value)) / height
    style.uniforms.uOrigin.set([inside(x, width), inside(y, height)])
    style.uniforms.uGlow.set(new Color(theme.ui.accent).toRgbArray())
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
